"""Application configuration loaded from environment variables and `.env` files."""

import json
from functools import lru_cache
from typing import Any, Literal

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Typed application settings for ECHO-BIRD.

    Values are read from process environment variables first, falling back to a
    local `.env` file (ignored by git) and then the defaults below.
    """

    app_name: str = "ECHO-BIRD API"
    app_version: str = "0.1.0"
    environment: str = "development"
    debug: bool = True

    # Prefix for versioned API routes (e.g., /api/v1/...)
    api_v1_prefix: str = "/api/v1"

    # Allowed frontend origins for local development CORS.
    # Accepts either a comma-separated string or a JSON array in env vars.
    cors_origins: str | list[str] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
    ]

    # Ollama LLM and embedding service configuration
    ollama_base_url: str = "http://127.0.0.1:11434"
    ollama_chat_model: str = "llama3.2"
    ollama_embed_model: str = "nomic-embed-text"
    ollama_timeout_seconds: float = 120.0
    expected_embedding_dim: int = 768

    # Optional external AI chat provider configuration (Ollama remains the default)
    # Embeddings remain local via Ollama; only retrieved chat context is sent to Adaption when enabled.
    ai_provider: Literal["ollama", "adaption"] = "ollama"
    adaption_api_key: str = Field(default="", repr=False)
    adaption_model: str = "qwen3.5-397b"
    adaption_timeout_seconds: float = 60.0
    adaption_base_url: str = ""

    # Supabase database, pgvector RPC, and private Storage configuration
    # Real values must come from backend/.env and must never be committed or exposed.
    supabase_url: str = ""
    supabase_secret_key: str = Field(default="", repr=False)
    supabase_storage_bucket: str = "echo-bird-documents"
    supabase_documents_table: str = "documents"
    supabase_chunks_table: str = "document_chunks"
    supabase_match_rpc: str = "match_document_chunks"
    supabase_timeout_seconds: float = 30.0
    require_auth: bool = False
    allow_local_workspace_session: bool = False
    workspace_user_email: str = ""
    workspace_user_password: str = Field(default="", repr=False)

    # Text chunking and semantic retrieval settings
    chunk_size: int = 900
    chunk_overlap: int = 150
    min_similarity_score: float = 0.25
    max_upload_size_mb: int = 25

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    @field_validator("ai_provider", mode="before")
    @classmethod
    def normalize_ai_provider(cls, value: Any) -> str:
        """Normalize `AI_PROVIDER` and default blank values safely to `ollama`."""
        if value is None:
            return "ollama"
        normalized = str(value).strip().lower()
        if not normalized:
            return "ollama"
        if normalized not in {"ollama", "adaption"}:
            raise ValueError("AI_PROVIDER must be either 'ollama' or 'adaption'.")
        return normalized

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: Any) -> list[str]:
        """Normalize `CORS_ORIGINS` from comma-separated text or JSON into a list."""
        if isinstance(value, list):
            return [str(origin).strip() for origin in value if str(origin).strip()]

        if isinstance(value, str):
            raw = value.strip()
            if not raw:
                return []
            if raw.startswith("["):
                parsed = json.loads(raw)
                if isinstance(parsed, list):
                    return [str(origin).strip() for origin in parsed if str(origin).strip()]
            return [origin.strip() for origin in raw.split(",") if origin.strip()]

        raise ValueError("CORS_ORIGINS must be a comma-separated string or list of origins.")

    @property
    def allowed_origins(self) -> list[str]:
        """Return normalized CORS origins as a list of strings."""
        if isinstance(self.cors_origins, list):
            return self.cors_origins
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    """Return a cached `Settings` instance so `.env` is read once per process."""
    return Settings()
