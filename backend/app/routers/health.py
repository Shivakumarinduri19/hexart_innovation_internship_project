"""Health check router"""
from fastapi import APIRouter
from datetime import datetime

router = APIRouter()


@router.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "app": "UrbanCityHub-AI",
        "timestamp": datetime.utcnow().isoformat(),
        "version": "1.0.0",
    }
