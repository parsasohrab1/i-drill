"""Download public drilling datasets used by the maturity level 5 evaluation.

Sources
-------
USROP (Volve-derived ROP benchmark)
  - URL: https://github.com/AndrzejTunkiel/USROP
  - Paper: Tunkiel et al., J. Pet. Sci. Eng. (2021), doi:10.1016/j.petrol.2020.108069
  - Licence: CC BY-NC-SA 4.0

Utah FORGE Well 58-32 processed Pason log
  - URL: https://gdr.openei.org/submissions/1113
  - DOI: 10.15121/1495411
  - Licence: CC BY 4.0
"""

from __future__ import annotations

import hashlib
import json
import shutil
import tempfile
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import urlretrieve

ROOT = Path(__file__).resolve().parents[2]
USROP_DIR = ROOT / "data" / "public" / "usrop"
FORGE_DIR = ROOT / "data" / "public" / "forge"

USROP_ZIP = "https://github.com/AndrzejTunkiel/USROP/archive/refs/heads/master.zip"
USROP_FILES = [
    "USROP_A 0 N-NA_F-9_Ad.csv",
    "USROP_A 1 N-S_F-7d.csv",
    "USROP_A 2 N-SH_F-14d.csv",
    "USROP_A 3 N-SH-F-15d.csv",
    "USROP_A 4 N-SH_F-15Sd.csv",
    "USROP_A 5 N-SH-F-5d.csv",
    "USROP_A 6 N-SH_F-9d.csv",
]

FORGE_URL = (
    "https://gdr.openei.org/files/1113/Well_58-32_processed_pason_log.csv"
)
FORGE_NAME = "Well_58-32_processed_pason_log.csv"


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def write_manifest(path: Path, payload: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2) + "\n")


def usrop_ready() -> bool:
    return all((USROP_DIR / name).is_file() for name in USROP_FILES)


def forge_ready() -> bool:
    return (FORGE_DIR / FORGE_NAME).is_file()


def download_usrop(force: bool = False) -> Path:
    USROP_DIR.mkdir(parents=True, exist_ok=True)
    if usrop_ready() and not force:
        _refresh_usrop_manifest()
        return USROP_DIR

    with tempfile.TemporaryDirectory() as tmp:
        zip_path = Path(tmp) / "usrop.zip"
        print(f"Downloading USROP from {USROP_ZIP} ...")
        urlretrieve(USROP_ZIP, zip_path)
        with zipfile.ZipFile(zip_path) as zf:
            zf.extractall(tmp)
        extracted = next(Path(tmp).glob("USROP-*"))
        for name in USROP_FILES:
            src = extracted / name
            if not src.is_file():
                src = extracted / "Code" / name
            if not src.is_file():
                raise FileNotFoundError(f"Missing USROP file in archive: {name}")
            shutil.copy2(src, USROP_DIR / name)
        readme = extracted / "README.md"
        if readme.is_file():
            shutil.copy2(readme, USROP_DIR / "SOURCE_README.md")

    _refresh_usrop_manifest()
    return USROP_DIR


def _refresh_usrop_manifest() -> None:
    files = []
    for name in USROP_FILES:
        p = USROP_DIR / name
        files.append(
            {
                "name": name,
                "bytes": p.stat().st_size,
                "sha256": sha256_file(p),
            }
        )
    write_manifest(
        USROP_DIR / "MANIFEST.json",
        {
            "dataset": "USROP",
            "source_url": "https://github.com/AndrzejTunkiel/USROP",
            "paper_doi": "10.1016/j.petrol.2020.108069",
            "licence": "CC BY-NC-SA 4.0",
            "downloaded_utc": datetime.now(timezone.utc).isoformat(),
            "files": files,
        },
    )


def download_forge(force: bool = False) -> Path:
    FORGE_DIR.mkdir(parents=True, exist_ok=True)
    dest = FORGE_DIR / FORGE_NAME
    if dest.is_file() and not force:
        _refresh_forge_manifest()
        return FORGE_DIR

    print(f"Downloading Utah FORGE 58-32 from {FORGE_URL} ...")
    urlretrieve(FORGE_URL, dest)
    _refresh_forge_manifest()
    return FORGE_DIR


def _refresh_forge_manifest() -> None:
    dest = FORGE_DIR / FORGE_NAME
    write_manifest(
        FORGE_DIR / "MANIFEST.json",
        {
            "dataset": "Utah FORGE Well 58-32 Processed Pason Log",
            "source_url": "https://gdr.openei.org/submissions/1113",
            "doi": "10.15121/1495411",
            "licence": "CC BY 4.0",
            "downloaded_utc": datetime.now(timezone.utc).isoformat(),
            "files": [
                {
                    "name": FORGE_NAME,
                    "bytes": dest.stat().st_size,
                    "sha256": sha256_file(dest),
                }
            ],
        },
    )


def main() -> None:
    download_usrop()
    download_forge()
    print("Public data ready:")
    print(f"  USROP -> {USROP_DIR}")
    print(f"  FORGE -> {FORGE_DIR}")


if __name__ == "__main__":
    main()
