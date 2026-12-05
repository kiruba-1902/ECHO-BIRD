"""Schemas for forgotten-knowledge discovery against historical chunks."""

from typing import Literal

from pydantic import BaseModel, Field

DiscoveryCategory = Literal[
    "Similar Historical Problems",
    "Forgotten Decisions",
    "Unused Knowledge",
    "Repeated Organizational Challenges",
    "Recommended Historical Solutions",
]

ImpactLevel = Literal["Critical", "High", "Medium"]


class ForgottenKnowledgeRequest(BaseModel):
    """Request payload containing the current problem description."""

    problem: str = Field(..., min_length=1, max_length=4000)
    topK: int = Field(default=5, ge=1, le=12)
    externalAiConsent: bool = False


class ForgottenDiscoverySchema(BaseModel):
    """Discovery entry aligned with frontend `ForgottenDiscovery`."""

    id: str
    category: DiscoveryCategory
    currentProblem: str
    aiDiscovery: str
    historicalIssue: str
    documentedSolution: str
    relatedProject: str
    sourceDocumentId: str
    sourceDocumentName: str
    sourceDate: str
    whyRelevant: str
    similarityScore: int
    estimatedTimeSaved: str
    owner: str
    impactLevel: ImpactLevel


class ForgottenKnowledgeResponse(BaseModel):
    """Response payload for forgotten-knowledge discovery."""

    discoveries: list[ForgottenDiscoverySchema] = Field(default_factory=list)
    totalMatches: int = 0
    message: str | None = None
