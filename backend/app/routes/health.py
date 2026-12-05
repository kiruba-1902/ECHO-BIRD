"""Health-check endpoint for uptime monitoring and local verification."""

from typing import Any

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.schemas.health import HealthResponse
from app.services.supabase_client import validate_connections

router = APIRouter(tags=["Health"])


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Service health check",
)
def health_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    """Return basic service status and configuration metadata."""
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.app_version,
        environment=settings.environment,
    )


@router.get(
    "/health/connections",
    summary="Validate live Supabase and Ollama connectivity",
)
def connection_health_check(settings: Settings = Depends(get_settings)) -> dict[str, Any]:
    """Check Supabase Postgres, Storage bucket, and Ollama availability without exposing secrets."""
    return validate_connections(settings)
