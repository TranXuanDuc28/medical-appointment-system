"""MÔ PHỎNG SỰ KIỆN RỜI RẠC (C6): chọn bác sĩ cho bệnh nhân vãng lai bằng ước lượng thời gian chờ khác nhau
ảnh hưởng thế nào tới thời gian chờ THẬT của bệnh nhân.

⚠️ Đây là MÔ PHỎNG theo các giả định của `simulate.py` (không phải bệnh viện thật). Nó chỉ trả lời câu hỏi:
"nếu thời lượng khám đúng như các giả định đó, thì dùng ước lượng tốt hơn để cân bằng tải có giúp bệnh nhân chờ ít hơn không,
và giúp bao nhiêu so với cách xếp hiện tại (đếm số người, mỗi ca 15 phút)?"

Mô hình:
  - Một khoa có K bác sĩ, mỗi người khám tuần tự theo thứ tự đến (FIFO, không ngắt ca).
  - Bệnh nhân đến theo quá trình Poisson trong `OPEN_HOURS` giờ; ca nào đến sau giờ đóng cửa không có (buổi khám kéo dài tới khi xong hàng).
  - Tỉ lệ `walkin_share` là vãng lai (hệ thống được chọn bác sĩ); còn lại đã đặt lịch theo bác sĩ mong muốn (gán ngẫu nhiên, KHÔNG cân bằng).
  - Thời lượng thật: đúng công thức của `simulate.expected_minutes` × nhiễu; hệ số tốc độ của bác sĩ KHÔNG quan sát được.
  - Mọi chính sách dùng CÙNG bệnh nhân, CÙNG nhiễu, CÙNG bác sĩ được chỉ định cho ca đã đặt lịch (số ngẫu nhiên chung) nên
    chênh lệch giữa các chính sách là chênh lệch ghép cặp, ít nhiễu hơn so sánh độc lập.

Chính sách chọn bác sĩ cho ca vãng lai:
  RANDOM        ngẫu nhiên (không cân bằng)
  COUNT_15      (HIỆN TẠI) chờ dự kiến = số người đứng trước × 15 phút + phần còn lại của ca đang khám tính theo 15 phút
  HIST          như trên nhưng dùng trung bình lịch sử của từng bác sĩ thay cho 15 phút
  ML            tổng thời lượng dự đoán của mô hình cho từng ca đang chờ + phần còn lại của ca đang khám (dự đoán − đã khám)
  ORACLE        biết trước thời lượng thật (giới hạn trên, KHÔNG làm được trong thực tế)
Ước lượng ML dùng `queue_length` cố định = 3 khi dự đoán (đặc trưng này kém quan trọng nhất, xem reports/duration_model.md).
"""
from __future__ import annotations

import math
from dataclasses import dataclass

import numpy as np
import pandas as pd

from ai_service.common.metrics import improvement_pct
from ai_service.config import SEED
from ai_service.duration import schema as S
from ai_service.duration.simulate import (
    BASE_MINUTES, COMPLEX_CASE, DOCTOR_SPEED_SIGMA, EXPERIENCE_COEF, HIST_AVG_NOISE, NOISE_SIGMA, expected_minutes,
)

POLICIES = ["RANDOM", "COUNT_15", "HIST", "ML", "ORACLE"]
OPEN_HOURS = 4.0
START_HOUR = 8.0
ML_QUEUE_LENGTH = 3
SWITCH_MIN = 1.5  # chuyển ca giữa hai bệnh nhân (khớp simulate.py)
DEFAULT_MIN = 15.0


@dataclass
class Scenario:
    name: str
    doctors: int = 4
    utilization: float = 0.9  # tải trung bình = tốc độ đến × thời lượng TB / số bác sĩ
    walkin_share: float = 0.35
    speed_sigma: float = DOCTOR_SPEED_SIGMA  # độ chênh tốc độ giữa các bác sĩ (lognormal σ)


def _doctors(rng, dep: str, k: int, speed_sigma: float = DOCTOR_SPEED_SIGMA) -> list[dict]:
    out = []
    for i in range(k):
        exp = int(rng.integers(1, 36))
        speed = float(rng.lognormal(0, speed_sigma))
        typical = BASE_MINUTES[dep] * speed * (EXPERIENCE_COEF[0] - EXPERIENCE_COEF[1] * min(exp, EXPERIENCE_COEF[2]))
        out.append({"exp": exp, "speed": speed, "hist": typical * float(rng.lognormal(0, HIST_AVG_NOISE))})
    return out


