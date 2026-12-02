"""KIỂM TRA ĐỘ BỀN khi dữ liệu thật KHÁC dữ liệu mô phỏng dùng để huấn luyện (distribution shift).

Câu hỏi: mô hình thời lượng đã triển khai (huấn luyện trên mô phỏng gốc) còn thắng các cách ước tính đơn giản
(cố định 15 phút, trung bình khoa, lịch sử bác sĩ) không, khi bệnh viện thật có nhiễu lớn hơn, bác sĩ chậm/nhanh hơn,
thời lượng nền từng khoa lệch, mức độ ảnh hưởng của tuổi/độ nặng khác giả định, hoặc chưa có lịch sử bác sĩ?

Cách làm: sinh các bộ dữ liệu "thế giới khác" bằng cách đổi hằng số giả định trong `simulate` (seed khác, không trùng dữ liệu
huấn luyện), rồi đánh giá NGUYÊN mô hình đang triển khai (không huấn luyện lại) cùng các baseline. Thêm một cột cho thấy việc
tái huấn luyện từ chỉ vài trăm ca "thật" của thế giới đó phục hồi được bao nhiêu (minh hoạ cơ chế cold-start).
"""
from __future__ import annotations

import json
from contextlib import contextmanager

import numpy as np
import pandas as pd
from sklearn.base import clone

from ai_service.common.metrics import mae
from ai_service.common.registry import load_current
from ai_service.config import REPORTS_DIR, SEED, ensure_dirs
from ai_service.duration import eta_simulation, schema as S, simulate
from ai_service.duration.model import ConstantMinutes, DoctorHistoryBaseline, GroupMean, build_candidates

N_SESSIONS = 800  # mỗi kịch bản (~8.000 ca)
RETRAIN_SESSIONS = 40  # ~400 ca "thật" dùng để tái huấn luyện
REF = "Cố định 15 phút"
MODEL = "Mô hình đang triển khai"


@contextmanager
def patched(**overrides):
    """Tạm đổi hằng số giả định của `simulate`, luôn khôi phục khi thoát."""
    saved = {k: getattr(simulate, k) for k in overrides}
    try:
        for k, v in overrides.items():
            setattr(simulate, k, v)
        yield
    finally:
        for k, v in saved.items():
            setattr(simulate, k, v)


def _scaled(d: dict, factor: float) -> dict:
    return {k: v * factor for k, v in d.items()}


def scenarios() -> list[dict]:
    rng = np.random.default_rng(7)
    dept_random = {k: v * float(rng.uniform(0.7, 1.3)) for k, v in simulate.BASE_MINUTES.items()}
    flat_sev = {"MILD": 1.0, "MODERATE": 1.0, "SEVERE": 1.10}
    flat_age = {"child(≤6)": 1.0, "adult": 1.0, "elderly(≥65)": 1.05}
    return [
        {"name": "0. Gốc (đối chứng, seed khác)", "over": {}},
        {"name": "1. Nhiễu từng ca lớn hơn (σ 0,20→0,30)", "over": {"NOISE_SIGMA": 0.30}},
        {"name": "2. Nhiễu gấp đôi + 8% ca phức tạp", "over": {"NOISE_SIGMA": 0.40, "COMPLEX_CASE": (0.08, 1.6, 2.4)}},
        {"name": "3. Bác sĩ chậm hơn 20%", "over": {"BASE_MINUTES": _scaled(simulate.BASE_MINUTES, 1.2)}},
        {"name": "4. Bác sĩ nhanh hơn 20%", "over": {"BASE_MINUTES": _scaled(simulate.BASE_MINUTES, 0.8)}},
        {"name": "5. Thời lượng nền từng khoa lệch ±30%", "over": {"BASE_MINUTES": dept_random}},
        {"name": "6. Tuổi & độ nặng gần như không ảnh hưởng", "over": {"SEVERITY_MULT": flat_sev, "AGE_MULT": flat_age}},
        {"name": "7. Không có hiệu ứng mệt mỏi/áp lực hàng đợi", "over": {"FATIGUE_PER_HOUR": 0.0, "PRESSURE": (4, 0.0, 1.0)}},
        {"name": "8. Tốc độ bác sĩ chênh lệch lớn (σ 0,08→0,25)", "over": {"DOCTOR_SPEED_SIGMA": 0.25}},
        {"name": "9. Buổi khám dài hơn (12–20 ca)", "over": {"SESSION_SIZE": (12, 20)}},
        {"name": "10. Chưa có lịch sử bác sĩ (cold-start)", "over": {"HIST_AVG_MISSING_RATE": 1.0}},
        {"name": "11. Tổ hợp xấu nhất (3+5+6+7, nhiễu 0,35, 6% ca phức tạp)", "over": {
            "BASE_MINUTES": _scaled(dept_random, 1.2), "SEVERITY_MULT": flat_sev, "AGE_MULT": flat_age,
            "FATIGUE_PER_HOUR": 0.0, "PRESSURE": (4, 0.0, 1.0), "NOISE_SIGMA": 0.35, "COMPLEX_CASE": (0.06, 1.6, 2.4)}},
    ]


