"""Buffer analysis router"""
import logging
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, List

from app.services.spatial_service import create_point_buffer, buffer_and_intersect

logger = logging.getLogger(__name__)
router = APIRouter()


class BufferRequest(BaseModel):
    lat: float = Field(..., ge=-90, le=90, description="Latitude")
    lon: float = Field(..., ge=-180, le=180, description="Longitude")
    distance_m: float = Field(..., gt=0, le=50000, description="Buffer distance in meters")
    category: Optional[str] = Field(None, description="Feature category to intersect")
    location: str = Field("Hyderabad, Telangana, India", description="City/location")


class ProximityRequest(BaseModel):
    source_category: str = Field(..., description="Category to find")
    reference_place: str = Field(..., description="Reference place name")
    distance_m: float = Field(..., gt=0, le=50000, description="Buffer radius in meters")
    location: str = Field("Hyderabad, Telangana, India")


@router.post("/buffer")
async def create_buffer(req: BufferRequest):
    """Create a spatial buffer around a point, optionally intersect with features."""
    try:
        if req.category:
            result = buffer_and_intersect(
                req.category, f"{req.lat},{req.lon}", req.distance_m, req.location
            )
        else:
            result = create_point_buffer(req.lat, req.lon, req.distance_m)
        return result
    except Exception as e:
        logger.error(f"Buffer error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/proximity")
async def proximity_search(req: ProximityRequest):
    """Find features within distance of a named reference place."""
    try:
        result = buffer_and_intersect(
            req.source_category, req.reference_place, req.distance_m, req.location
        )
        return result
    except Exception as e:
        logger.error(f"Proximity error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
