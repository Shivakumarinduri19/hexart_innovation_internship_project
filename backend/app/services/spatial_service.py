"""
Spatial Analysis Service - GeoPandas buffer and intersection operations
"""
import logging
from typing import Optional, Dict, Any, List, Tuple
import geopandas as gpd
import pandas as pd
from shapely.geometry import Point, Polygon, LineString, mapping
from shapely.ops import unary_union
import json

from app.services.osm_service import get_urban_features, geocode_location

logger = logging.getLogger(__name__)

# Appropriate projected CRS for Hyderabad (UTM Zone 44N)
PROJECTED_CRS = "EPSG:32644"
WGS84 = "EPSG:4326"


def _gdf_to_geojson(gdf: gpd.GeoDataFrame) -> Dict:
    """Safe GeoDataFrame to GeoJSON conversion."""
    if gdf is None or len(gdf) == 0:
        return {"type": "FeatureCollection", "features": []}
    gdf = gdf.copy()
    for col in gdf.columns:
        if col == "geometry":
            continue
        try:
            gdf[col] = gdf[col].astype(str)
        except Exception:
            gdf = gdf.drop(columns=[col])
    return json.loads(gdf.to_json())


def create_point_buffer(lat: float, lon: float, distance_m: float) -> Dict[str, Any]:
    """Create a buffer around a point."""
    point = Point(lon, lat)
    gdf = gpd.GeoDataFrame(geometry=[point], crs=WGS84)
    gdf_proj = gdf.to_crs(PROJECTED_CRS)
    buffer_proj = gdf_proj.buffer(distance_m)
    buffer_gdf = gpd.GeoDataFrame(geometry=buffer_proj, crs=PROJECTED_CRS).to_crs(WGS84)
    
    return {
        "buffer": _gdf_to_geojson(buffer_gdf),
        "center": {"lat": lat, "lon": lon},
        "distance_m": distance_m,
    }


def buffer_and_intersect(
    source_category: str,
    reference_place: str,
    distance_m: float,
    location: str = "Hyderabad, Telangana, India",
) -> Dict[str, Any]:
    """
    Main spatial analysis: buffer around reference place, intersect with source features.
    E.g., find hospitals within 2km of JNTU.
    """
    # Step 1: Geocode the reference place
    coords = geocode_location(reference_place)
    if not coords:
        return {
            "error": f"Could not geocode '{reference_place}'. Try a more specific name.",
            "features": [],
            "count": 0,
        }

    lat, lon = coords["lat"], coords["lon"]
    logger.info(f"Reference point: {lat}, {lon} for '{reference_place}'")

    # Step 2: Create buffer in projected CRS
    ref_point = Point(lon, lat)
    ref_gdf = gpd.GeoDataFrame(geometry=[ref_point], crs=WGS84)
    ref_proj = ref_gdf.to_crs(PROJECTED_CRS)
    buffer_shape = ref_proj.buffer(distance_m).iloc[0]
    buffer_gdf = gpd.GeoDataFrame(
        geometry=[buffer_shape], crs=PROJECTED_CRS
    ).to_crs(WGS84)

    # Step 3: Fetch source features
    source_data = get_urban_features(source_category, location)
    if source_data.get("count", 0) == 0:
        return {
            "reference_point": {"lat": lat, "lon": lon, "name": reference_place},
            "buffer": _gdf_to_geojson(buffer_gdf),
            "results": {"type": "FeatureCollection", "features": []},
            "count": 0,
            "distance_m": distance_m,
            "message": f"No {source_category} found in {location}",
        }

    # Step 4: Load features into GeoDataFrame
    features = source_data.get("features", [])
    if not features:
        return {
            "reference_point": {"lat": lat, "lon": lon, "name": reference_place},
            "buffer": _gdf_to_geojson(buffer_gdf),
            "results": {"type": "FeatureCollection", "features": []},
            "count": 0,
            "distance_m": distance_m,
        }

    source_gdf = gpd.GeoDataFrame.from_features(features, crs=WGS84)

    # Step 5: Project to metric CRS and intersect
    source_proj = source_gdf.to_crs(PROJECTED_CRS)
    buffer_proj = gpd.GeoDataFrame(
        geometry=[buffer_shape], crs=PROJECTED_CRS
    )
    
    intersected = source_proj[source_proj.geometry.intersects(buffer_shape)]

    if len(intersected) == 0:
        return {
            "reference_point": {"lat": lat, "lon": lon, "name": reference_place},
            "buffer": _gdf_to_geojson(buffer_gdf),
            "results": {"type": "FeatureCollection", "features": []},
            "count": 0,
            "distance_m": distance_m,
            "message": f"No {source_category} found within {distance_m/1000:.1f} km of {reference_place}",
        }

    # Step 6: Convert back to WGS84
    result_gdf = intersected.to_crs(WGS84)

    # Compute distances
    distances = []
    for geom in result_gdf.geometry:
        centroid = geom.centroid if geom.geom_type != "Point" else geom
        dist = ref_proj.geometry.iloc[0].distance(
            gpd.GeoSeries([centroid], crs=WGS84).to_crs(PROJECTED_CRS).iloc[0]
        )
        distances.append(round(dist, 1))
    result_gdf = result_gdf.copy()
    result_gdf["distance_m"] = distances
    result_gdf["distance_km"] = [round(d / 1000, 3) for d in distances]

    return {
        "reference_point": {"lat": lat, "lon": lon, "name": reference_place},
        "buffer": _gdf_to_geojson(buffer_gdf),
        "results": _gdf_to_geojson(result_gdf),
        "count": len(result_gdf),
        "distance_m": distance_m,
        "source_category": source_category,
        "statistics": {
            "count": len(result_gdf),
            "min_distance_m": min(distances) if distances else 0,
            "max_distance_m": max(distances) if distances else 0,
            "mean_distance_m": round(sum(distances) / len(distances), 1) if distances else 0,
        },
    }


