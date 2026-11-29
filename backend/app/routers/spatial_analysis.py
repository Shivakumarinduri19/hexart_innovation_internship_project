"""Spatial analysis router"""
import logging
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional

from app.services.spatial_service import proximity_analysis

logger = logging.getLogger(__name__)
router = APIRouter()


class SpatialAnalysisRequest(BaseModel):
    source_category: str = Field(..., description="Source layer category")
    target_category: str = Field(..., description="Target/reference layer category")
    distance_m: float = Field(..., gt=0, le=50000)
    location: str = Field("Hyderabad, Telangana, India")
    operation: str = Field("buffer_intersection", description="Spatial operation type")


@router.post("/spatial-analysis")
async def run_spatial_analysis(req: SpatialAnalysisRequest):
    """Run spatial analysis between two feature layers."""
    try:
        result = proximity_analysis(
            req.source_category,
            req.target_category,
            req.distance_m,
            req.location,
        )
        result["operation"] = req.operation
        return result
    except Exception as e:
        logger.error(f"Spatial analysis error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
