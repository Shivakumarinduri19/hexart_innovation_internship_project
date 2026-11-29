"""Statistics router"""
import logging
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Dict, Any

from app.services.statistics_service import compute_statistics

logger = logging.getLogger(__name__)
router = APIRouter()


class StatisticsRequest(BaseModel):
    geojson: Dict[str, Any] = Field(..., description="GeoJSON FeatureCollection")


@router.post("/statistics")
async def get_statistics(req: StatisticsRequest):
    """Compute spatial statistics for a GeoJSON layer."""
    try:
        stats = compute_statistics(req.geojson)
        return {"statistics": stats}
    except Exception as e:
        logger.error(f"Statistics error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
