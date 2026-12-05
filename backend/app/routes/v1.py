"""Version 1 API router.

Register all `/api/v1` feature routers here as the application grows
(e.g., documents, meeting notes, and project decisions).
"""

from fastapi import APIRouter

from app.routes.health import router as health_router

api_v1_router = APIRouter()

# Expose health check inside /api/v1 alongside future v1 resource routes.
api_v1_router.include_router(health_router)
