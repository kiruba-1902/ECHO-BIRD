"""Reusable Supabase SDK client, token verification, and connection diagnostics."""

from dataclasses import dataclass
from typing import Any

import httpx
from supabase import Client, create_client

from app.core.config import Settings
from app.services.exceptions import AuthenticationError, VectorStoreError


@dataclass
class AuthenticatedUser:
    """Verified Supabase Auth user extracted from a Bearer JWT."""

    id: str
    email: str | None = None
    full_name: str | None = None


@dataclass
class WorkspaceSession:
    """Short-lived Supabase user JWT issued for local single-user workspace mode."""

    access_token: str
    expires_in: int
    user_id: str
    email: str | None = None
    full_name: str | None = None


def create_supabase_client(settings: Settings) -> Client:
    """Create a reusable official Supabase client from backend settings."""
    url = settings.supabase_url.strip().rstrip("/")
    key = settings.supabase_secret_key.strip()
    if not url or not key:
        raise VectorStoreError(
            "Supabase is not configured. Set SUPABASE_URL and SUPABASE_SECRET_KEY in backend/.env."
        )
    return create_client(url, key)


def verify_supabase_user_token(settings: Settings, access_token: str) -> AuthenticatedUser:
    """Verify a frontend Supabase access JWT via Supabase Auth without exposing secrets."""
    token = (access_token or "").strip()
    if not token:
        raise AuthenticationError("Authentication token is required.")

    url = settings.supabase_url.strip().rstrip("/")
    key = settings.supabase_secret_key.strip()
    if not url or not key:
        raise VectorStoreError(
            "Supabase is not configured. Set SUPABASE_URL and SUPABASE_SECRET_KEY in backend/.env."
        )

    try:
        with httpx.Client(base_url=url, timeout=settings.supabase_timeout_seconds) as client:
            resp = client.get(
                "/auth/v1/user",
                headers={
                    "apikey": key,
                    "Authorization": f"Bearer {token}",
                },
            )
    except httpx.RequestError as exc:
        raise VectorStoreError(
            f"Unable to reach Supabase Auth service: {exc.__class__.__name__}."
        ) from exc

    if resp.status_code == 401 or resp.status_code == 403:
        raise AuthenticationError("Invalid or expired authentication session.")
    if resp.status_code >= 400:
        raise AuthenticationError("Unable to verify user session with Supabase Auth.")

    payload = resp.json() if resp.content else {}
    user_id = str(payload.get("id") or "").strip()
    if not user_id:
        raise AuthenticationError("Supabase Auth response did not include a user ID.")

    user_meta = payload.get("user_metadata") if isinstance(payload.get("user_metadata"), dict) else {}
    full_name = user_meta.get("full_name") or user_meta.get("name")
    return AuthenticatedUser(
        id=user_id,
        email=payload.get("email"),
        full_name=str(full_name) if full_name else None,
    )


