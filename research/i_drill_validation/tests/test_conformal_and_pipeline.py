"""Unit tests on synthetic fixtures (not used for reported results)."""

from __future__ import annotations

import numpy as np
import pandas as pd

from research.i_drill_validation.conformal import (
    absolute_residual_scores,
    conformal_quantile,
    empirical_coverage,
    prediction_intervals,
)
from research.i_drill_validation.data import USROP_FEATURES
from research.i_drill_validation.evaluate import _binary_prf, _split_train_cal


def test_conformal_quantile_finite_sample():
    scores = np.array([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0])
    q = conformal_quantile(scores, alpha=0.1)
    assert q >= 0.9


def test_prediction_interval_coverage_on_exchangeable_noise():
    rng = np.random.default_rng(0)
    y = rng.normal(10, 1, size=500)
    pred = np.full_like(y, 10.0)
    cal = absolute_residual_scores(y[:200], pred[:200])
    q = conformal_quantile(cal, 0.1)
    lo, hi = prediction_intervals(pred[200:], q)
    cov = empirical_coverage(y[200:], lo, hi)
    assert 0.80 <= cov <= 0.98


def test_binary_prf_point_alert():
    y_flag = np.array([True, True, False, False])
    alert = np.array([True, False, True, False])
    m = _binary_prf(y_flag, alert)
    assert m["tp"] == 1 and m["fp"] == 1 and m["fn"] == 1 and m["tn"] == 1
    assert abs(m["precision"] - 0.5) < 1e-9


def test_split_train_cal_keeps_wells_separate_blocks():
    rows = []
    for wid, n in [("A", 100), ("B", 80)]:
        for i in range(n):
            rows.append({"well_id": wid, "tvd": float(i), "rop": 1.0})
    df = pd.DataFrame(rows)
    fit, cal = _split_train_cal(df, cal_fraction=0.25)
    assert set(fit["well_id"]) == {"A", "B"}
    assert set(cal["well_id"]) == {"A", "B"}
    assert len(fit) + len(cal) == len(df)
    assert cal[cal["well_id"] == "A"]["tvd"].min() > fit[fit["well_id"] == "A"]["tvd"].max()


def test_usrop_feature_list_stable():
    assert "wob" in USROP_FEATURES and "gamma" in USROP_FEATURES
    assert len(USROP_FEATURES) == 10
