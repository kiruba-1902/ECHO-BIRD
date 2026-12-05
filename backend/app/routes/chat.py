"""Grounded question answering routes."""

from fastapi import APIRouter, Depends

from app.routes.dependencies import get_current_user, get_rag_service
from app.schemas.chat import ChatQueryRequest, ChatQueryResponse
from app.services.rag_service import RagService
from app.services.supabase_client import AuthenticatedUser

router = APIRouter(prefix="/chat", tags=["Knowledge Chat"])


@router.post(
    "/query",
    response_model=ChatQueryResponse,
    summary="Ask a question grounded in indexed documents",
)
def query_knowledge(
    payload: ChatQueryRequest,
    current_user: AuthenticatedUser | None = Depends(get_current_user),
    rag_service: RagService = Depends(get_rag_service),
) -> ChatQueryResponse:
    """Retrieve matching Supabase pgvector chunks and generate a cited answer via Ollama."""
    return rag_service.answer_question(
        query=payload.query,
        history=payload.history,
        top_k=payload.topK,
        user_id=current_user.id if current_user else None,
        external_ai_consent=payload.externalAiConsent,
    )
