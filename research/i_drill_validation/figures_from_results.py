"""Generate manuscript figures from results.json (no re-training)."""

from __future__ import annotations

import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

ROOT = Path(__file__).resolve().parent
RESULTS = ROOT / "results" / "results.json"
FIGDIR = ROOT / "figures"


def _load() -> dict:
    return json.loads(RESULTS.read_text())


def fig1_graphical_abstract(data: dict) -> None:
    fig, ax = plt.subplots(figsize=(10, 3.2))
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 3.2)
    ax.axis("off")
    boxes = [
        (0.3, 1.0, 2.4, 1.6, "Public data\nUSROP 7 wells\n+ FORGE 58-32"),
        (3.2, 1.0, 2.4, 1.6, "HGBR + relative\nsplit conformal\n(+ local recal)"),
        (6.1, 1.0, 3.4, 1.6, "Coverage + low-ROP\npoint/gated alerts\noffline software study"),
    ]
    for x, y, w, h, text in boxes:
        ax.add_patch(
            plt.Rectangle((x, y), w, h, fill=True, facecolor="#e8eef5", edgecolor="#1f3a5f", lw=1.5)
        )
        ax.text(x + w / 2, y + h / 2, text, ha="center", va="center", fontsize=10)
    for x in (2.8, 5.7):
        ax.annotate(
            "",
            xy=(x + 0.3, 1.8),
            xytext=(x, 1.8),
            arrowprops=dict(arrowstyle="->", color="#1f3a5f"),
        )
    cov = data["usrop_loo"]["coverage_local_mean"]
    mae = data["usrop_loo"]["mae_hgb_mean"]
    ax.text(
        5,
        0.35,
        f"USROP LOO (local cal): mean coverage={cov:.3f} (target 0.90), mean HGB MAE={mae:.2f} m/h",
        ha="center",
        fontsize=10,
        color="#1f3a5f",
    )
    fig.tight_layout()
    fig.savefig(FIGDIR / "fig1_graphical_abstract.png", dpi=200, bbox_inches="tight")
    plt.close(fig)


def fig2_mae_by_well(data: dict) -> None:
    wells = data["usrop_loo"]["per_well"]
    ids = [w["well_id"] for w in wells]
    x = np.arange(len(ids))
    width = 0.25
    fig, ax = plt.subplots(figsize=(9, 4))
    ax.bar(x - width, [w["mae_mean"] for w in wells], width, label="Train-mean", color="#9aa7b5")
    ax.bar(x, [w["mae_ridge"] for w in wells], width, label="Ridge", color="#4f6d8c")
    ax.bar(x + width, [w["mae_hgb"] for w in wells], width, label="HGB", color="#1f3a5f")
    ax.set_xticks(x)
    ax.set_xticklabels(ids, rotation=30, ha="right")
    ax.set_ylabel("MAE (m/h)")
    ax.set_title("Leave-one-well-out ROP MAE on USROP")
    ax.legend(frameon=False)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    fig.tight_layout()
    fig.savefig(FIGDIR / "fig2_mae_by_well.png", dpi=200, bbox_inches="tight")
    plt.close(fig)


def fig3_coverage(data: dict) -> None:
    wells = data["usrop_loo"]["per_well"]
    ids = [w["well_id"] for w in wells]
    x = np.arange(len(ids))
    width = 0.35
    fig, ax = plt.subplots(figsize=(9, 4))
    ax.bar(x - width / 2, [w["coverage_pooled"] for w in wells], width, label="Pooled cal", color="#9aa7b5")
    ax.bar(x + width / 2, [w["coverage_local"] for w in wells], width, label="Local cal", color="#2a6f7a")
    ax.axhline(0.90, color="#b33", linestyle="--", label="Nominal 0.90")
    ax.set_xticks(x)
    ax.set_xticklabels(ids, rotation=30, ha="right")
    ax.set_ylabel("Empirical coverage")
    ax.set_title("Conformal coverage by held-out well")
    ax.set_ylim(0, 1.05)
    ax.legend(frameon=False)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    fig.tight_layout()
    fig.savefig(FIGDIR / "fig3_coverage_by_well.png", dpi=200, bbox_inches="tight")
    plt.close(fig)


