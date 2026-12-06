"""Kiểm thử giám sát độ lệch: dữ liệu khớp => ok; mức lệch => retrain; khoảng hẹp => hiệu chuẩn lại."""
import numpy as np
import pytest

from ai_service.common.registry import load_current
from ai_service.duration import drift, simulate


@pytest.fixture(scope="module")
def model():
    try:
        return load_current("duration")[0]
    except FileNotFoundError:
        pytest.skip("chưa có mô hình thời lượng đã huấn luyện")


def test_matching_data_is_ok(model):
    rep = drift.drift_report(model, simulate.simulate(300, seed=2024))
    assert rep["recommended_action"] in ("ok", "recalibrate_interval")
    assert 0.9 < rep["bias_ratio"] < 1.2


def test_slow_world_flags_retrain(model):
    df = simulate.simulate(300, seed=2024)
    df["duration_min"] = df["duration_min"] * 1.4
    rep = drift.drift_report(model, df)
    assert rep["recommended_action"] == "retrain" and rep["bias_ratio"] > 1.2


def test_too_few_cases(model):
    assert drift.drift_report(model, simulate.simulate(5, seed=1))["recommended_action"] == "insufficient_data"


def test_recalibrate_restores_coverage(model):
    df = simulate.simulate(400, seed=77)
    df["duration_min"] = np.clip(df["duration_min"] * 1.4, 3, 90)
    new = drift.recalibrate_interval(model, df)
    assert drift.drift_report(new, df)["coverage"] > drift.drift_report(model, df)["coverage"]


@pytest.mark.parametrize("factor", [0.75, 1.4])
def test_either_direction_of_shift_flagged(model, factor):
    df = simulate.simulate(300, seed=2024)
    df["duration_min"] = df["duration_min"] * factor
    assert drift.drift_report(model, df)["recommended_action"] == "retrain"
