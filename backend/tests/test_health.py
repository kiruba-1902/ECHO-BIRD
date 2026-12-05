"""Tests for health-check endpoints, API versioning, CORS, and configuration."""

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import app, create_app

client = TestClient(app)


def test_health_endpoint_returns_ok() -> None:
    """GET /health should return 200 OK with service metadata."""
    response = client.get("/health")

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["service"] == "ECHO-BIRD API"
    assert "version" in payload
    assert "environment" in payload


def test_v1_health_endpoint_returns_ok() -> None:
    """GET /api/v1/health should verify the /api/v1 router prefix is active."""
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_cors_allows_local_frontend_origin() -> None:
    """Requests from configured local frontend origins should include CORS headers."""
    origin = "http://localhost:5173"
    response = client.get("/health", headers={"Origin": origin})

    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == origin


def test_settings_load_from_environment(monkeypatch) -> None:
    """Environment variables should override default configuration values."""
    monkeypatch.setenv("APP_NAME", "ECHO-BIRD Test")
    monkeypatch.setenv("ENVIRONMENT", "staging")
    monkeypatch.setenv("CORS_ORIGINS", "http://localhost:4000, http://localhost:8080")

    custom_settings = Settings(_env_file=None)
    custom_app = create_app(custom_settings)
    custom_client = TestClient(custom_app)

    response = custom_client.get("/health")
    assert response.status_code == 200
    assert response.json()["service"] == "ECHO-BIRD Test"
    assert response.json()["environment"] == "staging"
    assert custom_settings.allowed_origins == [
        "http://localhost:4000",
        "http://localhost:8080",
    ]
