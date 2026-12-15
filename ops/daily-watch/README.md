# i-Drill daily product watch

Scheduled GitHub Actions job (`.github/workflows/daily-product-watch.yml`) that runs once per day to:

1. **Smoke checks** — lightweight lint/test/build probes using tools already in the repo (no secrets required for basic mode).
2. **Dependency / security pulse** — `pip` outdated report + optional `npm audit` / `pip-audit` when available.
3. **Competitor & technology watch** — fetches public pages/feeds listed in `sources.json` and writes a short digest (no API keys required).
4. **Maturity scorecard** — refreshes `maturity-scorecard.md` with TRL / market-readiness checklist and next actions.
5. **Publish** — uploads `reports/` as a workflow artifact and opens/updates a single GitHub issue labelled `daily-watch`.

## Layout

| Path | Purpose |
|------|---------|
| `run_daily_watch.py` | Orchestrator (local + CI entrypoint) |
| `smoke_checks.py` | Repo smoke probes |
| `deps_check.py` | Dependency / audit summary |
| `competitor_watch.py` | Source fetch + digest |
| `update_scorecard.py` | Scorecard rewrite helper |
| `sources.json` | Competitor / keyword URLs |
| `maturity-scorecard.md` | Living TRL / readiness checklist |
| `reports/` | Generated daily outputs (gitignored except `.gitkeep`) |

## Local run (basic mode)

```bash
# from repo root
python3 ops/daily-watch/run_daily_watch.py
```

Optional flags:

```bash
python3 ops/daily-watch/run_daily_watch.py --skip-network   # smoke + deps + scorecard only
python3 ops/daily-watch/run_daily_watch.py --outdir /tmp/i-drill-watch
```

Exit code is non-zero only if smoke checks hard-fail (missing critical files / syntax errors). Network and audit soft-failures are recorded in the report.

## Optional secrets (CI)

| Secret | Effect when set |
|--------|-----------------|
| `GITHUB_TOKEN` | Provided automatically to Actions — used to upsert the `daily-watch` issue |
| `DAILY_WATCH_WEBHOOK_URL` | If set, POSTs a short JSON summary (Slack/compatible incoming webhook) |
| `BRIGHTDATA_API_TOKEN` / search keys | **Not required.** Reserved for a future enhanced watch mode; basic mode uses plain HTTPS GETs only |

Do not commit tokens. Basic mode must succeed without any repository secrets.

## Smoke check policy

- Prefer existing scripts: `python -m compileall` on `src/backend`, frontend `npm run type-check` when `node_modules` exists (otherwise skip with note).
- Never modify application source from this job.
- Never run destructive Docker teardown.

## Label

Create once (or let the workflow create it):

- Name: `daily-watch`
- Color: `1AA6A0`
- Description: Daily product watch report