def validate_connections(settings: Settings) -> dict[str, Any]:
    """Check Supabase Postgres, Storage bucket, and Ollama readiness without leaking secrets."""
    supabase_status: dict[str, Any] = {
        "configured": bool(settings.supabase_url.strip() and settings.supabase_secret_key.strip()),
        "database": "unconfigured",
        "storage": "unconfigured",
        "bucket": settings.supabase_storage_bucket,
    }
    if supabase_status["configured"]:
        url = settings.supabase_url.strip().rstrip("/")
        key = settings.supabase_secret_key.strip()
        headers = {"apikey": key, "Authorization": f"Bearer {key}"}
        try:
            with httpx.Client(base_url=url, timeout=min(10.0, settings.supabase_timeout_seconds)) as client:
                db_resp = client.get(
                    f"/rest/v1/{settings.supabase_documents_table}",
                    headers=headers,
                    params={"select": "id", "limit": "1"},
                )
                supabase_status["database"] = "ok" if db_resp.status_code < 400 else f"error ({db_resp.status_code})"

                bucket_resp = client.get(
                    f"/storage/v1/bucket/{settings.supabase_storage_bucket}",
                    headers=headers,
                )
                supabase_status["storage"] = "ok" if bucket_resp.status_code < 400 else f"error ({bucket_resp.status_code})"
        except httpx.RequestError as exc:
            supabase_status["database"] = f"unreachable ({exc.__class__.__name__})"
            supabase_status["storage"] = f"unreachable ({exc.__class__.__name__})"

    ollama_url = settings.ollama_base_url.strip().rstrip("/")
    local_ollama = any(h in ollama_url for h in ("127.0.0.1", "localhost", "::1"))
    ollama_status: dict[str, Any] = {
        "status": "unknown",
        "chatModel": settings.ollama_chat_model,
        "embedModel": settings.ollama_embed_model,
    }
    try:
        with httpx.Client(base_url=ollama_url, timeout=5.0, trust_env=not local_ollama) as client:
            resp = client.get("/api/tags")
            if resp.status_code == 200:
                models = [m.get("name", "") for m in (resp.json().get("models") or [])]
                ollama_status["status"] = "ok"
                ollama_status["availableModels"] = models
            else:
                ollama_status["status"] = f"error ({resp.status_code})"
    except httpx.RequestError as exc:
        ollama_status["status"] = f"unreachable ({exc.__class__.__name__})"

    adaption_configured = bool(settings.adaption_api_key.strip())
    adaption_status: dict[str, Any] = {
        "enabled": settings.ai_provider == "adaption",
        "configured": adaption_configured,
        "model": settings.adaption_model,
        "externalProcessingNotice": (
            "External AI active: retrieved document excerpts are processed by Adaption AI."
            if settings.ai_provider == "adaption"
            else None
        ),
    }

    return {
        "supabase": supabase_status,
        "ollama": ollama_status,
        "aiProvider": settings.ai_provider,
        "adaption": adaption_status,
        "requireAuth": settings.require_auth,
    }


def issue_local_workspace_session(settings: Settings) -> WorkspaceSession:
    """Sign in (or provision on first run) the configured local workspace user in Supabase Auth."""
    if settings.environment.strip().lower() != "development" or not settings.allow_local_workspace_session:
        raise AuthenticationError("Local workspace session issuance is disabled.")

    email = settings.workspace_user_email.strip()
    password = settings.workspace_user_password.strip()
    if not email or not password:
        raise VectorStoreError(
            "Local workspace credentials are not configured. Set WORKSPACE_USER_EMAIL and WORKSPACE_USER_PASSWORD in backend/.env."
        )

    sb = create_supabase_client(settings)
    try:
        res = sb.auth.sign_in_with_password({"email": email, "password": password})
    except Exception:
        # Provision the dedicated local workspace user in auth.users if it does not exist yet.
        try:
            sb.auth.admin.create_user(
                {
                    "email": email,
                    "password": password,
                    "email_confirm": True,
                    "user_metadata": {"full_name": "Eco Bird Workspace"},
                }
            )
            res = sb.auth.sign_in_with_password({"email": email, "password": password})
        except Exception as exc:
            raise AuthenticationError(
                "Unable to authenticate local workspace user with Supabase Auth."
            ) from exc

    session = getattr(res, "session", None)
    user = getattr(res, "user", None)
    if not session or not getattr(session, "access_token", None) or not user:
        raise AuthenticationError("Supabase Auth did not return a valid workspace session.")

    user_meta = getattr(user, "user_metadata", None) or {}
    full_name = user_meta.get("full_name") if isinstance(user_meta, dict) else None
    return WorkspaceSession(
        access_token=str(session.access_token),
        expires_in=int(getattr(session, "expires_in", 3600) or 3600),
        user_id=str(user.id),
        email=getattr(user, "email", None),
        full_name=str(full_name) if full_name else "Eco Bird Workspace",
    )
