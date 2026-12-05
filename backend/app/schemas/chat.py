"""Schemas for grounded question answering and citations."""

from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.documents import Department


class ChatHistoryMessage(BaseModel):
    """Prior conversation message used for follow-up context."""

    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=12000)


class ChatQueryRequest(BaseModel):
    """Request payload for asking a question against indexed documents."""

    query: str = Field(..., min_length=1, max_length=4000)
    history: list[ChatHistoryMessage] = Field(default_factory=list)
    topK: int = Field(default=5, ge=1, le=12)
    externalAiConsent: bool = False


class CitationSourceSchema(BaseModel):
    """Citation metadata aligned with frontend `CitationSource`."""

    id: str
    documentId: str
    title: str
    fileName: str
    dateLabel: str
    relevance: int
    excerpt: str
    project: str
    department: Department


class ChatQueryResponse(BaseModel):
    """Response payload aligned with frontend `ChatMessageItem`."""

    id: str
    role: Literal["assistant"] = "assistant"
    content: str
    timestamp: str = "Just now"
    sources: list[CitationSourceSchema] = Field(default_factory=list)
    followUps: list[str] = Field(default_factory=list)
    confidence: int | None = None
    isSimulated: bool = False
