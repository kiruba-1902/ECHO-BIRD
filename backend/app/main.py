"""FastAPI application entry point for ECHO-BIRD."""

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import Settings, get_settings
from app.routes.health import router as health_router
from app.routes.v1 import api_v1_router
from app.services.exceptions import (
    AIProviderError,
    AuthenticationError,
    DocumentNotFoundError,
    DocumentValidationError,
    OllamaUnavailableError,
    VectorStoreError,
)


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

    @application.exception_handler(AuthenticationError)
    async def handle_authentication_error(
        _request: Request, exc: AuthenticationError
    ) -> JSONResponse:
        return JSONResponse(
            status_code=status.HTTP_401_UNAUTHORIZED,
            content={"detail": str(exc)},
        )

    @application.exception_handler(DocumentValidationError)
    async def handle_validation_error(
        _request: Request, exc: DocumentValidationError
    ) -> JSONResponse:
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={"detail": str(exc)},
        )

    @application.exception_handler(DocumentNotFoundError)
    async def handle_not_found_error(
        _request: Request, exc: DocumentNotFoundError
    ) -> JSONResponse:
        return JSONResponse(
            status_code=status.HTTP_404_NOT_FOUND,
            content={"detail": str(exc)},
        )

    @application.exception_handler(OllamaUnavailableError)
    async def handle_ollama_error(
        _request: Request, exc: OllamaUnavailableError
    ) -> JSONResponse:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={"detail": str(exc)},
        )

    @application.exception_handler(AIProviderError)
    async def handle_ai_provider_error(
        _request: Request, exc: AIProviderError
    ) -> JSONResponse:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={"detail": str(exc)},
        )

    @application.exception_handler(VectorStoreError)
    async def handle_vector_store_error(
        _request: Request, exc: VectorStoreError
    ) -> JSONResponse:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={"detail": str(exc)},
        )

    return application


app = create_app()
