"""
OSM Data Service - Retrieves urban features from OpenStreetMap via OSMnx and Overpass API
"""
import logging
import hashlib
import json
from typing import Optional, Dict, Any
from datetime import datetime, timedelta
import osmnx as ox
import geopandas as gpd
import requests

logger = logging.getLogger(__name__)

# In-memory cache
_cache: Dict[str, Dict] = {}
CACHE_TTL = 3600  # 1 hour

# OSM tags for each urban feature category
FEATURE_TAGS = {
    "hospitals": {"amenity": ["hospital", "clinic", "health_centre"]},
    "schools": {"amenity": ["school", "kindergarten"]},
    "universities": {"amenity": "university"},
    "parks": {"leisure": ["park", "garden", "nature_reserve"]},
    "lakes": {"natural": ["water", "lake"], "water": "lake"},
    "metro_stations": {"railway": ["station", "subway_entrance"], "station": "subway"},
    "roads": {"highway": ["motorway", "trunk", "primary", "secondary"]},
    "buildings": {"building": True},
    "pharmacies": {"amenity": "pharmacy"},
    "police": {"amenity": "police"},
    "fire_stations": {"amenity": "fire_station"},
    "bus_stops": {"highway": "bus_stop"},
    "restaurants": {"amenity": "restaurant"},
    "atms": {"amenity": "atm"},
    "supermarkets": {"shop": "supermarket"},
    "commercial": {"landuse": "commercial"},
    "residential": {"landuse": "residential"},
}

# Default location bounding box for Hyderabad
HYDERABAD_BBOX = {
    "north": 17.5600,
    "south": 17.2800,
    "east": 78.6300,
    "west": 78.3200,
}
HYDERABAD_PLACE = "Hyderabad, Telangana, India"


def _cache_key(query_type: str, location: str, category: str) -> str:
    raw = f"{query_type}:{location}:{category}"
    return hashlib.md5(raw.encode()).hexdigest()


def _get_cached(key: str) -> Optional[Dict]:
    if key in _cache:
        entry = _cache[key]
        if datetime.now() < entry["expires"]:
            return entry["data"]
        del _cache[key]
    return None


def _set_cache(key: str, data: Dict, ttl: int = CACHE_TTL):
    _cache[key] = {"data": data, "expires": datetime.now() + timedelta(seconds=ttl)}


def _gdf_to_geojson(gdf: gpd.GeoDataFrame) -> Dict:
    """Convert GeoDataFrame to GeoJSON dict safely."""
    if gdf is None or len(gdf) == 0:
        return {"type": "FeatureCollection", "features": []}
    
    # Keep only serializable columns
    gdf = gdf.copy()
    for col in gdf.columns:
        if col == "geometry":
            continue
        try:
            gdf[col] = gdf[col].astype(str)
        except Exception:
            gdf = gdf.drop(columns=[col])
    
    return json.loads(gdf.to_json())


def get_urban_features(
    category: str,
    location: str = "Hyderabad, Telangana, India",
    limit: int = 200,
) -> Dict[str, Any]:
    """Fetch OSM features for a category and location."""
    cache_key = _cache_key("urban_features", location, category)
    cached = _get_cached(cache_key)
    if cached:
        logger.info(f"Cache hit for {category} in {location}")
        return cached

    tags = FEATURE_TAGS.get(category)
    if not tags:
        return {
            "type": "FeatureCollection",
            "features": [],
            "error": f"Unknown category: {category}",
            "count": 0,
        }

    try:
        logger.info(f"Fetching {category} from OSM for {location}")
        gdf = ox.features_from_place(location, tags=tags)
        
        if gdf is None or len(gdf) == 0:
            result = {"type": "FeatureCollection", "features": [], "count": 0}
            _set_cache(cache_key, result)
            return result

        # Limit results and reset CRS to WGS84
        gdf = gdf.head(limit).to_crs("EPSG:4326")
        
        geojson = _gdf_to_geojson(gdf)
        result = {**geojson, "count": len(gdf), "category": category, "location": location}
        _set_cache(cache_key, result)
        return result

    except Exception as e:
        logger.error(f"Error fetching {category}: {e}")
        return {
            "type": "FeatureCollection",
            "features": [],
            "count": 0,
            "error": str(e),
        }


def geocode_location(place_name: str) -> Optional[Dict[str, float]]:
    """Geocode a place name to lat/lon using OSMnx."""
    try:
        location = ox.geocoder.geocode(place_name + ", Hyderabad, Telangana, India")
        return {"lat": location[0], "lon": location[1]}
    except Exception:
        try:
            location = ox.geocoder.geocode(place_name)
            return {"lat": location[0], "lon": location[1]}
        except Exception as e:
            logger.error(f"Geocoding failed for {place_name}: {e}")
            return None


def search_location(query: str) -> Dict:
    """Search for a location using Nominatim."""
    try:
        url = "https://nominatim.openstreetmap.org/search"
        params = {
            "q": query,
            "format": "json",
            "limit": 5,
            "countrycodes": "IN",
            "addressdetails": 1,
        }
        headers = {"User-Agent": "UrbanCityHub-AI/1.0"}
        resp = requests.get(url, params=params, headers=headers, timeout=10)
        resp.raise_for_status()
        results = resp.json()
        return {
            "results": [
                {
                    "name": r.get("display_name", ""),
                    "lat": float(r["lat"]),
                    "lon": float(r["lon"]),
                    "type": r.get("type", ""),
                    "importance": r.get("importance", 0),
                }
                for r in results
            ]
        }
    except Exception as e:
        logger.error(f"Location search failed: {e}")
        return {"results": [], "error": str(e)}
