"""Schemas for document ingestion, listing, and deletion."""

from typing import Literal

from pydantic import BaseModel, Field

DocumentType = Literal["PDF", "DOCX", "TXT", "CSV"]
ProcessingStatus = Literal["Indexed", "Processing", "Queued", "Outdated"]
Department = Literal[
    "Engineering",
    "Product",
    "Infrastructure",
    "Security",
    "Data Science",
    "Operations",
]

VALID_DEPARTMENTS: tuple[str, ...] = (
    "Engineering",
    "Product",
    "Infrastructure",
    "Security",
    "Data Science",
    "Operations",
)


class DocumentItem(BaseModel):
    """Document payload aligned with frontend `KnowledgeDocument`."""

    id: str
    title: str
    fileName: str
    type: DocumentType
    category: str = "Uploaded Source"
    project: str
    department: Department
    author: str = "Workspace Member"
    uploadedAt: str
    relativeDate: str
    sizeBytes: int
    status: ProcessingStatus = "Indexed"
    chunksCount: int
    connectionsCount: int = 0
    tags: list[str] = Field(default_factory=list)
    summary: str
    extractedText: str
    accessCount: int = 0


class DocumentListResponse(BaseModel):
    """Response payload for listing indexed documents."""

    documents: list[DocumentItem]
    total: int


class DocumentDeleteResponse(BaseModel):
    """Response payload after deleting an indexed document."""

    deleted: bool
    documentId: str
    message: str
