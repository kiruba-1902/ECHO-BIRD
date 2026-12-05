"""FastAPI application entry point for ECHO-BIRD."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import Settings, get_settings
from app.routes.health import router as health_router
from app.routes.v1 import api_v1_router


def create_app(settings: Settings | None = None) -> FastAPI:
    """Create and configure the FastAPI application instance."""
    app_settings = settings or get_settings()

    application = FastAPI(
        title=app_settings.app_name,
        version=app_settings.app_version,
        debug=app_settings.debug,
        description=(
            "ECHO-BIRD organizational memory API for storing and retrieving "
            "knowledge from documents, meeting notes, and project decisions."
        ),
    )

    # Allow passing custom Settings instances into create_app() (e.g., in tests).
    if settings is not None:
        application.dependency_overrides[get_settings] = lambda: settings

    # Enable CORS so local frontend apps (e.g., Vite/React/Next.js) can call the API.
    application.add_middleware(
        CORSMiddleware,
        allow_origins=app_settings.allowed_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Root health check required by GET /health
    application.include_router(health_router)

    # Versioned API routes under /api/v1 (configurable via API_V1_PREFIX)
    application.include_router(api_v1_router, prefix=app_settings.api_v1_prefix)

    return application


app = create_app()
