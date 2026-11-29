"""Urban data retrieval router"""
import logging
from typing import Optional
from fastapi import APIRouter, Query, HTTPException

from app.services.osm_service import get_urban_features, search_location, FEATURE_TAGS

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/search-location")
async def search_loc(q: str = Query(..., description="Location search query")):
    """Search for a location using Nominatim."""
    result = search_location(q)
    return result


@router.get("/urban-data")
async def get_urban_data(
    category: str = Query(..., description="Feature category"),
    location: str = Query("Hyderabad, Telangana, India", description="City/location"),
    limit: int = Query(200, ge=1, le=500, description="Max features"),
):
    """Retrieve urban features from OpenStreetMap."""
    if category not in FEATURE_TAGS:
        raise HTTPException(
            status_code=400,
            detail=f"Unknown category '{category}'. Available: {list(FEATURE_TAGS.keys())}",
        )
    result = get_urban_features(category, location, limit)
    return result


@router.get("/categories")
async def list_categories():
    """List all supported urban feature categories."""
    return {"categories": list(FEATURE_TAGS.keys())}
