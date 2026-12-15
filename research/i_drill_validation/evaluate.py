"""Leave-one-well-out ROP conformal evaluation on USROP + FORGE external check."""

from __future__ import annotations

import json
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.impute import SimpleImputer
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from .conformal import (
    conformal_quantile,
    empirical_coverage,
    mean_interval_width,
    prediction_intervals,
)
from .data import USROP_FEATURES, load_forge_58_32, load_usrop

ALPHA = 0.10  # nominal 90% intervals
LOW_ROP_QUANTILE = 0.25  # train-set quantile defining "low ROP" events
RANDOM_STATE = 42
CAL_FRACTION = 0.25
LOCAL_CAL_FRACTION = 0.15  # fraction of held-out well used only for local recalibration


@dataclass
class WellResult:
    well_id: str
    n_test: int
    mae_mean: float
    mae_ridge: float
    mae_hgb: float
    rmse_hgb: float
    r2_hgb: float
    coverage_pooled: float
    width_pooled: float
    coverage_local: float
    width_local: float
    qhat_pooled: float
    qhat_local: float
    point_alert_precision: float
    point_alert_recall: float
    point_alert_f1: float
    gated_alert_precision: float
    gated_alert_recall: float
    gated_alert_f1: float
    gated_abstention_rate: float
    n_low_rop: int


def _metrics(y_true: np.ndarray, y_pred: np.ndarray) -> dict[str, float]:
    y_pred = np.clip(y_pred, 0.0, 200.0)
    return {
        "mae": float(mean_absolute_error(y_true, y_pred)),
        "rmse": float(np.sqrt(mean_squared_error(y_true, y_pred))),
        "r2": float(r2_score(y_true, y_pred)) if len(y_true) > 1 else float("nan"),
    }


def _relative_scores(y_true: np.ndarray, y_pred: np.ndarray) -> np.ndarray:
    """Scale-free nonconformity: |y - ŷ| / (1 + |ŷ|)."""
    y_true = np.asarray(y_true, dtype=float)
    y_pred = np.asarray(y_pred, dtype=float)
    return np.abs(y_true - y_pred) / (1.0 + np.abs(y_pred))


def _intervals_from_relative(y_pred: np.ndarray, qhat: float) -> tuple[np.ndarray, np.ndarray]:
    y_pred = np.asarray(y_pred, dtype=float)
    radius = qhat * (1.0 + np.abs(y_pred))
    return y_pred - radius, y_pred + radius


def _make_ridge() -> Pipeline:
    return Pipeline(
        [
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
            ("model", Ridge(alpha=10.0)),
        ]
    )


def _make_hgb() -> Pipeline:
    return Pipeline(
        [
            ("imputer", SimpleImputer(strategy="median")),
            (
                "model",
                HistGradientBoostingRegressor(
                    max_depth=8,
                    learning_rate=0.06,
                    max_iter=300,
                    l2_regularization=0.1,
                    random_state=RANDOM_STATE,
                ),
            ),
        ]
    )


def _binary_prf(y_true_flag: np.ndarray, alert: np.ndarray) -> dict[str, float]:
    tp = int(np.sum(alert & y_true_flag))
    fp = int(np.sum(alert & ~y_true_flag))
    fn = int(np.sum(~alert & y_true_flag))
    tn = int(np.sum(~alert & ~y_true_flag))
    precision = tp / (tp + fp) if (tp + fp) else float("nan")
    recall = tp / (tp + fn) if (tp + fn) else float("nan")
    if precision != precision or recall != recall or (precision + recall) == 0:
        f1 = float("nan")
    else:
        f1 = 2 * precision * recall / (precision + recall)
    return {
        "precision": float(precision) if precision == precision else float("nan"),
        "recall": float(recall) if recall == recall else float("nan"),
        "f1": float(f1) if f1 == f1 else float("nan"),
        "tp": tp,
        "fp": fp,
        "fn": fn,
        "tn": tn,
    }