def _patients(rng, dep: str, n: int, k: int, walkin_share: float, rate_per_hour: float) -> pd.DataFrame:
    """Bệnh nhân + số ngẫu nhiên chung. Thời điểm đến: Poisson trong OPEN_HOURS."""
    gaps = rng.exponential(1.0 / rate_per_hour, size=n)
    t = np.cumsum(gaps)
    t = t[t <= OPEN_HOURS]
    n = len(t)
    u = rng.random(n)
    age = np.where(u < 0.15, rng.integers(1, 13, n), np.where(u < 0.70, rng.integers(13, 65, n), rng.integers(65, 92, n)))
    rows = pd.DataFrame({
        "arrival_min": t * 60.0,
        "department": dep,
        "gender": rng.choice(S.GENDERS, size=n, p=[0.48, 0.48, 0.04]),
        "severity": rng.choice(S.SEVERITIES, size=n, p=[0.45, 0.40, 0.15]),
        "visit_type": np.where(rng.random(n) < 0.6, "NEW", "FOLLOW_UP"),
        "age": age,
    })
    rows["chronic_count"] = np.minimum(rng.poisson(rows["age"] / 45), 5)
    rows["walk_in"] = rng.random(n) < walkin_share
    rows["source"] = np.where(rows["walk_in"], "WALK_IN", "BOOKED")
    rows["preferred"] = rng.integers(0, k, n)  # bác sĩ mong muốn của ca đã đặt lịch
    rows["noise"] = rng.lognormal(0, NOISE_SIGMA, n) * np.where(rng.random(n) < COMPLEX_CASE[0], rng.uniform(COMPLEX_CASE[1], COMPLEX_CASE[2], n), 1.0)
    rows["tie"] = rng.random(n)  # phá hoà đồng đều giữa các chính sách
    return rows


def _true_minutes(p: dict, d: dict, hour: float, queue_len: int) -> float:
    row = {"department": p["department"], "severity": p["severity"], "visit_type": p["visit_type"], "source": p["source"],
           "age": p["age"], "chronic_count": p["chronic_count"], "doctor_experience_years": d["exp"],
           "hour_of_day": hour, "queue_length": queue_len}
    return float(np.clip(expected_minutes(row, d["speed"]) * p["noise"], S.MIN_DURATION, S.MAX_DURATION))


def _ml_matrix(model, pts: pd.DataFrame, docs: list[dict]) -> np.ndarray:
    """Dự đoán thời lượng của từng bệnh nhân nếu do từng bác sĩ khám (một lô duy nhất). Hình (n, K)."""
    frames = []
    for j, d in enumerate(docs):
        f = pts[["department", "gender", "severity", "visit_type", "source", "age", "chronic_count"]].copy()
        f["doctor_experience_years"] = d["exp"]
        f["hour_of_day"] = np.minimum(START_HOUR + pts["arrival_min"] / 60.0, 21.5)
        f["queue_length"] = ML_QUEUE_LENGTH
        f["doctor_hist_avg_min"] = d["hist"]
        frames.append(f)
    big = pd.concat(frames, ignore_index=True)
    pred = model.predict_df(big[S.FEATURES]).duration_min.to_numpy()
    return pred.reshape(len(docs), len(pts)).T


