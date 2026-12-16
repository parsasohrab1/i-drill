"""One-command maturity level 5 evaluation.

Usage (from repo root):
  python -m research.i_drill_validation.run_eval
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

# Allow `python -m research.i_drill_validation.run_eval` from repo root
ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from research.i_drill_validation.download_public_data import download_forge, download_usrop
from research.i_drill_validation.evaluate import run_all
from research.i_drill_validation.figures_from_results import main as make_figures


def main() -> None:
    download_usrop()
    download_forge()
    payload = run_all()
    make_figures()
    summary = {
        "usrop_coverage_pooled_mean": payload["usrop_loo"]["coverage_pooled_mean"],
        "usrop_coverage_local_mean": payload["usrop_loo"]["coverage_local_mean"],
        "usrop_coverage_local_worst": payload["usrop_loo"]["coverage_local_worst_well"],
        "usrop_mae_hgb_mean": payload["usrop_loo"]["mae_hgb_mean"],
        "usrop_point_alert_f1_mean": payload["usrop_loo"]["point_alert_f1_mean"],
        "forge_coverage_local": payload["forge_external"]["coverage_local"],
        "forge_mae_hgb": payload["forge_external"]["mae_hgb"],
        "results": str(Path(__file__).resolve().parent / "results" / "results.json"),
    }
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
