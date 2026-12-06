"""Giám sát độ lệch (drift) của mô hình thời lượng so với ca khám THẬT.

Kiểm tra robustness cho thấy 2 điểm yếu khi dữ liệu thật khác dữ liệu huấn luyện: (1) mức thời lượng trung bình lệch
=> ETA lệch có hệ thống; (2) khoảng p10–p90 phủ thấp hơn 80% danh định. Module này đo đúng hai thứ đó và đề xuất hành động.
Hàm thuần (nhận DataFrame đúng hợp đồng đặc trưng) để kiểm thử không cần DB.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from ai_service.common.metrics import mae
from ai_service.config import REPORTS_DIR
from ai_service.duration import schema as S
from ai_service.duration.model import DurationModel

MIN_CASES = 100  # ít hơn thì kết luận không đủ tin cậy
# Tổng thực tế / tổng dự đoán. Mô hình huấn luyện trên log nên dự đoán gần trung vị, còn tổng thời lượng theo trung bình:
# trên dữ liệu CÙNG phân phối tỉ lệ này đã ~1,04–1,11 (đo với nhiều seed). Ngoài khoảng này => ETA lệch hệ thống.
BIAS_RANGE = (0.90, 1.20)
COVERAGE_FLOOR = 0.70  # độ phủ p10–p90 (danh định 0,80) thấp hơn mức này => hiệu chuẩn lại khoảng


def drift_report(model: DurationModel, df: pd.DataFrame) -> dict:
    """So sánh dự đoán của mô hình với thời lượng thật; trả về chỉ số, cờ cảnh báo và hành động đề xuất."""
    n = len(df)
    y = df[S.TARGET].to_numpy(float)
    band = model.predict_df(df)
    pred = band["duration_min"].to_numpy()
    hist = df["doctor_hist_avg_min"].to_numpy(float)
    fallback = float(np.mean(y))
    hist_pred = np.where(np.isfinite(hist), hist, fallback)

    bias = float(y.sum() / pred.sum())
    coverage = float(((y >= band["p10_min"].to_numpy()) & (y <= band["p90_min"].to_numpy())).mean())
    mae_model, mae_hist = mae(y, pred), mae(y, hist_pred)

    flags, actions = [], []
    if n < MIN_CASES:
        flags.append(f"chỉ có {n} ca (< {MIN_CASES}): chưa đủ để kết luận")
    else:
        if not BIAS_RANGE[0] <= bias <= BIAS_RANGE[1]:
            flags.append(f"lệch hệ thống: thực tế/dự đoán = {bias:.2f} (chấp nhận {BIAS_RANGE[0]}–{BIAS_RANGE[1]})")
            actions.append("retrain")
        if mae_model > mae_hist:
            flags.append(f"MAE mô hình ({mae_model:.2f}) kém lịch sử bác sĩ ({mae_hist:.2f})")
            actions.append("retrain")
        if coverage < COVERAGE_FLOOR:
            flags.append(f"độ phủ p10–p90 chỉ {coverage:.0%} (danh định 80%)")
            actions.append("recalibrate_interval")
    return {
        "n": n, "bias_ratio": round(bias, 3), "coverage": round(coverage, 3),
        "mae_model": round(mae_model, 2), "mae_history": round(mae_hist, 2), "flags": flags,
        "recommended_action": "insufficient_data" if n < MIN_CASES else "retrain" if "retrain" in actions
        else "recalibrate_interval" if actions else "ok",
    }


def recalibrate_interval(model: DurationModel, df: pd.DataFrame) -> DurationModel:
    """Trả về mô hình mới cùng bộ ước lượng nhưng khoảng p10–p90 lấy lại từ phần dư (log) trên dữ liệu thật."""
    y = df[S.TARGET].to_numpy(float)
    mean = np.clip(model.estimator.predict(df[S.FEATURES]), S.MIN_DURATION, S.MAX_DURATION)
    resid = np.log(np.clip(y, S.MIN_DURATION, S.MAX_DURATION)) - np.log(mean)
    return DurationModel(model.estimator, float(np.quantile(resid, 0.10)), float(np.quantile(resid, 0.90)))


def write_report(rep: dict, version: str, source: str) -> None:
    flags = "\n".join(f"- ⚠️ {f}" for f in rep["flags"]) or "- Không có cảnh báo."
    md = f"""# Báo cáo giám sát độ lệch mô hình thời lượng

> Mô hình `{version}`, dữ liệu đối chiếu: **{source}**, {rep['n']} ca.

| Chỉ số | Giá trị |
|---|---|
| Thực tế / dự đoán (tổng) | {rep['bias_ratio']} |
| Độ phủ p10–p90 (danh định 0,80) | {rep['coverage']} |
| MAE mô hình (phút) | {rep['mae_model']} |
| MAE lịch sử bác sĩ (phút) | {rep['mae_history']} |

{flags}

**Hành động đề xuất:** `{rep['recommended_action']}`
"""
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    (REPORTS_DIR / "duration_drift.md").write_text(md, encoding="utf-8")