def run_once(policy: str, pts: pd.DataFrame, docs: list[dict], ml_pred: np.ndarray | None) -> dict:
    """Mô phỏng một buổi với một chính sách. Trả về thời gian chờ từng bệnh nhân (phút) và giờ xong việc của từng bác sĩ."""
    k = len(docs)
    free_at = [0.0] * k  # thời điểm bác sĩ rảnh (phút từ lúc mở cửa)
    # mỗi bác sĩ: danh sách (start, finish, true, pred) của ca đã xếp
    queue: list[list[tuple[float, float, float, float]]] = [[] for _ in range(k)]
    waits = np.zeros(len(pts))
    for i, p in enumerate(pts.to_dict("records")):
        t = p["arrival_min"]
        if not p["walk_in"]:
            j = int(p["preferred"])
        else:
            est = []
            for d_idx in range(k):
                total = 0.0
                for (st, fi, tr, pr) in queue[d_idx]:
                    if fi <= t:
                        continue  # đã khám xong
                    if st <= t:  # đang khám: phần còn lại
                        if policy == "ORACLE":
                            total += fi - t
                        elif policy == "ML":
                            total += max(pr - (t - st), 1.0)
                        elif policy == "HIST":
                            total += max(docs[d_idx]["hist"] - (t - st), 1.0)
                        else:
                            total += max(DEFAULT_MIN - (t - st), 1.0)
                    else:  # đang chờ
                        total += tr if policy == "ORACLE" else pr if policy == "ML" else docs[d_idx]["hist"] if policy == "HIST" else DEFAULT_MIN
                est.append(total)
            if policy == "RANDOM":
                j = int(p["tie"] * k)
            else:
                best = min(est)
                cands = [x for x in range(k) if est[x] <= best + 1e-9]
                j = cands[int(p["tie"] * len(cands))]
        d = docs[j]
        start = max(t, free_at[j])
        waiting_now = sum(1 for (st, fi, _, _) in queue[j] if st > t)
        true = _true_minutes(p, d, min(START_HOUR + start / 60.0, 21.5), waiting_now)
        finish = start + true
        pred = float(ml_pred[i, j]) if ml_pred is not None else DEFAULT_MIN
        queue[j].append((start, finish, true, pred))
        free_at[j] = finish + SWITCH_MIN
        waits[i] = start - t
    return {"waits": waits, "finish": np.array(free_at) - SWITCH_MIN}


def replicate(model, scenario: Scenario, reps: int = 200, seed: int = SEED, department: str = "cardiology") -> dict:
    """Chạy `reps` buổi (mỗi buổi dùng chung dữ liệu cho mọi chính sách). Trả về bảng tổng hợp + chênh lệch ghép cặp."""
    rng = np.random.default_rng(seed)
    mean_dur = BASE_MINUTES[department] * 1.08 + 1.0  # xấp xỉ thô TB thực tế (đã gồm chuyển ca) chỉ để đặt tốc độ đến
    per_policy: dict[str, dict[str, list]] = {p: {"mean": [], "p90": [], "over30": [], "overtime": [], "n": []} for p in POLICIES}
    for _ in range(reps):
        docs = _doctors(rng, department, scenario.doctors, scenario.speed_sigma)
        rate = scenario.utilization * scenario.doctors * 60.0 / (mean_dur)
        pts = _patients(rng, department, int(rate * OPEN_HOURS * 2) + 20, scenario.doctors, scenario.walkin_share, rate)
        if len(pts) < 5:
            continue
        ml = _ml_matrix(model, pts, docs)
        for pol in POLICIES:
            r = run_once(pol, pts, docs, ml)
            w = r["waits"]
            pp = per_policy[pol]
            pp["mean"].append(float(w.mean()))
            pp["p90"].append(float(np.percentile(w, 90)))
            pp["over30"].append(float((w > 30).mean()))
            pp["overtime"].append(float(max(r["finish"].max() - OPEN_HOURS * 60.0, 0.0)))
            pp["n"].append(len(w))
    summary = {}
    base = np.array(per_policy["COUNT_15"]["mean"])
    brng = np.random.default_rng(seed + 1)
    for pol in POLICIES:
        m = np.array(per_policy[pol]["mean"])
        diff = base - m  # >0: chờ ít hơn so với cách hiện tại
        boots = [float(diff[brng.integers(0, len(diff), len(diff))].mean()) for _ in range(2000)]
        summary[pol] = {
            "mean_wait": round(float(m.mean()), 2),
            "p90_wait": round(float(np.mean(per_policy[pol]["p90"])), 2),
            "over30_pct": round(float(np.mean(per_policy[pol]["over30"])) * 100, 1),
            "overtime_min": round(float(np.mean(per_policy[pol]["overtime"])), 1),
            "saved_vs_current_min": round(float(diff.mean()), 2),
            "saved_ci95": [round(float(np.percentile(boots, 2.5)), 2), round(float(np.percentile(boots, 97.5)), 2)],
            "improvement_vs_current_pct": improvement_pct(float(base.mean()), float(m.mean())),
            "better_in_pct_of_sessions": round(float((diff > 0).mean()) * 100, 1),
        }
    return {"scenario": scenario.__dict__, "reps": len(base), "patients_per_session": round(float(np.mean(per_policy["COUNT_15"]["n"])), 1), "policies": summary}
