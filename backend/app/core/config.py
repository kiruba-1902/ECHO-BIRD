"""Application configuration loaded from environment variables and `.env` files."""

import json
from functools import lru_cache
from typing import Any

from pydantic import field_validator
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

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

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
