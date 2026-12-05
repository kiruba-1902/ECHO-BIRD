"""Forgotten-knowledge discovery routes."""

from fastapi import APIRouter, Depends

from app.routes.dependencies import get_current_user, get_rag_service
from app.schemas.forgotten_knowledge import (
    ForgottenKnowledgeRequest,
    ForgottenKnowledgeResponse,
)
from app.services.rag_service import RagService
from app.services.supabase_client import AuthenticatedUser

router = APIRouter(prefix="/forgotten-knowledge", tags=["Forgotten Knowledge"])


@router.post(
    "/discover",
    response_model=ForgottenKnowledgeResponse,
    summary="Discover historical issues and solutions matching a current problem",
)
def discover_forgotten_knowledge(
    payload: ForgottenKnowledgeRequest,
    current_user: AuthenticatedUser | None = Depends(get_current_user),
    rag_service: RagService = Depends(get_rag_service),
) -> ForgottenKnowledgeResponse:
    """Retrieve similar historical chunks from Supabase pgvector for the described problem."""
    return rag_service.discover_forgotten_knowledge(
        problem=payload.problem,
        top_k=payload.topK,
        user_id=current_user.id if current_user else None,
        external_ai_consent=payload.externalAiConsent,
    )
