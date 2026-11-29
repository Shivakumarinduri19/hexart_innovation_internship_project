"""Export router - GeoJSON and CSV downloads"""
import logging
import json
import io
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field
from typing import Dict, Any, List, Optional
import csv

logger = logging.getLogger(__name__)
router = APIRouter()


class ExportRequest(BaseModel):
    geojson: Dict[str, Any] = Field(..., description="GeoJSON FeatureCollection to export")
    filename: str = Field("urbancityhub_export", description="Base filename without extension")


@router.post("/geojson")
async def export_geojson(req: ExportRequest):
    """Export data as GeoJSON file."""
    try:
        content = json.dumps(req.geojson, indent=2, ensure_ascii=False)
        return Response(
            content=content,
            media_type="application/geo+json",
            headers={
                "Content-Disposition": f'attachment; filename="{req.filename}.geojson"'
            },
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/csv")
async def export_csv(req: ExportRequest):
    """Export feature attributes as CSV."""
    try:
        features = req.geojson.get("features", [])
        if not features:
            raise HTTPException(status_code=400, detail="No features to export")

        # Collect all property keys
        all_keys: set = set()
        for f in features:
            all_keys.update(f.get("properties", {}).keys())
        all_keys.discard(None)
        fieldnames = ["geometry_type", "longitude", "latitude"] + sorted(all_keys)

        output = io.StringIO()
        writer = csv.DictWriter(output, fieldnames=fieldnames, extrasaction="ignore")
        writer.writeheader()

        for feature in features:
            geom = feature.get("geometry", {})
            props = feature.get("properties", {}) or {}
            
            # Try to get centroid coordinates
            coords = geom.get("coordinates", [])
            lon, lat = None, None
            if geom.get("type") == "Point" and coords:
                lon, lat = coords[0], coords[1]
            elif geom.get("type") in ["Polygon", "MultiPolygon"] and coords:
                # Simple centroid approximation
                try:
                    flat = coords[0][0] if geom["type"] == "Polygon" else coords[0][0][0]
                    lon = sum(c[0] for c in flat) / len(flat)
                    lat = sum(c[1] for c in flat) / len(flat)
                except Exception:
                    pass

            row = {
                "geometry_type": geom.get("type", ""),
                "longitude": round(lon, 6) if lon else "",
                "latitude": round(lat, 6) if lat else "",
                **{k: (str(v) if v is not None else "") for k, v in props.items()},
            }
            writer.writerow(row)

        return Response(
            content=output.getvalue(),
            media_type="text/csv",
            headers={
                "Content-Disposition": f'attachment; filename="{req.filename}.csv"'
            },
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
