"""
API Routes Package
Exports all route modules
"""
import logging

from . import (
    health,
    sensor_data,
    maintenance,
    producer,
    config,
    auth,
    rl,
    dvr
)

logger = logging.getLogger(__name__)

try:
    from . import predictions
except Exception as e:
    logger.warning(f"Predictions routes unavailable: {e}")
    predictions = None

__all__ = [
    'health',
    'sensor_data',
    'predictions',
    'maintenance',
    'producer',
    'config',
    'auth',
    'rl',
    'dvr'
]
