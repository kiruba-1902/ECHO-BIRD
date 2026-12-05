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
    """Requests from configured origins should include CORS headers; disallowed origins must not."""
    origin = "http://172.29.234.77:3000"
    scoped_app = create_app(Settings(_env_file=None, cors_origins=[origin]))
    scoped_client = TestClient(scoped_app)

    allowed_resp = scoped_client.get("/health", headers={"Origin": origin})
    assert allowed_resp.status_code == 200
    assert allowed_resp.headers.get("access-control-allow-origin") == origin

    blocked_resp = scoped_client.get("/health", headers={"Origin": "https://untrusted.example.com"})
    assert blocked_resp.status_code == 200
    assert blocked_resp.headers.get("access-control-allow-origin") is None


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
