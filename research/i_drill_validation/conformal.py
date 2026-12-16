"""Split conformal regression helpers for ROP prediction intervals."""

from __future__ import annotations

import numpy as np


def conformal_quantile(scores: np.ndarray, alpha: float) -> float:
    """Finite-sample conformal quantile at level 1 - alpha.

    Uses q = ceil((n + 1) * (1 - alpha)) / n of the sorted absolute residuals.
    """
    scores = np.asarray(scores, dtype=float)
    n = scores.size
    if n == 0:
        raise ValueError("calibration scores are empty")
    if not (0.0 < alpha < 1.0):
        raise ValueError("alpha must be in (0, 1)")
    level = np.ceil((n + 1) * (1.0 - alpha)) / n
    level = min(level, 1.0)
    return float(np.quantile(scores, level, method="higher"))


def absolute_residual_scores(y_true: np.ndarray, y_pred: np.ndarray) -> np.ndarray:
    return np.abs(np.asarray(y_true, dtype=float) - np.asarray(y_pred, dtype=float))


def prediction_intervals(
    y_pred: np.ndarray, qhat: float
) -> tuple[np.ndarray, np.ndarray]:
    y_pred = np.asarray(y_pred, dtype=float)
    lower = y_pred - qhat
    upper = y_pred + qhat
    return lower, upper


def empirical_coverage(y_true: np.ndarray, lower: np.ndarray, upper: np.ndarray) -> float:
    y_true = np.asarray(y_true, dtype=float)
    inside = (y_true >= lower) & (y_true <= upper)
    return float(np.mean(inside)) if inside.size else float("nan")


def mean_interval_width(lower: np.ndarray, upper: np.ndarray) -> float:
    return float(np.mean(np.asarray(upper) - np.asarray(lower)))
