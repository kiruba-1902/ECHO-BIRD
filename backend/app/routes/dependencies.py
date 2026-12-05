"""Shared FastAPI dependencies for v1 route modules."""

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import Settings, get_settings
from app.services.exceptions import AuthenticationError
from app.services.rag_service import RagService
from app.services.supabase_client import (
    AuthenticatedUser,
    verify_supabase_user_token,
)

_bearer_scheme = HTTPBearer(auto_error=False)


def get_rag_service(settings: Settings = Depends(get_settings)) -> RagService:
    """Provide a `RagService` configured from active application settings."""
    return RagService(settings=settings)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedUser | None:
    """Validate an incoming Supabase JWT when supplied or when `REQUIRE_AUTH=true`."""
    if credentials is None or not credentials.credentials:
        if settings.require_auth:
            raise AuthenticationError("Missing Authorization Bearer token.")
        return None
    return verify_supabase_user_token(settings, credentials.credentials)
