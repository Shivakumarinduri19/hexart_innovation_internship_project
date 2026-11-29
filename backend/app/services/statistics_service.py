"""Statistics service"""
import logging
from typing import Dict, Any, List
import geopandas as gpd
import pandas as pd
import json

logger = logging.getLogger(__name__)
WGS84 = "EPSG:4326"
PROJECTED_CRS = "EPSG:32644"


def compute_statistics(geojson_data: Dict) -> Dict[str, Any]:
    """Compute spatial statistics from a GeoJSON FeatureCollection."""
    features = geojson_data.get("features", [])
    if not features:
        return {"count": 0, "message": "No features to analyze"}

    gdf = gpd.GeoDataFrame.from_features(features, crs=WGS84)
    gdf_proj = gdf.to_crs(PROJECTED_CRS)

    stats: Dict[str, Any] = {"count": len(gdf)}

    # Area stats (for polygons)
    polygons = gdf_proj[gdf_proj.geometry.geom_type.isin(["Polygon", "MultiPolygon"])]
    if len(polygons) > 0:
        areas = polygons.geometry.area
        stats["area"] = {
            "total_m2": round(float(areas.sum()), 2),
            "total_km2": round(float(areas.sum()) / 1e6, 4),
            "mean_m2": round(float(areas.mean()), 2),
            "min_m2": round(float(areas.min()), 2),
            "max_m2": round(float(areas.max()), 2),
        }

    # Length stats (for lines)
    lines = gdf_proj[gdf_proj.geometry.geom_type.isin(["LineString", "MultiLineString"])]
    if len(lines) > 0:
        lengths = lines.geometry.length
        stats["length"] = {
            "total_m": round(float(lengths.sum()), 2),
            "total_km": round(float(lengths.sum()) / 1000, 3),
            "mean_m": round(float(lengths.mean()), 2),
        }

    # Category distribution
    if "amenity" in gdf.columns:
        stats["category_distribution"] = gdf["amenity"].value_counts().to_dict()
    elif "leisure" in gdf.columns:
        stats["category_distribution"] = gdf["leisure"].value_counts().to_dict()

    return stats
