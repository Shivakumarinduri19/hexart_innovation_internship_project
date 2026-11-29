"""AI query router - interprets natural language spatial queries"""
import logging
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional

from app.services.ai_service import parse_ai_query, generate_analysis_summary
from app.services.spatial_service import buffer_and_intersect, proximity_analysis
from app.services.osm_service import get_urban_features

logger = logging.getLogger(__name__)
router = APIRouter()


class AIQueryRequest(BaseModel):
    query: str = Field(..., min_length=3, description="Natural language spatial query")
    location: str = Field("Hyderabad, Telangana, India", description="Target city")


@router.post("/query")
async def ai_query(req: AIQueryRequest):
    """
    Interpret a natural language spatial query and execute the appropriate
    geospatial operation. Returns structured results plus an AI-generated summary.
    """
    try:
        # Step 1: Parse with Gemini (or fallback)
        parsed = parse_ai_query(req.query)
        intent = parsed.get("intent", "fetch_features")
        
        logger.info(f"Query parsed: intent={intent}, parsed={parsed}")

        # Step 2: Validate & execute
        if intent == "unsupported":
            return {
                "status": "unsupported",
                "parsed": parsed,
                "explanation": parsed.get("unsupported_reason", "Query not supported"),
                "suggestion": "Try queries like: 'Show hospitals in Hyderabad' or 'Find schools within 2km of JNTU'",
            }

        result = {}

        if intent == "fetch_features":
            category = parsed.get("source_category")
            if not category:
                return {
                    "status": "error",
                    "explanation": "Could not identify a feature category in your query.",
                    "suggestion": "Try: 'Show hospitals in Hyderabad' or 'Display parks'",
                }
            result = get_urban_features(category, req.location)
            result["intent"] = intent
            result["source_category"] = category

        elif intent == "spatial_proximity_analysis":
            source_cat = parsed.get("source_category")
            ref_place = parsed.get("reference_place")
            ref_layer = parsed.get("reference_layer")
            distance = parsed.get("distance", 1000)

            if not source_cat:
                return {
                    "status": "error",
                    "explanation": "Could not identify what feature type to search for.",
                }

            if ref_place:
                result = buffer_and_intersect(source_cat, ref_place, distance, req.location)
            elif ref_layer:
                result = proximity_analysis(source_cat, ref_layer, distance, req.location)
            else:
                return {
                    "status": "error",
                    "explanation": "Could not identify a reference location or layer.",
                }
            result["intent"] = intent
            result["source_category"] = source_cat

        elif intent == "buffer_analysis":
            source_cat = parsed.get("source_category")
            ref_place = parsed.get("reference_place")
            distance = parsed.get("distance", 1000)
            if source_cat and ref_place:
                result = buffer_and_intersect(source_cat, ref_place, distance, req.location)
            elif source_cat:
                result = get_urban_features(source_cat, req.location)
            result["intent"] = intent

        elif intent == "statistics":
            source_cat = parsed.get("source_category")
            if source_cat:
                result = get_urban_features(source_cat, req.location)
            result["intent"] = intent

        # Step 3: Generate AI summary
        result["parsed_query"] = parsed
        result["summary"] = generate_analysis_summary(result, req.query)
        result["status"] = "success"

        return result

    except Exception as e:
        logger.error(f"AI query error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")
