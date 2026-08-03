"""
Lightweight local reporting routes for dashboard development.
No auth / DB / Kafka required — returns realistic sample reports.
"""
from __future__ import annotations

import math
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional

from fastapi import APIRouter
from pydantic import BaseModel, Field

router = APIRouter(prefix="/reporting", tags=["Reporting & Analysis"])


class ReportTimeRangeRequest(BaseModel):
    rig_id: str = Field(..., description="Rig identifier")
    start_time: Optional[str] = None
    end_time: Optional[str] = None


class TrendAnalysisRequest(BaseModel):
    rig_id: str
    start_time: str
    end_time: str
    parameter: str = "rop"
    time_bucket: str = "hour"


def _parse_dt(value: Optional[str], fallback: datetime) -> datetime:
    if not value:
        return fallback
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00").split("+")[0])
    except Exception:
        return fallback


@router.post("/performance")
async def generate_performance_report(request: ReportTimeRangeRequest) -> Dict[str, Any]:
    return {
        "success": True,
        "source": "local",
        "report": {
            "summary": {
                "key_insights": [
                    f"{request.rig_id}: ROP efficiency above 24h baseline",
                    "Energy use trending down after parameter tuning",
                    "Drilling efficiency index stable in current section",
                ]
            },
            "current_metrics": {
                "rop_efficiency": 87.4,
                "energy_efficiency": 0.42,
                "drilling_efficiency_index": 78.6,
            },
            "statistics": {
                "rop_stats": {"min": 12.4, "max": 38.2, "average": 24.7, "current": 26.1},
                "depth_range": {"min": 4980.0, "max": 5125.0, "current": 5125.0},
            },
        },
    }


@router.post("/cost")
async def generate_cost_report(request: ReportTimeRangeRequest) -> Dict[str, Any]:
    return {
        "success": True,
        "source": "local",
        "report": {
            "summary": {
                "key_insights": [
                    "Time cost dominates current section spend",
                    "Energy cost 6% below plan",
                    "Cost/meter within AFE envelope",
                ]
            },
            "cost_breakdown": {
                "time_cost": 182450.0,
                "energy_cost": 24680.0,
                "total_cost": 214320.0,
                "cost_per_meter": 1478.07,
            },
            "budget_status": {
                "budget": 280000.0,
                "remaining_budget": 65680.0,
                "utilization_percent": 76.5,
            },
        },
    }


@router.post("/safety")
async def generate_safety_report(request: ReportTimeRangeRequest) -> Dict[str, Any]:
    return {
        "success": True,
        "source": "local",
        "report": {
            "summary": {
                "key_insights": [
                    "No uncontrolled well-control events in range",
                    "2 high-severity alerts acknowledged",
                    "Overall safety status: monitoring",
                ]
            },
            "current_status": {
                "active_alerts_count": 3,
                "critical_alerts": 1,
                "high_alerts": 2,
                "status": "monitoring",
            },
            "incidents_summary": {
                "alerts_by_severity": {"critical": 1, "high": 2, "medium": 4, "low": 3},
                "alerts_by_type": {
                    "pressure": 3,
                    "temperature": 2,
                    "vibration": 2,
                    "pit_volume": 3,
                },
            },
            "recent_incidents": [
                {
                    "title": "High Standpipe Pressure",
                    "alert_type": "pressure",
                    "message": "SPP exceeded envelope for 30s",
                    "timestamp": (datetime.now() - timedelta(minutes=15)).isoformat(),
                },
                {
                    "title": "Bit Temperature Rising",
                    "alert_type": "temperature",
                    "message": "Trend above formation baseline",
                    "timestamp": (datetime.now() - timedelta(minutes=45)).isoformat(),
                },
            ],
        },
    }


@router.post("/trends")
async def analyze_trends(request: TrendAnalysisRequest) -> Dict[str, Any]:
    base = {
        "rop": 24.0,
        "wob": 42.0,
        "rpm": 145.0,
        "torque": 12.0,
    }.get(request.parameter.lower(), 20.0)

    points: List[Dict[str, Any]] = []
    now = datetime.now()
    for i in range(12):
        average = round(base + math.sin(i / 2) * (base * 0.12) + i * 0.4, 2)
        points.append(
            {
                "timestamp": (now - timedelta(hours=11 - i)).strftime("%Y-%m-%d %H:%M"),
                "average": average,
                "min": round(average * 0.9, 2),
                "max": round(average * 1.1, 2),
            }
        )

    first = points[0]["average"]
    last = points[-1]["average"]
    change = ((last - first) / (first or 1.0)) * 100.0

    return {
        "success": True,
        "source": "local",
        "report": {
            "trend_summary": {
                "direction": "increasing" if change >= 0 else "decreasing",
                "change_percent": change,
            },
            "trend_data": points,
        },
    }


@router.post("/compare")
async def compare_operations(request: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "success": True,
        "source": "local",
        "report": {
            "summary": {
                "key_insights": [
                    "Current ROP +8% vs previous section",
                    "NPT hours reduced by 1.5h",
                ]
            }
        },
    }
