#!/usr/bin/env python3
"""Fetch public competitor/tech pages and summarise changes (no API keys)."""

from __future__ import annotations

import hashlib
import json
import re
import ssl
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
SOURCES = HERE / "sources.json"
STATE = HERE / "reports" / "watch-state.json"


def _fetch(url: str, timeout: int = 25) -> dict:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "i-drill-daily-watch/1.0 (+https://github.com/parsasohrab1/i-drill)"},
        method="GET",
    )
    ctx = ssl.create_default_context()
    try:
        with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
            raw = resp.read(500_000)
            ctype = resp.headers.get("Content-Type", "")
            text = raw.decode("utf-8", errors="replace")
            # strip tags lightly for hash stability
            plain = re.sub(r"<script[\s\S]*?</script>", " ", text, flags=re.I)
            plain = re.sub(r"<style[\s\S]*?</style>", " ", plain, flags=re.I)
            plain = re.sub(r"<[^>]+>", " ", plain)
            plain = re.sub(r"\s+", " ", plain).strip()
            digest = hashlib.sha256(plain.encode("utf-8", errors="replace")).hexdigest()
            title_m = re.search(r"<title[^>]*>(.*?)</title>", text, flags=re.I | re.S)
            title = re.sub(r"\s+", " ", title_m.group(1)).strip() if title_m else ""
            return {
                "url": url,
                "ok": True,
                "status": getattr(resp, "status", 200),
                "content_type": ctype,
                "sha256": digest,
                "title": title[:200],
                "snippet": plain[:400],
                "bytes": len(raw),
            }
    except Exception as e:  # noqa: BLE001
        return {"url": url, "ok": False, "error": str(e)[:300]}


def run_watch(skip_network: bool = False) -> dict:
    cfg = json.loads(SOURCES.read_text(encoding="utf-8"))
    STATE.parent.mkdir(parents=True, exist_ok=True)
    prev = {}
    if STATE.exists():
        try:
            prev = json.loads(STATE.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            prev = {}

    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    entries = []
    if skip_network:
        return {
            "generated_at": now,
            "skipped_network": True,
            "entries": [],
            "changes": [],
            "keywords": cfg.get("keywords", []),
        }

    for group in ("competitors", "feeds", "tech_watch"):
        for item in cfg.get(group, []):
            name = item.get("name", item["url"])
            result = _fetch(item["url"])
            result["name"] = name
            result["group"] = group
            result["notes"] = item.get("notes", "")
            entries.append(result)

    changes = []
    new_state = {"updated_at": now, "hashes": {}}
    old_hashes = (prev or {}).get("hashes", {})
    for e in entries:
        if not e.get("ok"):
            changes.append({"name": e["name"], "status": "fetch_failed", "error": e.get("error")})
            continue
        h = e["sha256"]
        new_state["hashes"][e["url"]] = {"sha256": h, "title": e.get("title"), "name": e["name"]}
        old = old_hashes.get(e["url"], {}).get("sha256")
        if old is None:
            changes.append({"name": e["name"], "status": "first_seen", "title": e.get("title")})
        elif old != h:
            changes.append({"name": e["name"], "status": "content_hash_changed", "title": e.get("title")})
        else:
            changes.append({"name": e["name"], "status": "unchanged", "title": e.get("title")})

    STATE.write_text(json.dumps(new_state, indent=2), encoding="utf-8")
    return {
        "generated_at": now,
        "keywords": cfg.get("keywords", []),
        "entries": entries,
        "changes": changes,
        "change_count": sum(1 for c in changes if c["status"] in ("content_hash_changed", "first_seen")),
    }


if __name__ == "__main__":
    print(json.dumps(run_watch(), indent=2)[:4000])
