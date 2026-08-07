# i-Drill Setup Guide

This is the single canonical setup guide for i-Drill. It replaces the
previously overlapping `DASHBOARD_QUICK_START.md`, `DASHBOARD_SETUP_EN.md`,
and `START_HERE_FA.md` (Persian speakers: see `SETUP_GUIDE_FA.md`), which
had drifted out of sync with each other (conflicting frontend port numbers,
hardcoded developer-machine paths, etc.). If you're looking for one of
those files, this is where the content moved.

## Prerequisites

- **Python 3.12+**
- **Node.js 18+** and npm
- **PostgreSQL 12+**
- **Docker & Docker Compose** (optional, but the easiest way to get
  Postgres/Redis/Kafka/MLflow running together — see `docker-compose.yml`)
- Git

## Quick Start (Docker Compose)

The fastest path to a fully working stack, including Kafka and the
database:

```bash
git clone https://github.com/Ai-ithub/i-drill.git
cd i-drill
docker-compose up -d
```

Then open:

- **Frontend:** http://localhost:3001
- **Backend API:** http://localhost:8001
- **API docs (Swagger):** http://localhost:8001/docs

## Manual Setup

Use this when you want to run the backend and/or frontend directly (e.g.
for active development with hot reload), against services started however
you like (Docker Compose for just the infra, or your own local
Postgres/Kafka).

### Backend

```bash
pip install -r requirements/backend.txt
pip install -r requirements/dev.txt   # optional: pytest/ruff tooling
cd src/backend
python setup_backend.py               # first run only: creates tables, seeds sample data
python start_server.py                # or: uvicorn app:app --reload --port 8001
```

> Need the RL/ML research toolchain (PyTorch, TensorBoard, etc.)? Install
> `requirements/ml.txt` alongside the backend stack.

The backend requires a `SECRET_KEY` environment variable — see
`.env.example` at the repo root, or generate one with
`python src/backend/scripts/generate_secret_key.py`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server runs on **port 3001** (see `frontend/vite.config.ts`).

### Standalone Kafka producer/consumer (legacy data pipeline)

Separately from the FastAPI backend above, `src/backend/Producer.py` and
`src/backend/Consumer.py` are a lower-level pair of scripts that write
simulated sensor readings straight to Kafka and consume/store them via
`database_manager.py` and `config_loader.py`, without going through the
API server at all. Useful for testing the DVR (`src/processing/`) pipeline
in isolation:

```bash
cd src/backend
python Producer.py     # generates & publishes simulated readings
python Consumer.py     # consumes, runs DVR processing, writes to Postgres
```

Both read Kafka/Postgres connection settings from `config/kafka_config.yaml`
and the environment variables in `.env` (see `.env.example`).

## Access URLs

| Page | URL |
|------|-----|
| Real-Time Monitoring (home) | `http://localhost:3001/` |
| Admin Dashboard | `http://localhost:3001/dashboard` |
| Engineer Dashboard | `http://localhost:3001/engineer` |
| Historical Data | `http://localhost:3001/historical` |
| Predictions | `http://localhost:3001/predictions` |
| Maintenance | `http://localhost:3001/maintenance` |
| Reporting | `http://localhost:3001/reporting` |
| API docs (Swagger) | `http://localhost:8001/docs` |
| API docs (ReDoc) | `http://localhost:8001/redoc` |
| Health check | `http://localhost:8001/health` |

## Troubleshooting

**`ERR_CONNECTION_REFUSED` in the browser**
The frontend or backend isn't running. Confirm `npm run dev` is running in
`frontend/` and `python start_server.py` (or `uvicorn`) is running in
`src/backend/`.

**Port already in use**

```bash
# Linux/macOS
lsof -i :8001   # or :3001
kill <PID>

# Windows (PowerShell)
netstat -ano | findstr ":8001"
taskkill /PID <PID> /F
```

**Database connection failed**
Confirm PostgreSQL is running and reachable, and that `DATABASE_URL` (or
the individual `DB_*` variables) in your `.env` match a database that
actually exists. See `FIX_DB_PASSWORD.md` if you hit a password mismatch.

**`SECRET_KEY` error on startup**
The backend refuses to start without an explicit, non-placeholder
`SECRET_KEY` (this is intentional — see `SECRET_KEY_SECURITY_FIX.md`).
Generate one with `python src/backend/scripts/generate_secret_key.py` and
put it in `.env`.

**Module not found / stale `node_modules`**

```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
```

## Development

```bash
# Backend tests
pytest tests/

# Frontend tests
cd frontend
npm test
```

Code layout:

```
src/
├── backend/                # FastAPI app, routes, services
├── drilling_env/           # Physics simulation / RL environment
├── rul_prediction/         # Remaining Useful Life models
frontend/
└── src/                    # React + TypeScript dashboard
```

## Further reading

- [`DASHBOARD_GUIDE.md`](DASHBOARD_GUIDE.md) — tour of the dashboard pages
- [`DOCKER_SECURITY.md`](DOCKER_SECURITY.md) — hardening checklist before
  deploying with Docker Compose
- [`SECURITY_AND_IMPROVEMENTS.md`](SECURITY_AND_IMPROVEMENTS.md) —
  production readiness checklist