def _split_train_cal(
    train_df: pd.DataFrame, cal_fraction: float = CAL_FRACTION
) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Depth-ordered split within each training well: deepest cal_fraction for calibration."""
    train_parts = []
    cal_parts = []
    for _, g in train_df.groupby("well_id", sort=True):
        g = g.sort_values("tvd")
        n = len(g)
        n_cal = max(50, int(round(n * cal_fraction)))
        n_cal = min(n_cal, max(1, n - 10))
        cal_parts.append(g.iloc[-n_cal:])
        train_parts.append(g.iloc[:-n_cal])
    return pd.concat(train_parts, ignore_index=True), pd.concat(cal_parts, ignore_index=True)


def evaluate_leave_one_well_out(usrop: pd.DataFrame) -> dict[str, Any]:
    wells = sorted(usrop["well_id"].unique())
    per_well: list[WellResult] = []
    detail_rows: list[dict[str, Any]] = []

    for test_well in wells:
        test_df = usrop[usrop["well_id"] == test_well].sort_values("tvd").copy()
        train_all = usrop[usrop["well_id"] != test_well].copy()
        fit_df, cal_df = _split_train_cal(train_all)

        # Local recalibration uses the shallowest LOCAL_CAL_FRACTION of the test well
        n_local = max(30, int(round(len(test_df) * LOCAL_CAL_FRACTION)))
        n_local = min(n_local, max(1, len(test_df) - 20))
        local_cal_df = test_df.iloc[:n_local]
        eval_df = test_df.iloc[n_local:]

        X_fit = fit_df[USROP_FEATURES].to_numpy()
        y_fit = fit_df["rop"].to_numpy()
        X_cal = cal_df[USROP_FEATURES].to_numpy()
        y_cal = cal_df["rop"].to_numpy()
        X_loc = local_cal_df[USROP_FEATURES].to_numpy()
        y_loc = local_cal_df["rop"].to_numpy()
        X_te = eval_df[USROP_FEATURES].to_numpy()
        y_te = eval_df["rop"].to_numpy()

        tau = float(np.quantile(y_fit, LOW_ROP_QUANTILE))

        mean_pred = np.full_like(y_te, fill_value=float(np.mean(y_fit)), dtype=float)

        ridge = _make_ridge()
        ridge.fit(X_fit, y_fit)
        ridge_pred = np.clip(ridge.predict(X_te), 0.0, 200.0)

        hgb = _make_hgb()
        hgb.fit(X_fit, y_fit)
        hgb_cal = hgb.predict(X_cal)
        hgb_loc = hgb.predict(X_loc)
        hgb_pred = hgb.predict(X_te)

        q_pooled = conformal_quantile(_relative_scores(y_cal, hgb_cal), ALPHA)
        q_local = conformal_quantile(_relative_scores(y_loc, hgb_loc), ALPHA)

        lo_p, hi_p = _intervals_from_relative(hgb_pred, q_pooled)
        lo_l, hi_l = _intervals_from_relative(hgb_pred, q_local)

        is_low = y_te < tau
        point_alert = hgb_pred < tau
        # Gated: fire only when the entire interval is below tau (confident low)
        gated_alert = hi_l < tau
        # Decision outcomes among non-abstentions for gated rule
        abstain = ~((hi_l < tau) | (lo_l > tau))
        gated_metrics = _binary_prf(is_low, gated_alert)
        point_metrics = _binary_prf(is_low, point_alert)

        m_mean = _metrics(y_te, mean_pred)
        m_ridge = _metrics(y_te, ridge_pred)
        m_hgb = _metrics(y_te, hgb_pred)

        wr = WellResult(
            well_id=test_well,
            n_test=int(len(y_te)),
            mae_mean=m_mean["mae"],
            mae_ridge=m_ridge["mae"],
            mae_hgb=m_hgb["mae"],
            rmse_hgb=m_hgb["rmse"],
            r2_hgb=m_hgb["r2"],
            coverage_pooled=empirical_coverage(y_te, lo_p, hi_p),
            width_pooled=mean_interval_width(lo_p, hi_p),
            coverage_local=empirical_coverage(y_te, lo_l, hi_l),
            width_local=mean_interval_width(lo_l, hi_l),
            qhat_pooled=float(q_pooled),
            qhat_local=float(q_local),
            point_alert_precision=point_metrics["precision"],
            point_alert_recall=point_metrics["recall"],
            point_alert_f1=point_metrics["f1"],
            gated_alert_precision=gated_metrics["precision"],
            gated_alert_recall=gated_metrics["recall"],
            gated_alert_f1=gated_metrics["f1"],
            gated_abstention_rate=float(np.mean(abstain)),
            n_low_rop=int(np.sum(is_low)),
        )
        per_well.append(wr)
        detail_rows.append(
            {
                **asdict(wr),
                "tau_low_rop": tau,
                "n_local_cal": int(n_local),
                "point_tp": point_metrics["tp"],
                "point_fp": point_metrics["fp"],
                "gated_tp": gated_metrics["tp"],
                "gated_fp": gated_metrics["fp"],
                "n_gated_alerts": int(np.sum(gated_alert)),
            }
        )

    def _mean(key: str) -> float:
        vals = [getattr(w, key) for w in per_well]
        vals = [v for v in vals if v == v]
        return float(np.mean(vals)) if vals else float("nan")

    def _min(key: str) -> float:
        vals = [getattr(w, key) for w in per_well]
        return float(np.min(vals)) if vals else float("nan")

    return {
        "protocol": "leave-one-well-out with relative-residual split conformal",
        "alpha": ALPHA,
        "nominal_coverage": 1.0 - ALPHA,
        "low_rop_quantile": LOW_ROP_QUANTILE,
        "local_cal_fraction": LOCAL_CAL_FRACTION,
        "n_wells": len(per_well),
        "n_samples_total": int(len(usrop)),
        "mae_mean_baseline_mean": _mean("mae_mean"),
        "mae_ridge_mean": _mean("mae_ridge"),
        "mae_hgb_mean": _mean("mae_hgb"),
        "rmse_hgb_mean": _mean("rmse_hgb"),
        "r2_hgb_mean": _mean("r2_hgb"),
        "coverage_pooled_mean": _mean("coverage_pooled"),
        "coverage_pooled_worst_well": _min("coverage_pooled"),
        "width_pooled_mean": _mean("width_pooled"),
        "coverage_local_mean": _mean("coverage_local"),
        "coverage_local_worst_well": _min("coverage_local"),
        "width_local_mean": _mean("width_local"),
        "point_alert_precision_mean": _mean("point_alert_precision"),
        "point_alert_recall_mean": _mean("point_alert_recall"),
        "point_alert_f1_mean": _mean("point_alert_f1"),
        "gated_alert_precision_mean": _mean("gated_alert_precision"),
        "gated_alert_recall_mean": _mean("gated_alert_recall"),
        "gated_alert_f1_mean": _mean("gated_alert_f1"),
        "gated_abstention_rate_mean": _mean("gated_abstention_rate"),
        "per_well": [asdict(w) for w in per_well],
        "per_well_detail": detail_rows,
    }


def evaluate_forge_external(usrop: pd.DataFrame, forge: pd.DataFrame) -> dict[str, Any]:
    """Train on all USROP wells; evaluate on FORGE 58-32 with optional local recalibration."""
    fit_df, cal_df = _split_train_cal(usrop)
    forge = forge.sort_values("tvd").reset_index(drop=True)
    n_local = max(30, int(round(len(forge) * LOCAL_CAL_FRACTION)))
    n_local = min(n_local, max(1, len(forge) - 20))
    local_cal = forge.iloc[:n_local]
    eval_df = forge.iloc[n_local:]

    X_fit = fit_df[USROP_FEATURES].to_numpy()
    y_fit = fit_df["rop"].to_numpy()
    X_cal = cal_df[USROP_FEATURES].to_numpy()
    y_cal = cal_df["rop"].to_numpy()
    X_loc = local_cal[USROP_FEATURES].to_numpy()
    y_loc = local_cal["rop"].to_numpy()
    X_te = eval_df[USROP_FEATURES].to_numpy()
    y_te = eval_df["rop"].to_numpy()
    tau = float(np.quantile(y_fit, LOW_ROP_QUANTILE))

    hgb = _make_hgb()
    hgb.fit(X_fit, y_fit)
    hgb_cal = hgb.predict(X_cal)
    hgb_loc = hgb.predict(X_loc)
    hgb_pred = hgb.predict(X_te)

    q_pooled = conformal_quantile(_relative_scores(y_cal, hgb_cal), ALPHA)
    q_local = conformal_quantile(_relative_scores(y_loc, hgb_loc), ALPHA)
    lo_p, hi_p = _intervals_from_relative(hgb_pred, q_pooled)
    lo_l, hi_l = _intervals_from_relative(hgb_pred, q_local)

    ridge = _make_ridge()
    ridge.fit(X_fit, y_fit)
    ridge_pred = np.clip(ridge.predict(X_te), 0.0, 200.0)
    mean_pred = np.full_like(y_te, float(np.mean(y_fit)))

    is_low = y_te < tau
    point = _binary_prf(is_low, hgb_pred < tau)
    gated = _binary_prf(is_low, hi_l < tau)
    abstain = ~((hi_l < tau) | (lo_l > tau))
    m_hgb = _metrics(y_te, hgb_pred)

    return {
        "well_id": "FORGE-58-32",
        "n_test": int(len(y_te)),
        "n_local_cal": int(n_local),
        "note": (
            "External domain transfer from Volve/USROP features to Utah FORGE "
            "58-32; torque/gamma/diameter/mud_density imputed from USROP medians."
        ),
        "mae_mean": _metrics(y_te, mean_pred)["mae"],
        "mae_ridge": _metrics(y_te, ridge_pred)["mae"],
        "mae_hgb": m_hgb["mae"],
        "rmse_hgb": m_hgb["rmse"],
        "r2_hgb": m_hgb["r2"],
        "coverage_pooled": empirical_coverage(y_te, lo_p, hi_p),
        "width_pooled": mean_interval_width(lo_p, hi_p),
        "coverage_local": empirical_coverage(y_te, lo_l, hi_l),
        "width_local": mean_interval_width(lo_l, hi_l),
        "qhat_pooled": float(q_pooled),
        "qhat_local": float(q_local),
        "tau_low_rop": tau,
        "point_alert_precision": point["precision"],
        "point_alert_recall": point["recall"],
        "point_alert_f1": point["f1"],
        "gated_alert_precision": gated["precision"],
        "gated_alert_recall": gated["recall"],
        "gated_alert_f1": gated["f1"],
        "gated_abstention_rate": float(np.mean(abstain)),
        "n_low_rop": int(np.sum(is_low)),
        "n_gated_alerts": int(np.sum(hi_l < tau)),
    }


def run_all(output_dir: Path | None = None) -> dict[str, Any]:
    output_dir = output_dir or Path(__file__).resolve().parent / "results"
    output_dir.mkdir(parents=True, exist_ok=True)

    usrop = load_usrop()
    forge = load_forge_58_32()
    usrop_summary = evaluate_leave_one_well_out(usrop)
    forge_summary = evaluate_forge_external(usrop, forge)

    payload = {
        "study": "i-Drill conformal ROP intervals and low-ROP alerts",
        "maturity_level": 5,
        "claims_excluded": [
            "no closed-loop rig control",
            "no plant SCADA deployment",
            "no real-time advisory certified for field use",
        ],
        "datasets": {
            "usrop": {
                "wells": sorted(usrop["well_id"].unique().tolist()),
                "n_rows": int(len(usrop)),
                "licence": "CC BY-NC-SA 4.0",
                "source": "https://github.com/AndrzejTunkiel/USROP",
                "doi": "10.1016/j.petrol.2020.108069",
            },
            "forge_58_32": {
                "wells": ["FORGE-58-32"],
                "n_rows": int(len(forge)),
                "licence": "CC BY 4.0",
                "source": "https://gdr.openei.org/submissions/1113",
                "doi": "10.15121/1495411",
            },
        },
        "usrop_loo": usrop_summary,
        "forge_external": forge_summary,
    }

    out_path = output_dir / "results.json"
    out_path.write_text(json.dumps(payload, indent=2) + "\n")
    return payload
