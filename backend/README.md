# ECHO-BIRD Backend

Backend API for **ECHO-BIRD**, an organizational memory system that stores original uploaded files in **Supabase Storage**, persists document metadata and 768-dimension **pgvector** chunks in **Supabase Postgres**, and generates embeddings and grounded answers using **Ollama**.

## Project Structure

```text
backend/
  app/
    main.py          # FastAPI app initialization, CORS middleware, exception handlers, and router wiring
    core/            # Environment-backed Settings configuration
    routes/          # /health and /api/v1 endpoints (documents, chat, forgotten-knowledge)
    schemas/         # Pydantic v2 request/response schemas aligned with Eco Bird frontend types
    services/        # Parsing, chunking, Ollama HTTP client, Supabase vector/storage service, and RAG orchestration
  tests/             # Automated pytest test suite
  requirements.txt   # Python dependencies
  .env.example       # Sample environment variable template (safe to commit)
  README.md          # Setup and usage instructions
```

## Prerequisites

- Python 3.10 or higher (`python --version`)
- `pip` package manager
- A Supabase project with:
  - `public.documents` table
  - `public.document_chunks` table (`extensions.vector(768)` embedding column)
  - `public.match_document_chunks(...)` RPC function
  - Private Storage bucket `echo-bird-documents`
- [Ollama](https://ollama.com/) installed and running locally for 768-dimension embeddings (`nomic-embed-text`) and chat generation

## Setup Instructions

All commands below assume you start inside `backend/`:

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

### 3. Install and Start Ollama Models

Start the Ollama service (if it is not already running in the background) and pull the embedding and chat models:

```bash
ollama serve
```

In another terminal, pull the default models (`nomic-embed-text` produces 768-dimension embeddings matching `vector(768)`):

```bash
ollama pull nomic-embed-text
ollama pull llama3.2
```

Verify the models are available:

```bash
ollama list
```

### 4. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your real Supabase project URL and secret/service-role key:

**Windows (PowerShell):**

```powershell
Copy-Item .env.example .env
```

**macOS / Linux:**

```bash
cp .env.example .env
```

> **Security Note:** Never commit `backend/.env` or expose `SUPABASE_SECRET_KEY` in frontend code, `VITE_` variables, API responses, or logs. `.env` is listed in `.gitignore`.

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

## API Endpoints (`/api/v1`)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/health` | Root service health check |
| `GET` | `/api/v1/health` | Versioned service health check |
| `GET` | `/api/v1/health/connections` | Live connectivity diagnostics for Supabase Postgres, Storage, and Ollama |
| `POST` | `/api/v1/documents/upload` | Multipart upload (`file`, `project`, `department`, optional `title`, `author`) for `.pdf`, `.docx`, `.txt`, `.csv`; stores original in `echo-bird-documents` and chunks + 768-dim embeddings in Supabase |
| `GET` | `/api/v1/documents` | List all indexed documents from `public.documents` |
| `DELETE` | `/api/v1/documents/{document_id}` | Delete a document's chunks, metadata row, and original file from Supabase Storage |
| `POST` | `/api/v1/chat/query` | Grounded RAG question answering using `match_document_chunks` RPC + Ollama with prior `history` support |
| `POST` | `/api/v1/forgotten-knowledge/discover` | Retrieve historical chunks matching a current problem via `match_document_chunks` RPC |

## Database & RLS Migration

Run [sql/001_echo_bird_supabase_rls.sql](sql/001_echo_bird_supabase_rls.sql) in your Supabase SQL Editor to add `user_id` ownership columns, `updated_at` triggers, `public.user_profiles`, Row Level Security (RLS) policies, and private Storage policies for `echo-bird-documents`. Once applied and `Eco Bird/.env.local` has `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, set `REQUIRE_AUTH=true` in `backend/.env` to enforce Bearer JWT authentication on all API endpoints.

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
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | Base URL for the local or remote Ollama server. |
| `OLLAMA_CHAT_MODEL` | `llama3.2` | Ollama model used for grounded answers and discovery extraction. |
| `OLLAMA_EMBED_MODEL` | `nomic-embed-text` | Ollama embedding model used for indexing and search (768 dimensions). |
| `OLLAMA_TIMEOUT_SECONDS` | `120` | HTTP timeout (seconds) for Ollama requests. |
| `EXPECTED_EMBEDDING_DIM` | `768` | Expected embedding vector dimension matching `document_chunks.embedding`. |
| `SUPABASE_URL` | `""` | Your Supabase project URL (`https://<ref>.supabase.co`). Set in `backend/.env`. |
| `SUPABASE_SECRET_KEY` | `""` | Your Supabase secret/service-role key. Set only in `backend/.env`. |
| `SUPABASE_STORAGE_BUCKET` | `echo-bird-documents` | Private Supabase Storage bucket for original uploaded documents. |
| `SUPABASE_DOCUMENTS_TABLE` | `documents` | Supabase Postgres table storing document metadata. |
| `SUPABASE_CHUNKS_TABLE` | `document_chunks` | Supabase Postgres table storing chunk text and `vector(768)` embeddings. |
| `SUPABASE_MATCH_RPC` | `match_document_chunks` | Supabase Postgres RPC function used for pgvector semantic retrieval. |
| `SUPABASE_TIMEOUT_SECONDS` | `30` | HTTP timeout (seconds) for Supabase REST/Storage requests. |
| `REQUIRE_AUTH` | `false` | When `true`, requires a verified Supabase Auth Bearer JWT on `/api/v1` document, chat, and discovery endpoints. |
| `CHUNK_SIZE` | `900` | Target character length per text chunk. |
| `CHUNK_OVERLAP` | `150` | Character overlap between consecutive chunks. |
| `MIN_SIMILARITY_SCORE` | `0.25` | Minimum cosine similarity (`0.0`–`1.0`) required to treat a chunk as a match. |
| `MAX_UPLOAD_SIZE_MB` | `25` | Maximum allowed uploaded file size in megabytes. |
