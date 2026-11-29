"""
Gemini AI Service - Interprets natural language spatial queries
"""
import logging
import json
from typing import Optional, Dict, Any
import google.generativeai as genai

from app.config import settings

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are UrbanCityHub-AI, an expert GeoAI assistant for urban spatial analysis.

Your task is to interpret natural language spatial queries about cities (default: Hyderabad, India)
and return a structured JSON response.

ALWAYS respond with valid JSON in this exact format:
{
  "intent": "<one of: fetch_features, spatial_proximity_analysis, buffer_analysis, statistics, unsupported>",
  "source_category": "<category or null>",
  "reference_layer": "<category or null>",
  "reference_place": "<specific place name or null>",
  "operation": "<one of: fetch, buffer_intersection, proximity, statistics, export or null>",
  "distance": <number in meters or null>,
  "unit": "<meters or null>",
  "location": "<city name, default: Hyderabad>",
  "explanation": "<brief human-readable explanation of what will be done>",
  "unsupported_reason": "<reason if intent is unsupported, else null>"
}

Available categories: hospitals, schools, universities, parks, lakes, metro_stations, roads,
buildings, pharmacies, police, fire_stations, bus_stops, restaurants, atms, supermarkets,
commercial, residential

Rules:
- Convert all distances to meters (1 km = 1000 m)
- For "find X near Y" where Y is a named place: use intent=spatial_proximity_analysis, reference_place=Y
- For "find X within distance of all Y": use intent=spatial_proximity_analysis, reference_layer=Y
- For "show X in Hyderabad": use intent=fetch_features
- Never invent unsupported operations - return intent=unsupported with explanation
- If the query is about export, use intent=statistics, operation=export
"""


def parse_ai_query(user_query: str) -> Dict[str, Any]:
    """Use Gemini to parse a natural language spatial query into structured JSON."""
    if not settings.GEMINI_API_KEY or settings.GEMINI_API_KEY == "your_gemini_api_key_here":
        # Fallback: simple keyword-based parsing
        return _keyword_parse(user_query)

    try:
        genai.configure(api_key=settings.GEMINI_API_KEY)
        model = genai.GenerativeModel(
            model_name="gemini-1.5-flash",
            generation_config={"response_mime_type": "application/json"},
        )
        prompt = f"{SYSTEM_PROMPT}\n\nUser query: {user_query}"
        response = model.generate_content(prompt)
        parsed = json.loads(response.text)
        parsed["raw_query"] = user_query
        return parsed

    except Exception as e:
        logger.error(f"Gemini API error: {e}")
        return _keyword_parse(user_query)


def generate_analysis_summary(query_result: Dict, original_query: str) -> str:
    """Generate a human-readable summary of analysis results."""
    if not settings.GEMINI_API_KEY or settings.GEMINI_API_KEY == "your_gemini_api_key_here":
        return _build_fallback_summary(query_result)

    try:
        genai.configure(api_key=settings.GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")
        
        stats = query_result.get("statistics", {})
        count = query_result.get("count", 0)
        
        prompt = f"""You are a GIS analyst. Summarize this spatial analysis result concisely (2-4 sentences):

Original query: {original_query}
Results count: {count}
Statistics: {json.dumps(stats)}
Operation: {query_result.get("operation", "spatial analysis")}

Write a clear, professional summary explaining: what was found, the spatial operation performed,
key statistics, and what this means for urban planning."""
        
        response = model.generate_content(prompt)
        return response.text

    except Exception as e:
        logger.error(f"Summary generation error: {e}")
        return _build_fallback_summary(query_result)


def _build_fallback_summary(result: Dict) -> str:
    count = result.get("count", 0)
    source = result.get("source_category", "features")
    dist_m = result.get("distance_m")
    ref = result.get("reference_point", {}).get("name", "")
    
    if dist_m and ref:
        dist_str = f"{dist_m/1000:.1f} km" if dist_m >= 1000 else f"{dist_m:.0f} m"
        return f"Found **{count}** {source} within {dist_str} of {ref}. Analysis performed using EPSG:32644 projected CRS for accurate metric distance calculations."
    elif count > 0:
        return f"Retrieved **{count}** {source} from OpenStreetMap data."
    else:
        return "No features found matching your query. Try a broader search area or different category."


def _keyword_parse(query: str) -> Dict[str, Any]:
    """Simple keyword-based fallback parser when Gemini is unavailable."""
    q = query.lower()
    
    # Detect category
    category = None
    for cat in ["hospitals", "schools", "universities", "parks", "lakes",
                "metro_stations", "roads", "buildings", "pharmacies", "restaurants"]:
        singular = cat.rstrip("s")
        if cat in q or singular in q or cat.replace("_", " ") in q:
            category = cat
            break
    
    # Detect distance (handle km and m)
    import re
    distance = None
    km_match = re.search(r"(\d+(?:\.\d+)?)\s*km", q)
    m_match = re.search(r"(\d+(?:\.\d+)?)\s*m(?:etre|eter)?", q)
    if km_match:
        distance = float(km_match.group(1)) * 1000
    elif m_match:
        distance = float(m_match.group(1))

    # Detect reference place (after "of" or "near")
    ref_match = re.search(r"(?:near|of|from|around)\s+([A-Za-z\s]+?)(?:\s+in|\s+hyderabad|$)", query, re.IGNORECASE)
    reference_place = ref_match.group(1).strip() if ref_match else None

    # Detect intent
    if "within" in q or "near" in q or "around" in q or distance:
        intent = "spatial_proximity_analysis"
        operation = "buffer_intersection"
    elif "show" in q or "display" in q or "get" in q or "find" in q:
        intent = "fetch_features"
        operation = "fetch"
    else:
        intent = "fetch_features"
        operation = "fetch"

    explanation = f"Will {'perform proximity analysis' if intent == 'spatial_proximity_analysis' else 'retrieve'} {category or 'features'}"
    if distance:
        explanation += f" within {distance/1000:.1f} km"
    if reference_place:
        explanation += f" of {reference_place}"

    return {
        "intent": intent,
        "source_category": category,
        "reference_layer": None,
        "reference_place": reference_place,
        "operation": operation,
        "distance": distance,
        "unit": "meters" if distance else None,
        "location": "Hyderabad",
        "explanation": explanation,
        "unsupported_reason": None,
        "raw_query": query,
    }
