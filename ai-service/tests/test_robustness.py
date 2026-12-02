"""Kiểm thử khung kiểm tra độ bền (kịch bản đổi giả định, khôi phục hằng số, đầu ra đủ chỉ số)."""
import pytest

from ai_service.common.registry import load_current
from ai_service.duration import robustness, simulate


def test_patched_restores_constants():
    before = simulate.NOISE_SIGMA
    with robustness.patched(NOISE_SIGMA=0.9):
        assert simulate.NOISE_SIGMA == 0.9
    assert simulate.NOISE_SIGMA == before


def test_scenarios_are_distinct_and_valid():
    sc = robustness.scenarios()
    assert len({s["name"] for s in sc}) == len(sc)
    for s in sc:
        assert all(hasattr(simulate, k) for k in s["over"])


def test_run_small_reports_all_metrics():
    try:
        load_current("duration")
    except FileNotFoundError:
        pytest.skip("chưa có mô hình thời lượng đã huấn luyện")
    res = robustness.run(n_sessions=30, retrain_sessions=0, write=False)
    assert len(res["results"]) == len(robustness.scenarios())
    for r in res["results"]:
        assert 0.0 <= r["coverage"] <= 1.0
        assert {robustness.REF, robustness.MODEL} <= set(r["eta_mae"])
