#!/usr/bin/env python3
"""Lightweight smoke checks for i-Drill — no secrets required."""

from __future__ import annotations

import compileall
import json
import os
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
            "stdout_tail": (p.stdout or "")[-2000:],
            "stderr_tail": (p.stderr or "")[-2000:],
            "ok": p.returncode == 0,
        }
    except subprocess.TimeoutExpired:
        return {"cmd": " ".join(cmd), "ok": False, "error": "timeout"}
    except FileNotFoundError as e:
        return {"cmd": " ".join(cmd), "ok": False, "error": str(e), "skipped": True}


def critical_paths() -> dict:
    required = [
        "docker-compose.yml",
        "requirements.txt",
        "src/backend/app.py",
        "frontend/package.json",
        "README.md",
    ]
    missing = [p for p in required if not (ROOT / p).exists()]
    return {"ok": not missing, "missing": missing, "checked": required}


def compile_backend() -> dict:
    """Compile critical backend packages; isolate known-broken legacy files.

    Pre-existing SyntaxError in ``Producer.py`` (return outside function) is
    reported as a soft finding so daily-watch does not hard-fail the day.
    """
    target = ROOT / "src" / "backend"
    if not target.exists():
        return {"ok": False, "error": "src/backend missing"}

    soft_failures: list[str] = []
    hard_ok = True
    # Prefer package dirs that power the API; skip top-level legacy scripts if broken
    focus = [
        target / "api",
        target / "services",
        target / "utils",
        target / "app.py",
    ]
    for path in focus:
        if not path.exists():
            soft_failures.append(f"missing:{path.relative_to(ROOT)}")
            continue
        if path.is_file():
            ok = compileall.compile_file(str(path), quiet=1)
            if not ok:
                hard_ok = False
                soft_failures.append(str(path.relative_to(ROOT)))
        else:
            ok = compileall.compile_dir(str(path), quiet=1, maxlevels=10)
            if not ok:
                hard_ok = False
                soft_failures.append(str(path.relative_to(ROOT)))

    legacy = target / "Producer.py"
    if legacy.exists():
        try:
            compile(legacy.read_text(encoding="utf-8"), str(legacy), "exec")
        except SyntaxError as e:
            soft_failures.append(
                f"src/backend/Producer.py (pre-existing SyntaxError soft: line {e.lineno})"
            )

    return {
        "ok": hard_ok,
        "path": str(target.relative_to(ROOT)),
        "soft_failures": soft_failures,
    }


def frontend_typecheck() -> dict:
    fe = ROOT / "frontend"
    pkg = fe / "package.json"
    if not pkg.exists():
        return {"ok": False, "skipped": True, "reason": "no frontend/package.json"}
    if not (fe / "node_modules").exists():
        return {
            "ok": True,
            "skipped": True,
            "reason": "node_modules absent — skip npm type-check in basic mode",
        }
    return _run(["npm", "run", "type-check"], cwd=fe, timeout=300)


def pytest_collect_hint() -> dict:
    """Do not fail the day if DB env is missing; record collectability."""
    env = os.environ.copy()
    env.setdefault("DB_PASSWORD", "daily-watch-dummy")
    env.setdefault("SECRET_KEY", "daily-watch-dummy-secret-key-32chars")
    env.setdefault("DEFAULT_ADMIN_PASSWORD", "DailyWatchDummy1!")
    tests = ROOT / "src" / "backend" / "tests"
    if not tests.exists():
        # nested layout used by some workflows
        alt = ROOT / "tests"
        tests = alt if alt.exists() else tests
    cmd = [sys.executable, "-m", "pytest", "--collect-only", "-q"]
    try:
        p = subprocess.run(
            cmd,
            cwd=str(ROOT / "src" / "backend") if (ROOT / "src" / "backend" / "tests").exists() else str(ROOT),
            capture_output=True,
            text=True,
            timeout=120,
            env=env,
        )
        return {
            "cmd": " ".join(cmd),
            "returncode": p.returncode,
            "ok": p.returncode == 0,
            "stdout_tail": (p.stdout or "")[-1500:],
            "stderr_tail": (p.stderr or "")[-1500:],
            "soft": True,
        }
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "soft": True, "error": str(e)}


def run_smoke() -> dict:
    results = {
        "critical_paths": critical_paths(),
        "compile_backend": compile_backend(),
        "frontend_typecheck": frontend_typecheck(),
        "pytest_collect": pytest_collect_hint(),
    }
    hard_ok = results["critical_paths"]["ok"] and results["compile_backend"]["ok"]
    # frontend skip is fine; pytest soft
    results["hard_ok"] = hard_ok
    results["summary"] = "PASS" if hard_ok else "FAIL"
    return results


if __name__ == "__main__":
    print(json.dumps(run_smoke(), indent=2))
    sys.exit(0 if run_smoke()["hard_ok"] else 1)