def multi_buffer_analysis(
    lat: float, lon: float, distances: List[float], category: str, location: str
) -> Dict[str, Any]:
    """Create multiple concentric buffers and count features in each ring."""
    results = []
    for dist in sorted(distances):
        res = buffer_and_intersect(category, f"{lat},{lon}", dist, location)
        results.append({"distance_m": dist, "count": res.get("count", 0)})
    return {"rings": results, "category": category, "center": {"lat": lat, "lon": lon}}


def proximity_analysis(
    source_category: str,
    target_category: str,
    distance_m: float,
    location: str = "Hyderabad, Telangana, India",
) -> Dict[str, Any]:
    """Find source features within distance of ANY target feature."""
    source_data = get_urban_features(source_category, location)
    target_data = get_urban_features(target_category, location)

    if not source_data.get("features") or not target_data.get("features"):
        return {
            "results": {"type": "FeatureCollection", "features": []},
            "count": 0,
            "error": "Could not retrieve one or both feature layers",
        }

    source_gdf = gpd.GeoDataFrame.from_features(
        source_data["features"], crs=WGS84
    ).to_crs(PROJECTED_CRS)
    target_gdf = gpd.GeoDataFrame.from_features(
        target_data["features"], crs=WGS84
    ).to_crs(PROJECTED_CRS)

    # Buffer ALL target features and union
    target_union = unary_union(target_gdf.buffer(distance_m))

    # Intersect source with the union buffer
    matched = source_gdf[source_gdf.geometry.intersects(target_union)]
    result_gdf = matched.to_crs(WGS84)

    # Create buffer visualization
    buffer_gdf = gpd.GeoDataFrame(
        geometry=[target_union], crs=PROJECTED_CRS
    ).to_crs(WGS84)

    return {
        "results": _gdf_to_geojson(result_gdf),
        "buffer": _gdf_to_geojson(buffer_gdf),
        "count": len(result_gdf),
        "source_category": source_category,
        "target_category": target_category,
        "distance_m": distance_m,
        "statistics": {
            "source_total": source_data.get("count", 0),
            "target_total": target_data.get("count", 0),
            "matched": len(result_gdf),
        },
    }
