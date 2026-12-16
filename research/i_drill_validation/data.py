"""Load and clean USROP and Utah FORGE drilling tables."""

from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd

from .download_public_data import FORGE_DIR, FORGE_NAME, USROP_DIR, USROP_FILES

USROP_FEATURE_MAP = {
    "Measured Depth m": "depth_m",
    "Weight on Bit kkgf": "wob",
    "Average Standpipe Pressure kPa": "spp",
    "Average Surface Torque kN.m": "torque",
    "Rate of Penetration m/h": "rop",
    "Average Rotary Speed rpm": "rpm",
    "Mud Flow In L/min": "flow_in",
    "Mud Density In g/cm3": "mud_density",
    "Diameter mm": "diameter",
    "Average Hookload kkgf": "hookload",
    "Hole Depth (TVD) m": "tvd",
    "USROP Gamma gAPI": "gamma",
}

USROP_FEATURES = [
    "wob",
    "spp",
    "torque",
    "rpm",
    "flow_in",
    "mud_density",
    "diameter",
    "hookload",
    "tvd",
    "gamma",
]

WELL_ID_FROM_FILE = {
    "USROP_A 0 N-NA_F-9_Ad.csv": "F-9A",
    "USROP_A 1 N-S_F-7d.csv": "F-7",
    "USROP_A 2 N-SH_F-14d.csv": "F-14",
    "USROP_A 3 N-SH-F-15d.csv": "F-15",
    "USROP_A 4 N-SH_F-15Sd.csv": "F-15S",
    "USROP_A 5 N-SH-F-5d.csv": "F-5",
    "USROP_A 6 N-SH_F-9d.csv": "F-9",
}


def _clean_numeric(df: pd.DataFrame, cols: list[str]) -> pd.DataFrame:
    out = df.copy()
    for c in cols:
        out[c] = pd.to_numeric(out[c], errors="coerce")
    return out


def load_usrop(data_dir: Path | None = None) -> pd.DataFrame:
    """Return cleaned USROP table with well_id and standardised columns."""
    root = data_dir or USROP_DIR
    frames = []
    for name in USROP_FILES:
        path = root / name
        if not path.is_file():
            raise FileNotFoundError(
                f"Missing {path}. Run: python -m research.i_drill_validation.download_public_data"
            )
        raw = pd.read_csv(path)
        rename = {k: v for k, v in USROP_FEATURE_MAP.items() if k in raw.columns}
        df = raw.rename(columns=rename)
        needed = ["rop"] + USROP_FEATURES
        missing = [c for c in needed if c not in df.columns]
        if missing:
            raise ValueError(f"{name} missing columns: {missing}")
        df = _clean_numeric(df, needed)
        df = df.replace([np.inf, -np.inf], np.nan).dropna(subset=needed)
        # Keep on-bottom-like rows: positive ROP and sensors in plausible ranges
        df = df[(df["rop"] > 0.05) & (df["rop"] < 200)]
        df = df[(df["rpm"] >= 0) & (df["wob"] >= 0)]
        df["well_id"] = WELL_ID_FROM_FILE[name]
        df["source"] = "USROP"
        frames.append(df[["well_id", "source", "rop"] + USROP_FEATURES])
    out = pd.concat(frames, ignore_index=True)
    return out


def load_forge_58_32(data_dir: Path | None = None) -> pd.DataFrame:
    """Map Utah FORGE 58-32 processed Pason columns onto the USROP feature set.

    Domain transfer: units and sensors differ. We convert where possible and
    leave unavailable channels (gamma, diameter, mud density) as NaN so the
    caller can either impute from training medians or drop them.
    """
    root = data_dir or FORGE_DIR
    path = root / FORGE_NAME
    if not path.is_file():
        raise FileNotFoundError(
            f"Missing {path}. Run: python -m research.i_drill_validation.download_public_data"
        )
    raw = pd.read_csv(path)
    # kgf ≈ 9.80665 N; kkgf is metric ton-force ≈ 9.80665 kN
    # FORGE WOB is kg; convert to kkgf: kg / 1000
    # Hookload similarly
    # Pump press KPa already matches spp
    # Torque: FORGE Surface Torque (KPa) is not kN.m — leave unmapped (NaN)
    # Flow: liters/min matches
    df = pd.DataFrame(
        {
            "well_id": "FORGE-58-32",
            "source": "FORGE",
            "rop": pd.to_numeric(raw["ROP(1 m)"], errors="coerce"),
            "wob": pd.to_numeric(raw["weight on bit (kg)"], errors="coerce") / 1000.0,
            "spp": pd.to_numeric(raw["Pump Press (KPa)"], errors="coerce"),
            "torque": np.nan,  # incompatible unit in source table
            "rpm": pd.to_numeric(raw["Rotary Speed (rpm)"], errors="coerce"),
            "flow_in": pd.to_numeric(raw["Flow In(liters/min)"], errors="coerce"),
            "mud_density": np.nan,
            "diameter": np.nan,
            "hookload": pd.to_numeric(raw["Hookload (kg)"], errors="coerce") / 1000.0,
            "tvd": pd.to_numeric(raw["Depth(m)"], errors="coerce"),
            "gamma": np.nan,
        }
    )
    df = df.replace([np.inf, -np.inf], np.nan)
    df = df.dropna(subset=["rop", "wob", "spp", "rpm", "flow_in", "hookload", "tvd"])
    df = df[(df["rop"] > 0.05) & (df["rop"] < 200)]
    df = df[(df["rpm"] >= 0) & (df["wob"] >= 0)]
    return df.reset_index(drop=True)
