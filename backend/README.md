# ECHO-BIRD Backend

Backend API for **ECHO-BIRD**, an organizational memory system that helps teams store and retrieve knowledge from documents, meeting notes, and project decisions.

This initial version provides a clean FastAPI project skeleton with environment-based configuration, CORS support for local frontend development, `/api/v1` route versioning, and a health-check endpoint.

## Project Structure

```text
backend/
  app/
    main.py          # FastAPI app initialization, CORS middleware, and router wiring
    core/            # Configuration loading and shared application utilities
    routes/          # API endpoint modules (including /api/v1 router)
    schemas/         # Pydantic models for request validation and response serialization
    models/          # Future domain and persistence models
    services/        # Future business logic services
  tests/             # Automated pytest test suite
  requirements.txt   # Python dependencies
  .env.example       # Sample environment variable template (safe to commit)
  README.md          # Setup and usage instructions
```

## Prerequisites

- Python 3.10 or higher (`python --version`)
- `pip` package manager

## Setup Instructions

All commands below assume you start inside the `backend/` directory:

```bash
cd backend
```

### 1. Create and Activate a Virtual Environment

**Windows (PowerShell):**

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

**macOS / Linux:**

```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and adjust values as needed:

**Windows (PowerShell):**

```powershell
Copy-Item .env.example .env
```

**macOS / Linux:**

```bash
cp .env.example .env
```

> **Security Note:** Never commit `.env` or real secrets (API keys, database credentials, tokens) into source control. `.env` is listed in `.gitignore`.

## Running the API Server

Start the development server with auto-reload:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Once running, open:

- Health check: http://127.0.0.1:8000/health
- Versioned health check: http://127.0.0.1:8000/api/v1/health
- Interactive Swagger docs: http://127.0.0.1:8000/docs
- ReDoc docs: http://127.0.0.1:8000/redoc

Expected response from `GET /health`:

```json
{
  "status": "ok",
  "service": "ECHO-BIRD API",
  "version": "0.1.0",
  "environment": "development"
}
```

## Running Tests

From inside `backend/` with your virtual environment activated:

```bash
pytest
```

## Environment Variables Reference

| Variable | Default | Description |
| --- | --- | --- |
| `APP_NAME` | `ECHO-BIRD API` | Application display name shown in OpenAPI and `/health`. |
| `APP_VERSION` | `0.1.0` | Application semantic version. |
| `ENVIRONMENT` | `development` | Current runtime environment (`development`, `staging`, `production`). |
| `DEBUG` | `true` | Enables FastAPI debug mode when `true`. |
| `API_V1_PREFIX` | `/api/v1` | URL prefix for version 1 API routes. |
| `CORS_ORIGINS` | `http://localhost:3000,http://localhost:5173,http://127.0.0.1:3000,http://127.0.0.1:5173` | Comma-separated list (or JSON array) of allowed frontend origins. |
