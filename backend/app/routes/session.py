"""Local single-user workspace session route for direct Dashboard access."""

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel

from app.core.config import Settings, get_settings
from app.services.supabase_client import issue_local_workspace_session

router = APIRouter(prefix="/session", tags=["Session"])


class WorkspaceUserSchema(BaseModel):
    id: str
    email: str | None = None
    fullName: str | None = None


class WorkspaceSessionResponse(BaseModel):
    accessToken: str
    expiresIn: int
    user: WorkspaceUserSchema


@router.post(
    "",
    response_model=WorkspaceSessionResponse,
    summary="Issue a verified Supabase session for the configured local workspace user",
)
def create_workspace_session(
    request: Request,
    settings: Settings = Depends(get_settings),
) -> WorkspaceSessionResponse:
    """Exchange server-side workspace credentials for a short-lived Supabase user JWT."""
    if (
        settings.environment.strip().lower() != "development"
        or not settings.allow_local_workspace_session
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Local workspace session issuance is disabled.",
        )

    origin = request.headers.get("origin")
    if origin and origin not in settings.allowed_origins:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Origin is not allowed for local workspace session issuance.",
        )

    ws = issue_local_workspace_session(settings)
    return WorkspaceSessionResponse(
        accessToken=ws.access_token,
        expiresIn=ws.expires_in,
        user=WorkspaceUserSchema(
            id=ws.user_id,
            email=ws.email,
            fullName=ws.full_name,
        ),
    )
