"""
UrbanCityHub-AI - FastAPI Backend Main Entry Point
"""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import health, urban_data, buffer, spatial_analysis, ai_query, statistics, export_data

logging.basicConfig(
    level=getattr(logging, settings.LOG_LEVEL),
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("UrbanCityHub-AI Backend starting up...")
    yield
    logger.info("UrbanCityHub-AI Backend shutting down...")


app = FastAPI(
    title="UrbanCityHub-AI API",
    description="Intelligent GeoAI and Smart City Mapping Platform API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(health.router, prefix="/api", tags=["Health"])
app.include_router(urban_data.router, prefix="/api", tags=["Urban Data"])
app.include_router(buffer.router, prefix="/api", tags=["Buffer Analysis"])
app.include_router(spatial_analysis.router, prefix="/api", tags=["Spatial Analysis"])
app.include_router(ai_query.router, prefix="/api/ai", tags=["AI Query"])
app.include_router(statistics.router, prefix="/api", tags=["Statistics"])
app.include_router(export_data.router, prefix="/api/export", tags=["Export"])


@app.get("/")
async def root():
    return {
        "app": "UrbanCityHub-AI",
        "tagline": "Explore Cities. Ask Questions. Discover Spatial Intelligence.",
        "version": "1.0.0",
        "docs": "/docs",
    }