def fig4_alerts(data: dict) -> None:
    wells = data["usrop_loo"]["per_well"]
    ids = [w["well_id"] for w in wells]
    x = np.arange(len(ids))
    width = 0.35
    fig, ax = plt.subplots(figsize=(9, 4))
    ax.bar(
        x - width / 2,
        [w["point_alert_f1"] if w["point_alert_f1"] == w["point_alert_f1"] else 0 for w in wells],
        width,
        label="Point alert F1 (ŷ<τ)",
        color="#1f3a5f",
    )
    ax.bar(
        x + width / 2,
        [w["gated_abstention_rate"] for w in wells],
        width,
        label="Gated abstention rate",
        color="#c47b2c",
    )
    ax.set_xticks(x)
    ax.set_xticklabels(ids, rotation=30, ha="right")
    ax.set_ylabel("Score")
    ax.set_ylim(0, 1.05)
    ax.set_title("Low-ROP point alerts vs conformal-gated abstention")
    ax.legend(frameon=False)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    fig.tight_layout()
    fig.savefig(FIGDIR / "fig4_alert_precision_recall.png", dpi=200, bbox_inches="tight")
    plt.close(fig)


def fig5_forge_transfer(data: dict) -> None:
    fe = data["forge_external"]
    labels = ["Mean MAE", "Ridge MAE", "HGB MAE", "Cov pooled", "Cov local", "Point F1"]
    values = [
        fe["mae_mean"],
        fe["mae_ridge"],
        fe["mae_hgb"],
        fe["coverage_pooled"],
        fe["coverage_local"],
        fe["point_alert_f1"] if fe["point_alert_f1"] == fe["point_alert_f1"] else 0.0,
    ]
    fig, ax = plt.subplots(figsize=(9, 4))
    colors = ["#9aa7b5", "#4f6d8c", "#1f3a5f", "#7a8f9e", "#2a6f7a", "#c47b2c"]
    ax.bar(labels, values, color=colors)
    ax.set_title("Utah FORGE 58-32 external check (domain transfer)")
    ax.set_ylabel("Value (MAE m/h or rate)")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    plt.xticks(rotation=20, ha="right")
    fig.tight_layout()
    fig.savefig(FIGDIR / "fig5_forge_external.png", dpi=200, bbox_inches="tight")
    plt.close(fig)


def fig6_width(data: dict) -> None:
    wells = data["usrop_loo"]["per_well"]
    ids = [w["well_id"] for w in wells]
    x = np.arange(len(ids))
    width = 0.35
    fig, ax = plt.subplots(figsize=(9, 4))
    ax.bar(x - width / 2, [w["width_pooled"] for w in wells], width, label="Pooled", color="#9aa7b5")
    ax.bar(x + width / 2, [w["width_local"] for w in wells], width, label="Local", color="#4f6d8c")
    ax.set_xticks(x)
    ax.set_xticklabels(ids, rotation=30, ha="right")
    ax.set_ylabel("Mean interval width (m/h)")
    ax.set_title("Conformal interval width by held-out well")
    ax.legend(frameon=False)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    fig.tight_layout()
    fig.savefig(FIGDIR / "fig6_interval_width.png", dpi=200, bbox_inches="tight")
    plt.close(fig)


def fig7_scope(data: dict) -> None:
    fig, ax = plt.subplots(figsize=(10, 2.8))
    ax.axis("off")
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 3)
    ax.text(
        0.2,
        2.2,
        "In scope: offline ROP intervals & low-ROP alerts on public USROP/FORGE logs",
        fontsize=11,
        color="#14532d",
    )
    ax.text(
        0.2,
        1.3,
        "Out of scope: closed-loop control, live SCADA, certified field advisory",
        fontsize=11,
        color="#7f1d1d",
    )
    ax.text(
        0.2,
        0.5,
        "Limits: FORGE feature gaps (imputed); low-ROP label is a train-quantile proxy, not annotated stick-slip",
        fontsize=10,
        color="#444",
    )
    fig.tight_layout()
    fig.savefig(FIGDIR / "fig7_scope_limits.png", dpi=200, bbox_inches="tight")
    plt.close(fig)


def main() -> None:
    FIGDIR.mkdir(parents=True, exist_ok=True)
    data = _load()
    fig1_graphical_abstract(data)
    fig2_mae_by_well(data)
    fig3_coverage(data)
    fig4_alerts(data)
    fig5_forge_transfer(data)
    fig6_width(data)
    fig7_scope(data)
    print(f"Figures written to {FIGDIR}")


if __name__ == "__main__":
    main()
