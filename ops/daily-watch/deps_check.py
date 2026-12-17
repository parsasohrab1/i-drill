#!/usr/bin/env python3
"""Dependency / security pulse — best-effort, no secrets required."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def _run(cmd: list[str], cwd: Path | None = None, timeout: int = 180) -> dict:
    try:
        p = subprocess.run(
            cmd,
            cwd=str(cwd or ROOT),
            capture_output=True,
            text=True,
            timeout=timeout,
        )
        return {
            "cmd": " ".join(cmd),
            "returncode": p.returncode,
            "stdout_tail": (p.stdout or "")[-3000:],
            "stderr_tail": (p.stderr or "")[-1500:],
            "ok": p.returncode == 0,
        }
    except FileNotFoundError:
        return {"cmd": " ".join(cmd), "ok": False, "skipped": True, "reason": "tool not installed"}
    except subprocess.TimeoutExpired:
        return {"cmd": " ".join(cmd), "ok": False, "error": "timeout"}


def run_deps() -> dict:
    out: dict = {"pip_outdated": None, "pip_audit": None, "npm_audit": None}
    # List outdated packages if venv/site has project deps; still useful as environment pulse
    out["pip_outdated"] = _run([sys.executable, "-m", "pip", "list", "--outdated", "--format=columns"], timeout=120)
    out["pip_audit"] = _run([sys.executable, "-m", "pip_audit", "-r", str(ROOT / "requirements.txt")], timeout=180)
    if out["pip_audit"].get("skipped") or out["pip_audit"].get("returncode") not in (0, 1):
        # pip-audit exit 1 = vulns found — still useful
        pass
    fe = ROOT / "frontend"
    if (fe / "package.json").exists():
        out["npm_audit"] = _run(["npm", "audit", "--json"], cwd=fe, timeout=180)
        # npm audit returns non-zero when vulns exist — treat as soft signal
        if out["npm_audit"].get("returncode") in (0, 1):
            out["npm_audit"]["ok"] = True
            out["npm_audit"]["soft_vuln_signal"] = out["npm_audit"].get("returncode") == 1
    else:
        out["npm_audit"] = {"skipped": True, "reason": "no frontend/package.json"}
    out["summary"] = "completed"
    return out


if __name__ == "__main__":
    print(json.dumps(run_deps(), indent=2)[:5000])
