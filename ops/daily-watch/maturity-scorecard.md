# i-Drill maturity scorecard

Last automated update: _updated by daily-watch job_

| Dimension | Current | Target (pilot) | Evidence / gap | Next action |
|-----------|---------|----------------|----------------|-------------|
| TRL (overall) | 4–5 | 6 (pilot measured) | Lab/demo stack; simulated datasets; no public field deployment | Land one paid pilot with KPI baseline |
| Real-time monitoring | 5 | 6 | Docker + Kafka + React dashboard | Connect live SCADA/WITSML on pilot rig |
| RL advisory | 4 | 5–6 | PPO/SAC training scripts; sim env | Calibrate on pilot wells; human-in-loop UX |
| Predictive maintenance | 4 | 5 | RUL modules present | Validate on real equipment telemetry |
| Safety advisory | 4 | 5 | Kick/stuck heuristics in code | Engineering review of thresholds |
| Security / RBAC | 5 | 6 | JWT, headers, Compose secret hardening | Pen-test / customer security questionnaire |
| WITSML / protocol | 3 | 5 | Export mentions; connector docs | MVP live connector in pilot |
| Closed-loop control | 2 | n/a (phase 1) | Explicitly out of scope for pilot | Keep advisory-only positioning |
| Market readiness | Limited pilot | Pilot contract | No named paying customer in public evidence | Pilot SoW + pricing |
| Docs (FA/EN) | 5 | 5 | Strong Persian/English ops guides | Keep in sync with connectors |

## Hard honesty gates

- Do **not** claim field NPT % reduction without measured pilot data.
- Do **not** claim safety certification or closed-loop autonomy.
- Do **not** invent customers, revenue, or benchmarks.

## Near-term checklist

- [ ] Pilot customer identified
- [ ] Data dictionary + IT VLAN plan
- [ ] KPI baseline signed
- [ ] WITSML/SCADA ingest path proven
- [ ] Weekly scorecard reviewed by founder

## Automation log

- 2026-12-15: baseline committed with daily-watch scaffolding; smoke PASS locally (skip-network)