def _evaluate(model, stale: dict, df: pd.DataFrame, retrained) -> dict:
    X, y = df[S.FEATURES], df[S.TARGET].to_numpy(float)
    band = model.predict_df(df)
    strategies = {
        REF: stale["const"].predict(X),
        "Trung bình khoa": stale["dept"].predict(X),
        "Lịch sử bác sĩ": stale["hist"].predict(X),
        MODEL: band["duration_min"].to_numpy(),
    }
    if retrained is not None:
        strategies[f"Tái huấn luyện từ {RETRAIN_SESSIONS} buổi"] = np.clip(retrained.predict(X), S.MIN_DURATION, S.MAX_DURATION)
    eta = eta_simulation.compare(df, strategies, reference=REF)
    cover = float(((y >= band["p10_min"].to_numpy()) & (y <= band["p90_min"].to_numpy())).mean())
    return {
        "visit_mae": {k: round(mae(y, v), 2) for k, v in strategies.items()},
        "eta_mae": {k: eta[k]["mae_overall"] for k in strategies},
        "eta_gain_pct": {k: eta[k]["improvement_vs_reference_pct"] for k in strategies},
        "coverage": round(cover, 3), "n": int(len(df)), "mean_duration": round(float(y.mean()), 1),
    }


def run(n_sessions: int = N_SESSIONS, retrain_sessions: int = RETRAIN_SESSIONS, write: bool = True) -> dict:
    ensure_dirs()
    model, meta = load_current("duration")
    # Baseline "cũ": chỉ biết dữ liệu mô phỏng gốc (giống một bệnh viện dùng số trung bình sẵn có trước khi có log thật)
    base_df = simulate.simulate(3000, SEED)
    stale = {"const": ConstantMinutes(15.0), "dept": GroupMean("department").fit(base_df[S.FEATURES], base_df[S.TARGET]),
             "hist": DoctorHistoryBaseline().fit(base_df[S.FEATURES], base_df[S.TARGET])}
    out = []
    for i, sc in enumerate(scenarios()):
        with patched(**sc["over"]):
            df = simulate.simulate(n_sessions, SEED + 100 + i)
            small = simulate.simulate(retrain_sessions, SEED + 500 + i)
        retrained = clone(build_candidates()["XGBoost (log)"]).fit(small[S.FEATURES], small[S.TARGET].astype(float)) if retrain_sessions else None
        out.append({"scenario": sc["name"], **_evaluate(model, stale, df, retrained)})
    res = {"model_version": meta["version"], "n_sessions": n_sessions, "retrain_sessions": retrain_sessions, "results": out}
    if write:
        write_report(res)
    return res


def write_report(res: dict) -> None:
    rs = res["results"]
    names = list(rs[0]["eta_mae"])
    head = "| Kịch bản | TB (phút) | " + " | ".join(names) + " | Độ phủ p10–p90 | Mô hình vs 15' | Mô hình vs lịch sử BS |\n|---|---|" + "---|" * (len(names) + 3)
    rows = []
    for r in rs:
        e = r["eta_mae"]
        vs_hist = round((e["Lịch sử bác sĩ"] - e[MODEL]) / e["Lịch sử bác sĩ"] * 100, 1)
        rows.append(f"| {r['scenario']} | {r['mean_duration']} | " + " | ".join(str(e[n]) for n in names)
                    + f" | {int(r['coverage'] * 100)}% | {r['eta_gain_pct'][MODEL]}% | {vs_hist}% |")
    vrows = [f"| {r['scenario']} | " + " | ".join(str(r["visit_mae"][n]) for n in names) + " |" for r in rs]
    wins15 = sum(r["eta_mae"][MODEL] < r["eta_mae"][REF] for r in rs)
    winsh = sum(r["eta_mae"][MODEL] < r["eta_mae"]["Lịch sử bác sĩ"] for r in rs)
    md = f"""# Báo cáo: kiểm tra độ bền của mô hình thời lượng khi dữ liệu thật khác mô phỏng

> Sinh tự động bởi `python -m ai_service robustness` – mô hình `{res['model_version']}` (KHÔNG huấn luyện lại), {res['n_sessions']} buổi/kịch bản.
> Mỗi kịch bản đổi một (hoặc nhiều) giả định của bộ mô phỏng để mô tả một "bệnh viện khác"; dữ liệu dùng seed khác dữ liệu huấn luyện.
> Cột "Tái huấn luyện" dùng chỉ {res['retrain_sessions']} buổi (~{res['retrain_sessions'] * 10} ca) của thế giới đó, minh hoạ cơ chế cold-start.
> Đây vẫn là **mô phỏng**: kết quả cho biết mô hình *không phụ thuộc mong manh vào đúng bộ giả định gốc*, không phải kết quả lâm sàng.

## 1. Sai số ETA bệnh nhân (MAE, phút – thấp hơn = tốt hơn)

{head}
{chr(10).join(rows)}

Mô hình thắng "cố định 15 phút" ở **{wins15}/{len(rs)}** kịch bản và thắng "lịch sử bác sĩ" ở **{winsh}/{len(rs)}** kịch bản (theo ETA MAE).

## 2. Sai số từng ca (MAE thời lượng, phút)

| Kịch bản | {' | '.join(names)} |
|---|{'---|' * len(names)}
{chr(10).join(vrows)}
"""
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    (REPORTS_DIR / "duration_robustness.md").write_text(md, encoding="utf-8")
    (REPORTS_DIR / "duration_robustness.json").write_text(json.dumps(res, ensure_ascii=False, indent=2), encoding="utf-8")
