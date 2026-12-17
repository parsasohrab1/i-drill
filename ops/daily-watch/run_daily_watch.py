#!/usr/bin/env python3
"""Orchestrate i-Drill daily product watch (local + CI)."""

from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from competitor_watch import run_watch  # noqa: E402
from deps_check import run_deps  # noqa: E402
from smoke_checks import run_smoke  # noqa: E402
from update_scorecard import update_scorecard  # noqa: E402


def write_markdown_report(outdir: Path, payload: dict) -> Path:
    day = payload["date"]
    path = outdir / f"daily-report-{day}.md"
    smoke = payload["smoke"]
    deps = payload["deps"]
    watch = payload["watch"]
    lines = [
        f"# i-Drill daily watch — {day}",
        "",
        f"Generated: {payload['generated_at']}",
        "",
        "## Smoke checks",
        f"- Summary: **{smoke.get('summary')}** (hard_ok={smoke.get('hard_ok')})",
        f"- Critical paths: {'OK' if smoke['critical_paths']['ok'] else 'MISSING ' + str(smoke['critical_paths'].get('missing'))}",
        f"- Backend compileall: {'OK' if smoke['compile_backend']['ok'] else 'FAIL'}",
        f"- Frontend type-check: {smoke['frontend_typecheck']}",
        f"- Pytest collect (soft): ok={smoke['pytest_collect'].get('ok')} soft={smoke['pytest_collect'].get('soft')}",
        "",
        "## Dependency / security pulse",
        f"- pip outdated exit: {deps.get('pip_outdated', {}).get('returncode')}",
        f"- pip-audit: skipped={deps.get('pip_audit', {}).get('skipped')} returncode={deps.get('pip_audit', {}).get('returncode')}",
        f"- npm audit: {deps.get('npm_audit', {})}",
        "",
        "## Competitor & technology watch",
        f"- Network skipped: {watch.get('skipped_network', False)}",
        f"- Change signals: {watch.get('change_count', 0)}",
        "",
    ]
    for c in watch.get("changes", [])[:40]:
        lines.append(f"- {c.get('status')}: {c.get('name')} {('— ' + c['title']) if c.get('title') else ''}")
    lines += [
        "",
        "## Maturity scorecard",
        "See `ops/daily-watch/maturity-scorecard.md`.",
        "",
        "## Keywords tracked",
        ", ".join(watch.get("keywords", [])),
        "",
        "## Honesty reminder",
        "Do not promote TRL or customer claims beyond the scorecard evidence.",
        "",
    ]
    path.write_text("\n".join(lines), encoding="utf-8")
    return path


def maybe_webhook(summary: str) -> None:
    url = os.environ.get("DAILY_WATCH_WEBHOOK_URL")
    if not url:
        return
    body = json.dumps({"text": summary}).encode("utf-8")
    req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"}, method="POST")
    try:
        urllib.request.urlopen(req, timeout=15)
    except Exception as e:  # noqa: BLE001
        print(f"webhook failed: {e}", file=sys.stderr)


def upsert_github_issue(report_md: str, title: str) -> None:
    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    repo = os.environ.get("GITHUB_REPOSITORY")
    if not token or not repo:
        print("GitHub issue upsert skipped (GITHUB_TOKEN / GITHUB_REPOSITORY not set)")
        return
    api = f"https://api.github.com/repos/{repo}"
    headers = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "i-drill-daily-watch",
    }

    def _req(method: str, url: str, data: dict | None = None):
        body = None if data is None else json.dumps(data).encode("utf-8")
        req = urllib.request.Request(url, data=body, headers={**headers, "Content-Type": "application/json"}, method=method)
        with urllib.request.urlopen(req, timeout=30) as resp:
            return json.loads(resp.read().decode("utf-8"))

    # ensure label
    try:
        _req("POST", f"{api}/labels", {"name": "daily-watch", "color": "1AA6A0", "description": "Daily product watch report"})
    except urllib.error.HTTPError as e:
        if e.code not in (409, 422):
            print(f"label create note: HTTP {e.code}", file=sys.stderr)

    # find existing open issue with label
    try:
        issues = _req("GET", f"{api}/issues?state=open&labels=daily-watch&per_page=10")
    except Exception as e:  # noqa: BLE001
        print(f"issue list failed: {e}", file=sys.stderr)
        return
    body = report_md[:60000]
    if issues:
        issue = issues[0]
        _req("PATCH", f"{api}/issues/{issue['number']}", {"title": title, "body": body})
        print(f"Updated issue #{issue['number']}")
    else:
        created = _req("POST", f"{api}/issues", {"title": title, "body": body, "labels": ["daily-watch"]})
        print(f"Opened issue #{created.get('number')}")


def main() -> int:
    parser = argparse.ArgumentParser(description="i-Drill daily product watch")
    parser.add_argument("--skip-network", action="store_true")
    parser.add_argument("--outdir", default=str(HERE / "reports"))
    parser.add_argument("--no-issue", action="store_true")
    args = parser.parse_args()

    outdir = Path(args.outdir)
    outdir.mkdir(parents=True, exist_ok=True)
    now = datetime.now(timezone.utc)
    day = now.strftime("%Y-%m-%d")

    smoke = run_smoke()
    deps = run_deps()
    watch = run_watch(skip_network=args.skip_network)
    update_scorecard(smoke.get("summary", "UNKNOWN"), int(watch.get("change_count") or 0))

    payload = {
        "date": day,
        "generated_at": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "smoke": smoke,
        "deps": deps,
        "watch": {
            "skipped_network": watch.get("skipped_network", False),
            "change_count": watch.get("change_count", 0),
            "changes": watch.get("changes", []),
            "keywords": watch.get("keywords", []),
            "entry_errors": [e for e in watch.get("entries", []) if not e.get("ok")],
        },
    }
    json_path = outdir / f"daily-report-{day}.json"
    json_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    md_path = write_markdown_report(outdir, payload)

    summary = (
        f"i-Drill daily-watch {day}: smoke={smoke.get('summary')} "
        f"watch_changes={watch.get('change_count', 0)} report={md_path.name}"
    )
    print(summary)
    maybe_webhook(summary)
    if not args.no_issue:
        upsert_github_issue(md_path.read_text(encoding="utf-8"), f"daily-watch {day}")

    return 0 if smoke.get("hard_ok") else 1


if __name__ == "__main__":
    raise SystemExit(main())
