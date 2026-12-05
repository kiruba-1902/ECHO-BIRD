"""Schemas for service health-check responses."""

from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Standard payload returned by the health-check endpoint."""

    status: str
    service: str
    version: str
    environment: str
