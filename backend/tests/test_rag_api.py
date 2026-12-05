"""Integration tests for Supabase Storage/pgvector RAG QA and forgotten-knowledge discovery."""

import io
import json
import math
from urllib.parse import parse_qs

import httpx
from docx import Document as DocxDocument
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app
from app.routes.dependencies import get_rag_service
from app.services.exceptions import OllamaUnavailableError
from app.services.rag_service import RagService
from app.services.vector_store import SupabaseVectorStore


def _build_sample_pdf_bytes(text: str) -> bytes:
    """Construct a minimal valid single-page PDF containing readable text."""
    escaped = text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
    stream = f"BT /F1 12 Tf 72 720 Td ({escaped}) Tj ET".encode("latin-1")
    objects = [
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        (
            b"3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            b"/Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n"
        ),
        (
            f"4 0 obj\n<< /Length {len(stream)} >>\nstream\n".encode("latin-1")
            + stream
            + b"\nendstream\nendobj\n"
        ),
        b"5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    ]
    buf = io.BytesIO()
    buf.write(b"%PDF-1.4\n")
    offsets = [0]
    for obj in objects:
        offsets.append(buf.tell())
        buf.write(obj)
    xref_pos = buf.tell()
    buf.write(f"xref\n0 {len(offsets)}\n".encode("latin-1"))
    buf.write(b"0000000000 65535 f \n")
    for off in offsets[1:]:
        buf.write(f"{off:010d} 00000 n \n".encode("latin-1"))
    buf.write(
        (
            f"trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\n"
            f"startxref\n{xref_pos}\n%%EOF\n"
        ).encode("latin-1")
    )
    return buf.getvalue()


def _build_sample_docx_bytes(paragraphs: list[str]) -> bytes:
    """Create a valid DOCX file in memory."""
    doc = DocxDocument()
    for p in paragraphs:
        doc.add_paragraph(p)
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


class FakeOllamaClient:
    """Deterministic local fake for 768-dim Ollama embeddings and chat in unit tests."""

    def __init__(self, fail_mode: bool = False, wrong_dim: bool = False) -> None:
        self.fail_mode = fail_mode
        self.wrong_dim = wrong_dim
        self.last_chat_messages: list[dict[str, str]] = []

    def _vectorize(self, text: str) -> list[float]:
        if self.wrong_dim:
            return [0.1, 0.2, 0.3]
        lower = text.lower()
        vec = [0.0] * 768
        vec[0] = 1.0 if any(k in lower for k in ("database", "postgres", "latency", "index", "pgbouncer")) else 0.05
        vec[1] = 1.0 if any(k in lower for k in ("redis", "cache", "flush", "thundering")) else 0.05
        vec[2] = 1.0 if any(k in lower for k in ("onboarding", "churn", "retention", "cohort")) else 0.05
        vec[3] = 1.0 if any(k in lower for k in ("pdf", "docx", "architecture", "security", "sso")) else 0.05
        return vec

    def embed_texts(self, texts: list[str]) -> list[list[float]]:
        if self.fail_mode:
            raise OllamaUnavailableError("Unable to connect to Ollama at http://127.0.0.1:11434.")
        return [self._vectorize(t) for t in texts]

    def chat(self, messages: list[dict[str, str]], format_json: bool = False) -> str:
        if self.fail_mode:
            raise OllamaUnavailableError("Unable to connect to Ollama at http://127.0.0.1:11434.")
        self.last_chat_messages = messages
        if format_json:
            return json.dumps(
                {
                    "items": [
                        {
                            "index": 1,
                            "category": "Similar Historical Problems",
                            "aiDiscovery": "Project Alpha resolved the same PostgreSQL latency bottleneck.",
                            "historicalIssue": "Sequential scans on tenant_events caused 2.4s p99 latency spikes.",
                            "documentedSolution": "Add partial composite indexing and PgBouncer transaction pooling.",
                            "whyRelevant": "Matches database performance and indexing symptoms.",
                            "impactLevel": "Critical",
                            "estimatedTimeSaved": "Reuse documented fix",
                        }
                    ]
                }
            )
        return "Project Alpha solved the database latency issue using partial composite indexing and PgBouncer pooling [1]."


class InMemorySupabaseBackend:
    """In-memory mock transport simulating Supabase Storage, PostgREST tables, and pgvector RPC."""

    def __init__(self, fail_chunk_insert: bool = False) -> None:
        self.fail_chunk_insert = fail_chunk_insert
        self.storage_objects: dict[str, bytes] = {}
        self.documents: dict[str, dict] = {}
        self.chunks: list[dict] = []
        self.last_rpc_body: dict | None = None

    @staticmethod
    def _parse_vec(vec_str: str) -> list[float]:
        return [float(x) for x in vec_str.strip("[]").split(",") if x.strip()]

    @staticmethod
    def _cosine_similarity(a: list[float], b: list[float]) -> float:
        dot = sum(x * y for x, y in zip(a, b))
        na = math.sqrt(sum(x * x for x in a))
        nb = math.sqrt(sum(y * y for y in b))
        if na == 0.0 or nb == 0.0:
            return 0.0
        return dot / (na * nb)

    def handle(self, request: httpx.Request) -> httpx.Response:
        assert request.headers.get("apikey") == "test-secret-key"
        assert request.headers.get("authorization") == "Bearer test-secret-key"
        path = request.url.path
        query = parse_qs(request.url.query.decode("utf-8"))

        # OpenAPI schema introspection
        if request.method == "GET" and path == "/rest/v1/":
            return httpx.Response(
                200,
                json={
                    "definitions": {
                        "documents": {
                            "properties": {
                                "id": {"type": "string"},
                                "title": {"type": "string"},
                                "filename": {"type": "string"},
                                "file_type": {"type": "string"},
                                "category": {"type": "string"},
                                "project": {"type": "string"},
                                "department": {"type": "string"},
                                "author": {"type": "string"},
                                "uploaded_at": {"type": "string"},
                                "size_bytes": {"type": "integer"},
                                "status": {"type": "string"},
                                "chunks_count": {"type": "integer"},
                                "tags": {"type": "array"},
                                "summary": {"type": "string"},
                                "extracted_text": {"type": "string"},
                                "storage_bucket": {"type": "string"},
                                "storage_path": {"type": "string"},
                                "metadata": {"type": "object"},
                            }
                        },
                        "document_chunks": {
                            "properties": {
                                "id": {"type": "string"},
                                "document_id": {"type": "string"},
                                "chunk_index": {"type": "integer"},
                                "content": {"type": "string"},
                                "excerpt": {"type": "string"},
                                "embedding": {"type": "string"},
                                "metadata": {"type": "object"},
                            }
                        },
                    },
                    "paths": {
                        "/rpc/match_document_chunks": {
                            "post": {
                                "parameters": [
                                    {
                                        "in": "body",
                                        "schema": {
                                            "properties": {
                                                "query_embedding": {"type": "string"},
                                                "match_threshold": {"type": "number"},
                                                "match_count": {"type": "integer"},
                                            }
                                        },
                                    }
                                ]
                            }
                        }
                    },
                },
            )

        # Storage upload
        storage_prefix = "/storage/v1/object/echo-bird-documents/"
        if request.method == "POST" and path.startswith(storage_prefix):
            key = path[len(storage_prefix):]
            self.storage_objects[key] = request.content
            return httpx.Response(200, json={"Key": f"echo-bird-documents/{key}"})

        # Storage batch delete
        if request.method == "DELETE" and path == "/storage/v1/object/echo-bird-documents":
            body = json.loads(request.content.decode("utf-8"))
            for prefix in body.get("prefixes", []):
                self.storage_objects.pop(prefix, None)
            return httpx.Response(200, json=[])

        # public.documents
        if path == "/rest/v1/documents":
            if request.method == "POST":
                doc = json.loads(request.content.decode("utf-8"))
                self.documents[doc["id"]] = doc
                return httpx.Response(201, json=[doc])
            if request.method == "GET":
                if "id" in query:
                    raw_id = query["id"][0]
                    if raw_id.startswith("eq."):
                        target = raw_id[3:]
                        rows = [self.documents[target]] if target in self.documents else []
                        return httpx.Response(200, json=rows)
                    if raw_id.startswith("in.(") and raw_id.endswith(")"):
                        targets = [x.strip() for x in raw_id[4:-1].split(",") if x.strip()]
                        rows = [self.documents[t] for t in targets if t in self.documents]
                        return httpx.Response(200, json=rows)
                rows = sorted(
                    self.documents.values(),
                    key=lambda d: d.get("uploaded_at", ""),
                    reverse=True,
                )
                return httpx.Response(200, json=rows)
            if request.method == "DELETE":
                raw_id = query["id"][0]
                target = raw_id[3:] if raw_id.startswith("eq.") else raw_id
                self.documents.pop(target, None)
                return httpx.Response(204)

        # public.document_chunks
        if path == "/rest/v1/document_chunks":
            if request.method == "POST":
                if self.fail_chunk_insert:
                    return httpx.Response(400, json={"message": "simulated chunk insert failure"})
                rows = json.loads(request.content.decode("utf-8"))
                for idx, row in enumerate(rows):
                    row_copy = dict(row)
                    row_copy.setdefault("id", f"chunk-{len(self.chunks) + idx}")
                    self.chunks.append(row_copy)
                return httpx.Response(201, json=rows)
            if request.method == "GET":
                total = len(self.chunks)
                sample = self.chunks[:1]
                return httpx.Response(
                    200,
                    headers={"content-range": f"0-0/{total}" if total else "*/0"},
                    json=sample,
                )
            if request.method == "DELETE":
                raw_doc_id = query["document_id"][0]
                target = raw_doc_id[3:] if raw_doc_id.startswith("eq.") else raw_doc_id
                self.chunks = [c for c in self.chunks if c.get("document_id") != target]
                return httpx.Response(204)

        # RPC match_document_chunks
        if request.method == "POST" and path == "/rest/v1/rpc/match_document_chunks":
            body = json.loads(request.content.decode("utf-8"))
            self.last_rpc_body = body
            q_vec = self._parse_vec(body["query_embedding"])
            threshold = float(body.get("match_threshold", 0.0))
            count = int(body.get("match_count", 5))

            scored = []
            for chunk in self.chunks:
                c_vec = self._parse_vec(chunk["embedding"])
                sim = self._cosine_similarity(q_vec, c_vec)
                if sim >= threshold:
                    # Simulate lean RPC return (content + document_id + similarity + metadata)
                    # to verify citation enrichment from public.documents as well.
                    scored.append(
                        {
                            "id": chunk["id"],
                            "document_id": chunk["document_id"],
                            "content": chunk["content"],
                            "metadata": chunk.get("metadata", {}),
                            "similarity": sim,
                        }
                    )
            scored.sort(key=lambda r: r["similarity"], reverse=True)
            return httpx.Response(200, json=scored[:count])

        return httpx.Response(404, json={"message": f"Unhandled {request.method} {path}"})


def _make_test_app(
    ollama_client: FakeOllamaClient,
    min_similarity: float = 0.25,
    fail_chunk_insert: bool = False,
):
    supabase_mock = InMemorySupabaseBackend(fail_chunk_insert=fail_chunk_insert)
    settings = Settings(
        _env_file=None,
        supabase_url="https://example.supabase.co",
        supabase_secret_key="test-secret-key",
        supabase_storage_bucket="echo-bird-documents",
        min_similarity_score=min_similarity,
    )
    mock_http_client = httpx.Client(
        base_url=settings.supabase_url,
        transport=httpx.MockTransport(supabase_mock.handle),
    )
    vector_store = SupabaseVectorStore(settings=settings, http_client=mock_http_client)
    app = create_app(settings)
    service = RagService(
        settings=settings,
        ollama=ollama_client,  # type: ignore[arg-type]
        vector_store=vector_store,
    )
    app.dependency_overrides[get_rag_service] = lambda: service
    return app, supabase_mock


def test_upload_list_delete_supported_documents() -> None:
    fake_ollama = FakeOllamaClient()
    app, supabase = _make_test_app(fake_ollama)
    client = TestClient(app)

    # 1. Upload TXT -> stored in Storage bucket, public.documents, and public.document_chunks
    txt_resp = client.post(
        "/api/v1/documents/upload",
        data={"project": "Project Alpha", "department": "Engineering"},
        files={
            "file": (
                "alpha-postmortem.txt",
                b"PostgreSQL sequential scans caused database latency spikes. "
                b"Resolved via partial composite indexing and PgBouncer transaction pooling.",
                "text/plain",
            )
        },
    )
    assert txt_resp.status_code == 201
    txt_doc = txt_resp.json()
    assert txt_doc["status"] == "Indexed"
    assert txt_doc["type"] == "TXT"
    assert txt_doc["project"] == "Project Alpha"
    assert txt_doc["department"] == "Engineering"
    assert txt_doc["chunksCount"] >= 1

    # Verify Storage object & Supabase Postgres rows
    assert len(supabase.storage_objects) == 1
    assert txt_doc["id"] in supabase.documents
    doc_row = supabase.documents[txt_doc["id"]]
    assert doc_row["filename"] == "alpha-postmortem.txt"
    assert doc_row["storage_bucket"] == "echo-bird-documents"
    assert len(supabase.chunks) >= 1
    assert len(supabase._parse_vec(supabase.chunks[0]["embedding"])) == 768

    # 2. Upload CSV, DOCX, and PDF
    csv_resp = client.post(
        "/api/v1/documents/upload",
        data={"project": "Project Orion", "department": "Data Science"},
        files={"file": ("funnel.csv", b"week,retention\nW1,88.9%\n", "text/csv")},
    )
    assert csv_resp.status_code == 201
    assert csv_resp.json()["type"] == "CSV"

    docx_bytes = _build_sample_docx_bytes(["Zero-trust SSO architecture specification."])
    docx_resp = client.post(
        "/api/v1/documents/upload",
        data={"project": "Identity Core", "department": "Security"},
        files={
            "file": (
                "sso-spec.docx",
                docx_bytes,
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
    )
    assert docx_resp.status_code == 201
    assert docx_resp.json()["type"] == "DOCX"

    pdf_bytes = _build_sample_pdf_bytes("Architecture review PDF for Project Nova")
    pdf_resp = client.post(
        "/api/v1/documents/upload",
        data={"project": "Project Nova", "department": "Infrastructure"},
        files={"file": ("arch-review.pdf", pdf_bytes, "application/pdf")},
    )
    assert pdf_resp.status_code == 201
    assert pdf_resp.json()["type"] == "PDF"

    # 3. List documents
    list_resp = client.get("/api/v1/documents")
    assert list_resp.status_code == 200
    assert list_resp.json()["total"] == 4
    assert len(supabase.storage_objects) == 4

    # 4. Delete TXT document and verify chunks, metadata row, and Storage object removed
    del_resp = client.delete(f"/api/v1/documents/{txt_doc['id']}")
    assert del_resp.status_code == 200
    assert del_resp.json()["deleted"] is True

    after_del = client.get("/api/v1/documents")
    assert after_del.json()["total"] == 3
    remaining_ids = {d["id"] for d in after_del.json()["documents"]}
    assert txt_doc["id"] not in remaining_ids
    assert len(supabase.storage_objects) == 3
    assert all(c["document_id"] != txt_doc["id"] for c in supabase.chunks)

    # Deleting again returns 404
    missing_del = client.delete(f"/api/v1/documents/{txt_doc['id']}")
    assert missing_del.status_code == 404


def test_upload_validation_ollama_failure_and_db_rollback() -> None:
    fake_ollama = FakeOllamaClient(fail_mode=False)
    app, supabase = _make_test_app(fake_ollama)
    client = TestClient(app)

    # Unsupported extension
    bad_ext = client.post(
        "/api/v1/documents/upload",
        data={"project": "Alpha", "department": "Engineering"},
        files={"file": ("notes.doc", b"legacy binary", "application/msword")},
    )
    assert bad_ext.status_code == 400
    assert "Unsupported file type" in bad_ext.json()["detail"]

    # Empty file
    empty_resp = client.post(
        "/api/v1/documents/upload",
        data={"project": "Alpha", "department": "Engineering"},
        files={"file": ("empty.txt", b"", "text/plain")},
    )
    assert empty_resp.status_code == 400

    # Corrupt PDF
    corrupt_pdf = client.post(
        "/api/v1/documents/upload",
        data={"project": "Alpha", "department": "Engineering"},
        files={"file": ("broken.pdf", b"not-a-real-pdf", "application/pdf")},
    )
    assert corrupt_pdf.status_code == 400

    # Ollama unavailable -> 503 and nothing written to Supabase Storage or Postgres
    fake_ollama.fail_mode = True
    ollama_down = client.post(
        "/api/v1/documents/upload",
        data={"project": "Alpha", "department": "Engineering"},
        files={"file": ("valid.txt", b"Valid engineering notes.", "text/plain")},
    )
    assert ollama_down.status_code == 503
    assert len(supabase.storage_objects) == 0
    assert len(supabase.documents) == 0

    # Wrong embedding dimension -> 503 and nothing written
    fake_ollama.fail_mode = False
    fake_ollama.wrong_dim = True
    bad_dim = client.post(
        "/api/v1/documents/upload",
        data={"project": "Alpha", "department": "Engineering"},
        files={"file": ("valid.txt", b"Valid engineering notes.", "text/plain")},
    )
    assert bad_dim.status_code == 503
    assert "768-dimension" in bad_dim.json()["detail"]
    assert len(supabase.storage_objects) == 0

    # Chunk insert failure -> rolls back both public.documents row and Storage file
    rollback_app, rollback_supabase = _make_test_app(
        FakeOllamaClient(), fail_chunk_insert=True
    )
    rollback_client = TestClient(rollback_app)
    failed_upload = rollback_client.post(
        "/api/v1/documents/upload",
        data={"project": "Alpha", "department": "Engineering"},
        files={"file": ("valid.txt", b"Valid engineering notes.", "text/plain")},
    )
    assert failed_upload.status_code == 503
    assert len(rollback_supabase.storage_objects) == 0
    assert len(rollback_supabase.documents) == 0


def test_chat_query_and_follow_up_history_and_weak_match() -> None:
    fake_ollama = FakeOllamaClient()
    app, supabase = _make_test_app(fake_ollama, min_similarity=0.5)
    client = TestClient(app)

    # Empty index returns honest empty-state answer
    empty_chat = client.post("/api/v1/chat/query", json={"query": "How did we fix latency?"})
    assert empty_chat.status_code == 200
    assert empty_chat.json()["sources"] == []
    assert empty_chat.json()["isSimulated"] is False

    # Index a database report
    up = client.post(
        "/api/v1/documents/upload",
        data={"project": "Project Alpha", "department": "Engineering"},
        files={
            "file": (
                "db-report.txt",
                b"PostgreSQL database latency dropped after partial composite indexing and PgBouncer pooling.",
                "text/plain",
            )
        },
    )
    assert up.status_code == 201
    doc_id = up.json()["id"]

    # Matching query + history calls match_document_chunks RPC
    chat_resp = client.post(
        "/api/v1/chat/query",
        json={
            "query": "How did we solve database latency?",
            "history": [
                {"role": "user", "content": "Tell me about Project Alpha."},
                {"role": "assistant", "content": "Project Alpha had database issues."},
            ],
        },
    )
    assert chat_resp.status_code == 200
    assert supabase.last_rpc_body is not None
    assert "query_embedding" in supabase.last_rpc_body
    payload = chat_resp.json()
    assert payload["role"] == "assistant"
    assert payload["isSimulated"] is False
    assert payload["confidence"] >= 50
    assert len(payload["sources"]) == 1
    assert payload["sources"][0]["documentId"] == doc_id
    assert payload["sources"][0]["fileName"] == "db-report.txt"
    assert payload["sources"][0]["project"] == "Project Alpha"
    assert any(m["content"] == "Tell me about Project Alpha." for m in fake_ollama.last_chat_messages)

    # Non-matching topic -> no strong match, no invented answer
    weak_resp = client.post(
        "/api/v1/chat/query",
        json={"query": "What is the onboarding churn retention rate?"},
    )
    assert weak_resp.status_code == 200
    assert weak_resp.json()["sources"] == []
    assert "could not find a strong match" in weak_resp.json()["content"].lower()


def test_forgotten_knowledge_discovery() -> None:
    fake_ollama = FakeOllamaClient()
    app, _ = _make_test_app(fake_ollama, min_similarity=0.5)
    client = TestClient(app)

    # Empty state
    empty_disc = client.post(
        "/api/v1/forgotten-knowledge/discover",
        json={"problem": "Experiencing PostgreSQL database latency spikes"},
    )
    assert empty_disc.status_code == 200
    assert empty_disc.json()["totalMatches"] == 0
    assert empty_disc.json()["discoveries"] == []

    # Upload historical doc
    up = client.post(
        "/api/v1/documents/upload",
        data={"project": "Project Alpha", "department": "Engineering"},
        files={
            "file": (
                "Project Alpha Technical Report.txt",
                b"PostgreSQL sequential scans caused 2.4s p99 latency. Added partial composite index and PgBouncer.",
                "text/plain",
            )
        },
    )
    assert up.status_code == 201
    doc_id = up.json()["id"]

    disc_resp = client.post(
        "/api/v1/forgotten-knowledge/discover",
        json={"problem": "Current team is facing database latency issues"},
    )
    assert disc_resp.status_code == 200
    data = disc_resp.json()
    assert data["totalMatches"] == 1
    item = data["discoveries"][0]
    assert item["sourceDocumentId"] == doc_id
    assert item["sourceDocumentName"] == "Project Alpha Technical Report.txt"
    assert item["relatedProject"] == "Project Alpha"
    assert item["similarityScore"] >= 50
    assert "composite" in item["documentedSolution"].lower()


def test_missing_supabase_credentials_returns_clear_error() -> None:
    settings = Settings(
        _env_file=None,
        supabase_url="",
        supabase_secret_key="",
    )
    app = create_app(settings)
    client = TestClient(app)

    resp = client.get("/api/v1/documents")
    assert resp.status_code == 503
    assert "SUPABASE_URL" in resp.json()["detail"]


def test_file_type_inferred_from_filename_when_column_absent() -> None:
    """Ensure `list_documents` infers PDF/DOCX/CSV/TXT from `file_name` on lean schemas."""
    class LeanSchemaSupabase(InMemorySupabaseBackend):
        def handle(self, request: httpx.Request) -> httpx.Response:
            if request.method == "GET" and request.url.path == "/rest/v1/":
                return httpx.Response(
                    200,
                    json={
                        "definitions": {
                            "documents": {
                                "properties": {
                                    "id": {"type": "string"},
                                    "title": {"type": "string"},
                                    "file_name": {"type": "string"},
                                    "project": {"type": "string"},
                                    "department": {"type": "string"},
                                    "storage_path": {"type": "string"},
                                    "uploaded_at": {"type": "string"},
                                }
                            },
                            "document_chunks": {
                                "properties": {
                                    "id": {"type": "string"},
                                    "document_id": {"type": "string"},
                                    "chunk_index": {"type": "integer"},
                                    "content": {"type": "string"},
                                    "embedding": {"type": "string"},
                                    "embedding_model": {"type": "string"},
                                }
                            },
                        },
                        "paths": {},
                    },
                )
            return super().handle(request)

    lean_mock = LeanSchemaSupabase()
    settings = Settings(
        _env_file=None,
        supabase_url="https://example.supabase.co",
        supabase_secret_key="test-secret-key",
        supabase_storage_bucket="echo-bird-documents",
    )
    client_http = httpx.Client(
        base_url=settings.supabase_url,
        transport=httpx.MockTransport(lean_mock.handle),
    )
    store = SupabaseVectorStore(settings=settings, http_client=client_http)
    app = create_app(settings)
    service = RagService(
        settings=settings,
        ollama=FakeOllamaClient(),  # type: ignore[arg-type]
        vector_store=store,
    )
    app.dependency_overrides[get_rag_service] = lambda: service
    client = TestClient(app)

    pdf_bytes = _build_sample_pdf_bytes("Lean schema PDF test")
    up = client.post(
        "/api/v1/documents/upload",
        data={"project": "LeanProj", "department": "Engineering"},
        files={"file": ("report.pdf", pdf_bytes, "application/pdf")},
    )
    assert up.status_code == 201
    listed = client.get("/api/v1/documents")
    assert listed.status_code == 200
    assert listed.json()["documents"][0]["type"] == "PDF"
    assert lean_mock.chunks[0]["embedding_model"] == settings.ollama_embed_model


def test_require_auth_blocks_unauthenticated_and_accepts_verified_token(monkeypatch) -> None:
    """When REQUIRE_AUTH=true, routes reject missing tokens and scope by verified user ID."""
    from app.services.supabase_client import AuthenticatedUser

    fake_ollama = FakeOllamaClient()
    settings = Settings(
        _env_file=None,
        supabase_url="https://example.supabase.co",
        supabase_secret_key="test-secret-key",
        supabase_storage_bucket="echo-bird-documents",
        require_auth=True,
    )
    supabase_mock = InMemorySupabaseBackend()
    mock_http = httpx.Client(
        base_url=settings.supabase_url,
        transport=httpx.MockTransport(supabase_mock.handle),
    )
    store = SupabaseVectorStore(settings=settings, http_client=mock_http)
    app = create_app(settings)
    service = RagService(
        settings=settings,
        ollama=fake_ollama,  # type: ignore[arg-type]
        vector_store=store,
    )
    app.dependency_overrides[get_rag_service] = lambda: service

    def fake_verify(_settings, token: str) -> AuthenticatedUser:
        return AuthenticatedUser(id="user-111", email="user@example.com", full_name="Test User")

    monkeypatch.setattr("app.routes.dependencies.verify_supabase_user_token", fake_verify)
    client = TestClient(app)

    unauth = client.get("/api/v1/documents")
    assert unauth.status_code == 401

    auth = client.get(
        "/api/v1/documents",
        headers={"Authorization": "Bearer valid-jwt"},
    )
    assert auth.status_code == 200
    assert auth.json()["total"] == 0


def test_user_isolation_across_documents_chat_and_delete(monkeypatch) -> None:
    """Ensure User B cannot list, query, or delete User A's documents when authenticated."""
    from app.services.supabase_client import AuthenticatedUser

    class UserAwareSupabase(InMemorySupabaseBackend):
        def handle(self, request: httpx.Request) -> httpx.Response:
            if request.method == "GET" and request.url.path == "/rest/v1/":
                resp = super().handle(request)
                spec = resp.json()
                spec["definitions"]["documents"]["properties"]["user_id"] = {"type": "string"}
                spec["definitions"]["document_chunks"]["properties"]["user_id"] = {"type": "string"}
                spec["paths"]["/rpc/match_document_chunks"]["post"]["parameters"][0]["schema"]["properties"]["filter_user_id"] = {"type": "string"}
                return httpx.Response(200, json=spec)

            if request.url.path == "/rest/v1/documents" and request.method == "GET":
                qs = parse_qs(request.url.query.decode("utf-8"))
                rows = list(self.documents.values())
                if "id" in qs and qs["id"][0].startswith("eq."):
                    target_id = qs["id"][0][3:]
                    rows = [r for r in rows if r.get("id") == target_id]
                if "user_id" in qs and qs["user_id"][0].startswith("eq."):
                    target_uid = qs["user_id"][0][3:]
                    rows = [r for r in rows if r.get("user_id") == target_uid]
                return httpx.Response(200, json=rows)

            if request.url.path == "/rest/v1/document_chunks" and request.method == "GET":
                qs = parse_qs(request.url.query.decode("utf-8"))
                rows = self.chunks
                if "user_id" in qs and qs["user_id"][0].startswith("eq."):
                    target_uid = qs["user_id"][0][3:]
                    rows = [r for r in rows if r.get("user_id") == target_uid]
                return httpx.Response(
                    200,
                    headers={"content-range": f"0-{max(len(rows) - 1, 0)}/{len(rows)}"},
                    json=rows[:1],
                )

            if request.method == "POST" and request.url.path == "/rest/v1/rpc/match_document_chunks":
                resp = super().handle(request)
                body = json.loads(request.content.decode("utf-8"))
                filter_uid = body.get("filter_user_id")
                rows = resp.json()
                if filter_uid:
                    rows = [
                        r for r in rows
                        if self.documents.get(r["document_id"], {}).get("user_id") == filter_uid
                    ]
                return httpx.Response(200, json=rows)

            return super().handle(request)

    fake_ollama = FakeOllamaClient()
    settings = Settings(
        _env_file=None,
        supabase_url="https://example.supabase.co",
        supabase_secret_key="test-secret-key",
        supabase_storage_bucket="echo-bird-documents",
        require_auth=True,
        min_similarity_score=0.5,
    )
    sb_mock = UserAwareSupabase()
    mock_http = httpx.Client(
        base_url=settings.supabase_url,
        transport=httpx.MockTransport(sb_mock.handle),
    )
    store = SupabaseVectorStore(settings=settings, http_client=mock_http)
    app = create_app(settings)
    service = RagService(
        settings=settings,
        ollama=fake_ollama,  # type: ignore[arg-type]
        vector_store=store,
    )
    app.dependency_overrides[get_rag_service] = lambda: service

    def fake_verify(_settings, token: str) -> AuthenticatedUser:
        if token == "token-a":
            return AuthenticatedUser(id="user-a", email="a@example.com", full_name="User A")
        return AuthenticatedUser(id="user-b", email="b@example.com", full_name="User B")

    monkeypatch.setattr("app.routes.dependencies.verify_supabase_user_token", fake_verify)
    client = TestClient(app)

    # User A uploads a private database doc
    up_a = client.post(
        "/api/v1/documents/upload",
        headers={"Authorization": "Bearer token-a"},
        data={"project": "Alpha", "department": "Engineering"},
        files={"file": ("a-secret.txt", b"PostgreSQL database latency fix via composite index.", "text/plain")},
    )
    assert up_a.status_code == 201
    doc_a_id = up_a.json()["id"]

    # User A sees it; User B sees 0 docs
    assert client.get("/api/v1/documents", headers={"Authorization": "Bearer token-a"}).json()["total"] == 1
    assert client.get("/api/v1/documents", headers={"Authorization": "Bearer token-b"}).json()["total"] == 0

    # User B cannot query User A's doc via chat, forgotten-knowledge, or delete it
    chat_b = client.post(
        "/api/v1/chat/query",
        headers={"Authorization": "Bearer token-b"},
        json={"query": "How did we fix database latency?"},
    )
    assert chat_b.status_code == 200
    assert chat_b.json()["sources"] == []

    fk_b = client.post(
        "/api/v1/forgotten-knowledge/discover",
        headers={"Authorization": "Bearer token-b"},
        json={"problem": "PostgreSQL database latency"},
    )
    assert fk_b.status_code == 200
    assert fk_b.json()["totalMatches"] == 0

    del_b = client.delete(
        f"/api/v1/documents/{doc_a_id}",
        headers={"Authorization": "Bearer token-b"},
    )
    assert del_b.status_code == 404
    # Storage object belongs solely to user-a prefix and stays intact
    assert any(key.startswith("user-a/") for key in sb_mock.storage_objects)

    # User A retains full access to their own document & chunks
    chat_a = client.post(
        "/api/v1/chat/query",
        headers={"Authorization": "Bearer token-a"},
        json={"query": "How did we fix database latency?"},
    )
    assert chat_a.status_code == 200
    assert len(chat_a.json()["sources"]) == 1


def test_local_workspace_session_endpoint(monkeypatch) -> None:
    """Verify /api/v1/session enforces development mode, allowed origin, and issues workspace JWT."""
    from app.services.supabase_client import WorkspaceSession

    settings = Settings(
        _env_file=None,
        environment="development",
        allow_local_workspace_session=True,
        workspace_user_email="workspace@ecobird.local",
        workspace_user_password="local-secret-password",
        cors_origins=["http://localhost:3000"],
    )
    app = create_app(settings)

    def fake_issue(_settings) -> WorkspaceSession:
        return WorkspaceSession(
            access_token="ws-jwt-token",
            expires_in=3600,
            user_id="ws-user-uuid",
            email="workspace@ecobird.local",
            full_name="Eco Bird Workspace",
        )

    monkeypatch.setattr("app.routes.session.issue_local_workspace_session", fake_issue)
    client = TestClient(app)

    # Disallowed origin is rejected with 403
    bad_origin = client.post("/api/v1/session", headers={"Origin": "https://evil.example.com"})
    assert bad_origin.status_code == 403

    # Allowed origin receives a workspace session token
    ok_resp = client.post("/api/v1/session", headers={"Origin": "http://localhost:3000"})
    assert ok_resp.status_code == 200
    payload = ok_resp.json()
    assert payload["accessToken"] == "ws-jwt-token"
    assert payload["user"]["id"] == "ws-user-uuid"

    # Disabled outside development
    prod_settings = Settings(
        _env_file=None,
        environment="production",
        allow_local_workspace_session=True,
        workspace_user_email="workspace@ecobird.local",
        workspace_user_password="local-secret-password",
    )
    prod_client = TestClient(create_app(prod_settings))
    prod_resp = prod_client.post("/api/v1/session")
    assert prod_resp.status_code == 403


def test_adaption_provider_rag_chat_and_forgotten_knowledge() -> None:
    """Verify AI_PROVIDER=adaption reuses retrieved pgvector context and preserves RAG schema."""
    from types import SimpleNamespace
    from app.services.adaption_client import AdaptionClient

    class FakeResponsesResource:
        def __init__(self) -> None:
            self.calls: list[dict[str, str]] = []

        def create(self, *, model: str, input: str, **_kwargs):
            self.calls.append({"model": model, "input": input})
            if "Valid JSON only" in input or "Return strict JSON only" in input:
                return SimpleNamespace(
                    error=None,
                    output_text=json.dumps(
                        {
                            "items": [
                                {
                                    "index": 1,
                                    "category": "Recommended Historical Solutions",
                                    "aiDiscovery": "Adaption matched historical PostgreSQL latency remediation.",
                                    "historicalIssue": "Sequential scans caused latency spikes.",
                                    "documentedSolution": "Add partial composite indexing and PgBouncer pooling.",
                                    "whyRelevant": "Addresses the exact PostgreSQL latency bottleneck.",
                                    "impactLevel": "High",
                                    "estimatedTimeSaved": "3 hours",
                                }
                            ]
                        }
                    ),
                )
            return SimpleNamespace(
                error=None,
                output_text="PostgreSQL latency was resolved using partial composite indexing and PgBouncer pooling [1].",
            )

    class FakeAdaptionSdk:
        def __init__(self) -> None:
            self.responses = FakeResponsesResource()

    fake_ollama = FakeOllamaClient()
    fake_sdk = FakeAdaptionSdk()
    supabase_mock = InMemorySupabaseBackend()
    settings = Settings(
        _env_file=None,
        supabase_url="https://example.supabase.co",
        supabase_secret_key="test-secret-key",
        supabase_storage_bucket="echo-bird-documents",
        ai_provider="adaption",
        adaption_api_key="test-adaption-secret-not-for-logs",
        adaption_model="qwen3.5-397b",
        min_similarity_score=0.25,
    )
    mock_http_client = httpx.Client(
        base_url=settings.supabase_url,
        transport=httpx.MockTransport(supabase_mock.handle),
    )
    vector_store = SupabaseVectorStore(settings=settings, http_client=mock_http_client)
    adaption_client = AdaptionClient(settings=settings, client=fake_sdk)  # type: ignore[arg-type]
    app = create_app(settings)
    service = RagService(
        settings=settings,
        ollama=fake_ollama,  # type: ignore[arg-type]
        vector_store=vector_store,
        adaption=adaption_client,
    )
    app.dependency_overrides[get_rag_service] = lambda: service
    client = TestClient(app)

    # Document ingestion still uses local Ollama embeddings and must not call Adaption
    up_resp = client.post(
        "/api/v1/documents/upload",
        data={"project": "Project Alpha", "department": "Engineering"},
        files={
            "file": (
                "db-tuning.txt",
                b"PostgreSQL database latency dropped after partial composite indexing and PgBouncer pooling.",
                "text/plain",
            )
        },
    )
    assert up_resp.status_code == 201
    assert len(fake_sdk.responses.calls) == 0

    # Chat query without explicit externalAiConsent is blocked before contacting Adaption
    unconsented_chat = client.post(
        "/api/v1/chat/query",
        json={"query": "How was PostgreSQL database latency fixed?"},
    )
    assert unconsented_chat.status_code == 400
    assert "confirmation" in unconsented_chat.json()["detail"].lower()
    assert len(fake_sdk.responses.calls) == 0

    # Forgotten-knowledge without explicit externalAiConsent is also blocked
    unconsented_fk = client.post(
        "/api/v1/forgotten-knowledge/discover",
        json={"problem": "Experiencing PostgreSQL database latency spikes"},
    )
    assert unconsented_fk.status_code == 400
    assert len(fake_sdk.responses.calls) == 0

    # Consented chat query passes retrieved pgvector context to Adaption Responses API
    chat_resp = client.post(
        "/api/v1/chat/query",
        json={
            "query": "How was PostgreSQL database latency fixed?",
            "externalAiConsent": True,
        },
    )
    assert chat_resp.status_code == 200
    body = chat_resp.json()
    assert "partial composite indexing" in body["content"]
    assert body["isSimulated"] is False
    assert isinstance(body["confidence"], int) and body["confidence"] >= 25
    assert len(body["sources"]) == 1
    assert body["sources"][0]["fileName"] == "db-tuning.txt"
    assert len(body["followUps"]) >= 1
    assert fake_ollama.last_chat_messages == []
    assert len(fake_sdk.responses.calls) == 1
    assert fake_sdk.responses.calls[0]["model"] == "qwen3.5-397b"
    assert "db-tuning.txt" in fake_sdk.responses.calls[0]["input"]
    assert "How was PostgreSQL database latency fixed?" in fake_sdk.responses.calls[0]["input"]

    # Consented forgotten-knowledge discovery also routes through Adaption when selected
    fk_resp = client.post(
        "/api/v1/forgotten-knowledge/discover",
        json={
            "problem": "Experiencing PostgreSQL database latency spikes",
            "externalAiConsent": True,
        },
    )
    assert fk_resp.status_code == 200
    fk_body = fk_resp.json()
    assert fk_body["totalMatches"] == 1
    assert fk_body["discoveries"][0]["category"] == "Recommended Historical Solutions"
    assert fk_body["discoveries"][0]["estimatedTimeSaved"] == "3 hours"


def test_adaption_provider_errors_defaults_and_health_disclosure() -> None:
    """Verify Ollama default, missing-key guard, timeout/error handling, and non-secret health output."""
    from adaption import APIConnectionError, APITimeoutError
    from app.services.adaption_client import AdaptionClient
    from app.services.exceptions import AIProviderError

    # Default provider must remain Ollama even if ADAPTION_API_KEY is absent
    default_settings = Settings(_env_file=None)
    assert default_settings.ai_provider == "ollama"
    assert default_settings.adaption_model == "qwen3.5-397b"

    # Refuses to send context to Adaption unless AI_PROVIDER=adaption
    guard_client = AdaptionClient(default_settings)
    try:
        guard_client.generate("test prompt")
        raise AssertionError("Expected AIProviderError when AI_PROVIDER=ollama")
    except AIProviderError as exc:
        assert "AI_PROVIDER" in str(exc)

    # Health disclosure exposes provider state cleanly and never leaks the API key
    secret_marker = "sk-adaption-never-expose-me"
    adaption_settings = Settings(
        _env_file=None,
        ai_provider="adaption",
        adaption_api_key=secret_marker,
        adaption_model="qwen3.5-397b",
    )
    health_client = TestClient(create_app(adaption_settings))
    health_resp = health_client.get("/health/connections")
    assert health_resp.status_code == 200
    assert secret_marker not in health_resp.text
    health_data = health_resp.json()
    assert health_data["aiProvider"] == "adaption"
    assert health_data["adaption"]["enabled"] is True
    assert health_data["adaption"]["configured"] is True
    assert health_data["adaption"]["model"] == "qwen3.5-397b"
    assert "Adaption" in health_data["adaption"]["externalProcessingNotice"]

    # Helper to test live /api/v1/chat/query failure modes with an indexed doc
    def _build_adaption_chat_client(custom_settings: Settings, sdk_override=None) -> TestClient:
        fake_ollama = FakeOllamaClient()
        supabase_mock = InMemorySupabaseBackend()
        mock_http_client = httpx.Client(
            base_url=custom_settings.supabase_url,
            transport=httpx.MockTransport(supabase_mock.handle),
        )
        vector_store = SupabaseVectorStore(settings=custom_settings, http_client=mock_http_client)
        app = create_app(custom_settings)
        adaption_instance = (
            AdaptionClient(custom_settings, client=sdk_override)
            if sdk_override is not None
            else None
        )
        service = RagService(
            settings=custom_settings,
            ollama=fake_ollama,  # type: ignore[arg-type]
            vector_store=vector_store,
            adaption=adaption_instance,
        )
        app.dependency_overrides[get_rag_service] = lambda: service
        tc = TestClient(app)
        up = tc.post(
            "/api/v1/documents/upload",
            data={"project": "Alpha", "department": "Engineering"},
            files={"file": ("doc.txt", b"PostgreSQL database tuning guide.", "text/plain")},
        )
        assert up.status_code == 201
        return tc

    # Missing ADAPTION_API_KEY returns 503 clearly
    missing_key_settings = Settings(
        _env_file=None,
        supabase_url="https://example.supabase.co",
        supabase_secret_key="test-secret-key",
        ai_provider="adaption",
        adaption_api_key="",
        min_similarity_score=0.25,
    )
    missing_resp = _build_adaption_chat_client(missing_key_settings).post(
        "/api/v1/chat/query",
        json={"query": "Tell me about PostgreSQL database", "externalAiConsent": True},
    )
    assert missing_resp.status_code == 503
    assert "ADAPTION_API_KEY" in missing_resp.json()["detail"]

    # Timeout returns 503 cleanly
    class TimeoutSdk:
        class _R:
            def create(self, **_kwargs):
                raise APITimeoutError(request=httpx.Request("POST", "https://api.adaption.ai/v1/responses"))

        responses = _R()

    timeout_settings = Settings(
        _env_file=None,
        supabase_url="https://example.supabase.co",
        supabase_secret_key="test-secret-key",
        ai_provider="adaption",
        adaption_api_key=secret_marker,
        min_similarity_score=0.25,
    )
    timeout_resp = _build_adaption_chat_client(timeout_settings, TimeoutSdk()).post(
        "/api/v1/chat/query",
        json={"query": "Tell me about PostgreSQL database", "externalAiConsent": True},
    )
    assert timeout_resp.status_code == 503
    assert "Timed out" in timeout_resp.json()["detail"]
    assert secret_marker not in timeout_resp.text

    # Connection error returns 503 cleanly
    class ConnErrorSdk:
        class _R:
            def create(self, **_kwargs):
                raise APIConnectionError(request=httpx.Request("POST", "https://api.adaption.ai/v1/responses"))

        responses = _R()

    conn_resp = _build_adaption_chat_client(timeout_settings, ConnErrorSdk()).post(
        "/api/v1/chat/query",
        json={"query": "Tell me about PostgreSQL database", "externalAiConsent": True},
    )
    assert conn_resp.status_code == 503
    assert "Unable to connect" in conn_resp.json()["detail"]
    assert secret_marker not in conn_resp.text
