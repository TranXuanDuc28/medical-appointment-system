"""Kiểm thử mô phỏng luồng bệnh nhân (C6): bất biến của mô phỏng, tính tái lập, thứ tự chính sách."""
import numpy as np
import pytest

from ai_service.common.registry import load_current
from ai_service.duration import queue_sim as Q


@pytest.fixture(scope="module")
def model():
    return load_current("duration")[0]


def _session(seed=7, walkin=0.6, k=4, util=0.9):
    rng = np.random.default_rng(seed)
    docs = Q._doctors(rng, "cardiology", k)
    rate = util * k * 60.0 / (18 * 1.08 + 1.0)
    pts = Q._patients(rng, "cardiology", int(rate * Q.OPEN_HOURS * 2) + 20, k, walkin, rate)
    return docs, pts


def test_bat_bien_fifo_va_khong_am(model):
    docs, pts = _session()
    ml = Q._ml_matrix(model, pts, docs)
    assert ml.shape == (len(pts), len(docs)) and (ml > 0).all()
    for pol in Q.POLICIES:
        r = Q.run_once(pol, pts, docs, ml)
        assert len(r["waits"]) == len(pts)
        assert (r["waits"] >= -1e-9).all(), "thời gian chờ không được âm"
        assert (r["finish"] > 0).all()


def test_ca_da_dat_lich_khong_bi_doi_bac_si(model):
    """Chính sách chỉ được đổi bác sĩ của ca vãng lai: nếu toàn bộ là ca đặt lịch thì mọi chính sách cho kết quả y hệt."""
    docs, pts = _session(walkin=0.0)
    ml = Q._ml_matrix(model, pts, docs)
    base = Q.run_once("COUNT_15", pts, docs, ml)["waits"]
    for pol in Q.POLICIES:
        assert np.allclose(Q.run_once(pol, pts, docs, ml)["waits"], base), pol


def test_tai_lap_cung_hat_giong(model):
    sc = Q.Scenario("t")
    a = Q.replicate(model, sc, reps=5, seed=3)
    b = Q.replicate(model, sc, reps=5, seed=3)
    assert a == b


def test_can_bang_tot_hon_ngau_nhien(model):
    r = Q.replicate(model, Q.Scenario("t", walkin_share=1.0), reps=20, seed=11)["policies"]
    assert r["COUNT_15"]["mean_wait"] < r["RANDOM"]["mean_wait"]
    assert r["ORACLE"]["mean_wait"] <= r["COUNT_15"]["mean_wait"] + 0.5  # biết trước không tệ hơn đáng kể
    assert r["COUNT_15"]["saved_vs_current_min"] == 0 and r["RANDOM"]["saved_vs_current_min"] < 0


def test_ml_khong_te_hon_hien_tai(model):
    r = Q.replicate(model, Q.Scenario("t", walkin_share=1.0), reps=40, seed=5)["policies"]
    assert r["ML"]["mean_wait"] <= r["COUNT_15"]["mean_wait"] + 0.3
