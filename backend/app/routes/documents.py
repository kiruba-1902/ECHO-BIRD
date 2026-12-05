"""Document ingestion, listing, and deletion routes."""

from fastapi import APIRouter, Depends, File, Form, UploadFile, status

from app.routes.dependencies import get_current_user, get_rag_service
from app.schemas.documents import (
    DocumentDeleteResponse,
    DocumentItem,
    DocumentListResponse,
)
from app.services.rag_service import RagService
from app.services.supabase_client import AuthenticatedUser

router = APIRouter(prefix="/documents", tags=["Documents"])


@router.post(
    "/upload",
    response_model=DocumentItem,
    status_code=status.HTTP_201_CREATED,
    summary="Upload and index a document",
)
async def upload_document(
    file: UploadFile = File(...),
    project: str = Form("General"),
    department: str = Form("Engineering"),
    title: str | None = Form(None),
    author: str | None = Form(None),
    current_user: AuthenticatedUser | None = Depends(get_current_user),
    rag_service: RagService = Depends(get_rag_service),
) -> DocumentItem:
    """Validate, extract, chunk, embed via Ollama, and store in Supabase."""
    content = await file.read()
    resolved_author = author or (current_user.full_name if current_user else None) or (
        current_user.email if current_user else None
    )
    return rag_service.ingest_document(
        filename=file.filename or "",
        content=content,
        project=project,
        department=department,
        title=title,
        author=resolved_author,
        user_id=current_user.id if current_user else None,
    )


@router.get(
    "",
    response_model=DocumentListResponse,
    summary="List indexed documents",
)
def list_documents(
    current_user: AuthenticatedUser | None = Depends(get_current_user),
    rag_service: RagService = Depends(get_rag_service),
) -> DocumentListResponse:
    """Return all documents currently stored in Supabase Postgres."""
    docs = rag_service.list_documents(
        user_id=current_user.id if current_user else None
    )
    return DocumentListResponse(documents=docs, total=len(docs))


@router.delete(
    "/{document_id}",
    response_model=DocumentDeleteResponse,
    summary="Delete an indexed document and its chunks",
)
def delete_document(
    document_id: str,
    current_user: AuthenticatedUser | None = Depends(get_current_user),
    rag_service: RagService = Depends(get_rag_service),
) -> DocumentDeleteResponse:
    """Remove a document and all of its chunks from Supabase Postgres and Storage."""
    rag_service.delete_document(
        document_id,
        user_id=current_user.id if current_user else None,
    )
    return DocumentDeleteResponse(
        deleted=True,
        documentId=document_id,
        message=f"Document '{document_id}' and its indexed chunks were deleted.",
    )
