#!/usr/bin/env python3
"""Stamp maturity-scorecard.md with the latest daily-watch timestamp and smoke summary."""

from __future__ import annotations

import re
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
SCORECARD = HERE / "maturity-scorecard.md"


def update_scorecard(smoke_summary: str, watch_change_count: int) -> str:
    now = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    text = SCORECARD.read_text(encoding="utf-8")
    stamp = (
        f"Last automated update: {now}  \n"
        f"Smoke: **{smoke_summary}** · Competitor/tech hash changes (incl. first seen): **{watch_change_count}**"
    )
    if re.search(r"Last automated update:.*", text):
        text = re.sub(r"Last automated update:.*", stamp.replace("\n", " "), text, count=1)
    else:
        text = stamp + "\n\n" + text
    # Keep a short append-only log at the bottom
    log_line = f"- {now}: smoke={smoke_summary}; watch_changes={watch_change_count}"
    if "## Automation log" not in text:
        text = text.rstrip() + "\n\n## Automation log\n\n" + log_line + "\n"
    else:
        text = text.rstrip() + "\n" + log_line + "\n"
    SCORECARD.write_text(text, encoding="utf-8")
    return text
