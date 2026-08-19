"""
Equipment Monitoring API Routes

Exposes the per-component RUL predictions and anomaly-detection status
already computed by PredictiveMaintenanceService's background monitoring
loop (started at app startup - see app.py), for every piece of rig-top
equipment it tracks (mud_pump, top_drive, drawworks, rotary_table,
shale_shaker, crown_block, bop, mud_system, power_system, drill_bit).
"""
from fastapi import APIRouter, Depends
from typing import Any, Dict, List
import logging

from services.predictive_maintenance_service import predictive_maintenance_service
from api.dependencies import get_current_user
from api.models.schemas import User

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/equipment", tags=["Equipment Monitoring"])


@router.get("/status/{rig_id}")
async def get_equipment_status(
    rig_id: str,
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    """
    Current RUL + anomaly status for every monitored equipment component
    on a rig, as last computed by the background monitoring loop.

    RUL entries are only present once the background loop has produced at
    least one successful prediction for that component - if the RUL/ML
    models aren't installed (requirements/ml.txt), or there isn't yet
    enough historical data, a component simply won't have an "rul" key
    rather than showing a fabricated number.
    """
    rul_by_component = predictive_maintenance_service.rul_cache.get(rig_id, {})

    components: List[Dict[str, Any]] = []
    for component in predictive_maintenance_service.components:
        entry: Dict[str, Any] = {"component": component}

        rul_data = rul_by_component.get(component)
        if rul_data:
            entry["rul"] = rul_data

        anomaly_key = f"{rig_id}_{component}"
        anomaly_deque = predictive_maintenance_service.anomaly_history.get(anomaly_key)
        if anomaly_deque:
            entry["latest_anomaly"] = anomaly_deque[-1]

        components.append(entry)

    return {
        "success": True,
        "rig_id": rig_id,
        "components": components,
        "monitoring_active": predictive_maintenance_service.running,
    }
