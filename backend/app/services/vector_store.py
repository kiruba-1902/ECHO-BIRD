"""Supabase Postgres + pgvector + private Storage service for ECHO-BIRD."""

from dataclasses import dataclass, field
from typing import Any
from urllib.parse import quote

import httpx

from app.core.config import Settings
from app.schemas.documents import (
    Department,
    DocumentItem,
    DocumentType,
    VALID_DEPARTMENTS,
)
from app.services.document_parser import build_excerpt, format_relative_date
from app.services.exceptions import DocumentNotFoundError, VectorStoreError

DEFAULT_DOC_COLUMNS: set[str] = {
    "id",
    "title",
    "filename",
    "file_type",
    "category",
    "project",
    "department",
    "author",
    "uploaded_at",
    "size_bytes",
    "status",
    "chunks_count",
    "tags",
    "summary",
    "extracted_text",
    "storage_bucket",
    "storage_path",
    "metadata",
}

DEFAULT_CHUNK_COLUMNS: set[str] = {
    "document_id",
    "chunk_index",
    "content",
    "excerpt",
    "embedding",
    "filename",
    "title",
    "project",
    "department",
    "upload_date",
    "metadata",
}

DEFAULT_RPC_PARAMS: set[str] = {
    "query_embedding",
    "match_threshold",
    "match_count",
}


@dataclass
class RetrievedChunk:
    """A single semantic vector search hit returned by Supabase `match_document_chunks`."""

    chunk_id: str
    document_id: str
    filename: str
    title: str
    upload_date: str
    project: str
    department: Department
    excerpt: str
    text: str
    similarity: float
    chunk_index: int


@dataclass
class _SchemaMeta:
    """Cached PostgREST column and RPC parameter metadata."""

    doc_columns: set[str] = field(default_factory=lambda: set(DEFAULT_DOC_COLUMNS))
    chunk_columns: set[str] = field(default_factory=lambda: set(DEFAULT_CHUNK_COLUMNS))
    rpc_params: set[str] = field(default_factory=lambda: set(DEFAULT_RPC_PARAMS))


def _normalize_department(value: Any) -> Department:
    """Coerce stored metadata department into a valid `Department` literal."""
    text = str(value or "Engineering").strip()
    if text in VALID_DEPARTMENTS:
        return text  # type: ignore[return-value]
    return "Engineering"


def _normalize_doc_type(value: Any, filename: str = "") -> DocumentType:
    """Coerce stored metadata file_type (or filename extension) into `DocumentType`."""
    text = str(value or "").strip().upper()
    if text in ("PDF", "DOCX", "TXT", "CSV"):
        return text  # type: ignore[return-value]
    lower = filename.lower()
    if lower.endswith(".pdf"):
        return "PDF"
    if lower.endswith(".docx"):
        return "DOCX"
    if lower.endswith(".csv"):
        return "CSV"
    return "TXT"


def _pick_column(available: set[str], candidates: tuple[str, ...]) -> str | None:
    """Return the first candidate name present in `available`."""
    for name in candidates:
        if name in available:
            return name
    return None


def _format_pgvector(vector: list[float]) -> str:
    """Format a float embedding list into pgvector text literal `[v1,v2,...]`."""
    return "[" + ",".join(repr(float(v)) for v in vector) + "]"


class SupabaseVectorStore:
    """Manages document files, Postgres metadata, pgvector chunks, and RPC retrieval."""

    def __init__(
        self,
        settings: Settings,
        http_client: httpx.Client | None = None,
    ) -> None:
        self.supabase_url = settings.supabase_url.strip().rstrip("/")
        self.secret_key = settings.supabase_secret_key.strip()
        self.storage_bucket = settings.supabase_storage_bucket.strip() or "echo-bird-documents"
        self.documents_table = settings.supabase_documents_table.strip() or "documents"
        self.chunks_table = settings.supabase_chunks_table.strip() or "document_chunks"
        self.match_rpc = settings.supabase_match_rpc.strip() or "match_document_chunks"
        self.timeout = settings.supabase_timeout_seconds
        self.expected_embedding_dim = settings.expected_embedding_dim
        self.embed_model = settings.ollama_embed_model
        self.min_similarity_score = settings.min_similarity_score
        self._injected_client = http_client
        self._schema_cache: _SchemaMeta | None = None

    def _ensure_configured(self) -> None:
        """Fail fast with an actionable error if Supabase credentials are missing."""
        if not self.supabase_url or not self.secret_key:
            raise VectorStoreError(
                "Supabase is not configured. Set SUPABASE_URL and SUPABASE_SECRET_KEY in backend/.env."
            )

    def _auth_headers(self, extra: dict[str, str] | None = None) -> dict[str, str]:
        """Build Supabase service headers without ever exposing the key in errors/logs."""
        headers = {
            "apikey": self.secret_key,
            "Authorization": f"Bearer {self.secret_key}",
        }
        if extra:
            headers.update(extra)
        return headers

    def _request(
        self,
        method: str,
        path: str,
        *,
        headers: dict[str, str] | None = None,
        json_body: Any = None,
        content: bytes | None = None,
        params: dict[str, str] | None = None,
    ) -> httpx.Response:
        """Execute an HTTP call against Supabase REST or Storage API."""
        self._ensure_configured()
        merged_headers = self._auth_headers(headers)

        try:
            if self._injected_client is not None:
                return self._injected_client.request(
                    method,
                    path,
                    headers=merged_headers,
                    json=json_body,
                    content=content,
                    params=params,
                )
            with httpx.Client(base_url=self.supabase_url, timeout=self.timeout) as client:
                return client.request(
                    method,
                    path,
                    headers=merged_headers,
                    json=json_body,
                    content=content,
                    params=params,
                )
        except httpx.TimeoutException as exc:
            raise VectorStoreError(
                f"Timed out communicating with Supabase at {self.supabase_url}."
            ) from exc
        except httpx.RequestError as exc:
            raise VectorStoreError(
                f"Unable to connect to Supabase at {self.supabase_url}: {exc.__class__.__name__}."
            ) from exc

    @staticmethod
    def _extract_error_detail(response: httpx.Response) -> str:
        """Safely extract Supabase error message without leaking sensitive headers."""
        try:
            payload = response.json()
            if isinstance(payload, dict):
                for key in ("message", "error_description", "error", "hint", "details"):
                    if payload.get(key):
                        return str(payload[key])
        except Exception:
            pass
        text = response.text.strip()
        return text[:300] if text else f"HTTP {response.status_code}"

    def _get_schema(self) -> _SchemaMeta:
        """Introspect PostgREST OpenAPI spec once to adapt to exact SQL column/RPC names."""
        if self._schema_cache is not None:
            return self._schema_cache

        meta = _SchemaMeta()
        try:
            resp = self._request(
                "GET",
                "/rest/v1/",
                headers={"Accept": "application/openapi+json"},
            )
            if resp.status_code == 200:
                spec = resp.json()
                definitions = spec.get("definitions") or {}
                if isinstance(definitions, dict):
                    doc_def = definitions.get(self.documents_table)
                    if isinstance(doc_def, dict) and isinstance(doc_def.get("properties"), dict):
                        meta.doc_columns = set(doc_def["properties"].keys())

                    chunk_def = definitions.get(self.chunks_table)
                    if isinstance(chunk_def, dict) and isinstance(chunk_def.get("properties"), dict):
                        meta.chunk_columns = set(chunk_def["properties"].keys())

                paths = spec.get("paths") or {}
                rpc_path = paths.get(f"/rpc/{self.match_rpc}")
                if isinstance(rpc_path, dict):
                    post_op = rpc_path.get("post") or {}
                    params = post_op.get("parameters") or []
                    discovered_params: set[str] = set()
                    for param in params:
                        if not isinstance(param, dict):
                            continue
                        if param.get("in") == "body":
                            schema = param.get("schema") or {}
                            props = schema.get("properties")
                            if isinstance(props, dict):
                                discovered_params.update(props.keys())
                            elif isinstance(schema.get("$ref"), str):
                                ref_name = schema["$ref"].split("/")[-1]
                                ref_def = definitions.get(ref_name) or {}
                                if isinstance(ref_def.get("properties"), dict):
                                    discovered_params.update(ref_def["properties"].keys())
                        elif param.get("name"):
                            discovered_params.add(str(param["name"]))
                    if discovered_params:
                        meta.rpc_params = discovered_params
        except Exception:
            # Fall back cleanly to canonical schema names if OpenAPI is disabled.
            pass

        self._schema_cache = meta
        return meta

    def _validate_embeddings(self, embeddings: list[list[float]]) -> None:
        """Ensure embeddings match the configured 768-dim pgvector column."""
        for vec in embeddings:
            if len(vec) != self.expected_embedding_dim:
                raise VectorStoreError(
                    f"Expected {self.expected_embedding_dim}-dimension embeddings "
                    f"(from '{self.embed_model}'), but got {len(vec)} dimensions."
                )

    def upload_original_file(
        self,
        *,
        storage_path: str,
        content: bytes,
        content_type: str,
    ) -> str:
        """Upload the original file bytes to the private Supabase Storage bucket."""
        encoded_bucket = quote(self.storage_bucket, safe="")
        encoded_path = quote(storage_path.lstrip("/"), safe="/")
        resp = self._request(
            "POST",
            f"/storage/v1/object/{encoded_bucket}/{encoded_path}",
            headers={
                "Content-Type": content_type or "application/octet-stream",
                "x-upsert": "true",
            },
            content=content,
        )
        if resp.status_code >= 400:
            detail = self._extract_error_detail(resp)
            raise VectorStoreError(
                f"Failed to upload original file to Supabase bucket '{self.storage_bucket}': {detail}"
            )
        return storage_path

    def delete_original_file(
        self,
        *,
        document_id: str,
        storage_path: str | None = None,
    ) -> None:
        """Delete the stored original file(s) from the private Supabase Storage bucket."""
        encoded_bucket = quote(self.storage_bucket, safe="")
        prefixes: list[str] = []
        if storage_path:
            prefixes.append(storage_path.lstrip("/"))
        else:
            list_resp = self._request(
                "POST",
                f"/storage/v1/object/list/{encoded_bucket}",
                headers={"Content-Type": "application/json"},
                json_body={"prefix": f"{document_id}/", "limit": 100},
            )
            if list_resp.status_code == 200:
                entries = list_resp.json()
                if isinstance(entries, list):
                    for item in entries:
                        if isinstance(item, dict) and item.get("name"):
                            prefixes.append(f"{document_id}/{item['name']}")

        if not prefixes:
            return

        del_resp = self._request(
            "DELETE",
            f"/storage/v1/object/{encoded_bucket}",
            headers={"Content-Type": "application/json"},
            json_body={"prefixes": prefixes},
        )
        if del_resp.status_code >= 400 and del_resp.status_code != 404:
            for path in prefixes:
                encoded_path = quote(path, safe="/")
                self._request("DELETE", f"/storage/v1/object/{encoded_bucket}/{encoded_path}")

    def count_chunks(self, user_id: str | None = None) -> int:
        """Return total indexed chunks in `public.document_chunks` (scoped to `user_id` when set)."""
        schema = self._get_schema()
        count_col = _pick_column(schema.chunk_columns, ("id", "chunk_id", "document_id")) or "document_id"
        params: dict[str, str] = {"select": count_col, "limit": "1"}
        if user_id and "user_id" in schema.chunk_columns:
            params["user_id"] = f"eq.{user_id}"
        resp = self._request(
            "GET",
            f"/rest/v1/{self.chunks_table}",
            headers={"Prefer": "count=exact"},
            params=params,
        )
        if resp.status_code >= 400:
            detail = self._extract_error_detail(resp)
            raise VectorStoreError(f"Failed to count chunks in Supabase: {detail}")

        content_range = resp.headers.get("content-range", "")
        if "/" in content_range:
            total_part = content_range.split("/")[-1].strip()
            if total_part.isdigit():
                return int(total_part)
        rows = resp.json()
        return len(rows) if isinstance(rows, list) else 0

    def add_document_chunks(
        self,
        *,
        document_id: str,
        filename: str,
        title: str,
        upload_date: str,
        project: str,
        department: Department,
        file_type: DocumentType,
        size_bytes: int,
        author: str,
        summary: str,
        extracted_text: str,
        tags: list[str],
        storage_path: str,
        chunks: list[str],
        embeddings: list[list[float]],
        user_id: str | None = None,
    ) -> None:
        """Insert document metadata into `public.documents` and vectors into `public.document_chunks`."""
        if len(chunks) != len(embeddings) or not chunks:
            raise VectorStoreError("Chunks and embeddings must be non-empty and equal length.")

        self._validate_embeddings(embeddings)
        schema = self._get_schema()

        doc_payload: dict[str, Any] = {}
        doc_cols = schema.doc_columns
        extra_doc_meta = {
            "title": title,
            "filename": filename,
            "file_type": file_type,
            "category": "Uploaded Source",
            "project": project,
            "department": department,
            "author": author,
            "upload_date": upload_date,
            "size_bytes": int(size_bytes),
            "status": "Indexed",
            "chunks_count": len(chunks),
            "tags": tags,
            "summary": summary,
            "storage_bucket": self.storage_bucket,
            "storage_path": storage_path,
        }

        doc_id_col = _pick_column(doc_cols, ("id", "document_id")) or "id"
        if doc_id_col in doc_cols:
            doc_payload[doc_id_col] = document_id
        if user_id and "user_id" in doc_cols:
            doc_payload["user_id"] = user_id
        if "title" in doc_cols:
            doc_payload["title"] = title
        if col := _pick_column(doc_cols, ("filename", "file_name", "name")):
            doc_payload[col] = filename
        if col := _pick_column(doc_cols, ("file_type", "type", "doc_type", "document_type")):
            doc_payload[col] = file_type
        if "category" in doc_cols:
            doc_payload["category"] = "Uploaded Source"
        if "project" in doc_cols:
            doc_payload["project"] = project
        if "department" in doc_cols:
            doc_payload["department"] = department
        if "author" in doc_cols:
            doc_payload["author"] = author
        if col := _pick_column(doc_cols, ("uploaded_at", "upload_date", "created_at")):
            doc_payload[col] = upload_date
        if col := _pick_column(doc_cols, ("size_bytes", "file_size")):
            doc_payload[col] = int(size_bytes)
        if "status" in doc_cols:
            doc_payload["status"] = "Indexed"
        if col := _pick_column(doc_cols, ("chunks_count", "chunk_count")):
            doc_payload[col] = len(chunks)
        if "tags" in doc_cols:
            doc_payload["tags"] = tags
        if "summary" in doc_cols:
            doc_payload["summary"] = summary
        if "extracted_text" in doc_cols:
            doc_payload["extracted_text"] = extracted_text[:12000]
        if col := _pick_column(doc_cols, ("storage_bucket", "bucket_name", "bucket")):
            doc_payload[col] = self.storage_bucket
        if col := _pick_column(doc_cols, ("storage_path", "file_path", "object_path", "bucket_path")):
            doc_payload[col] = storage_path
        if "metadata" in doc_cols:
            doc_payload["metadata"] = extra_doc_meta

        doc_resp = self._request(
            "POST",
            f"/rest/v1/{self.documents_table}",
            headers={"Content-Type": "application/json", "Prefer": "return=minimal"},
            json_body=doc_payload,
        )
        if doc_resp.status_code >= 400:
            detail = self._extract_error_detail(doc_resp)
            raise VectorStoreError(
                f"Failed to insert document metadata into '{self.documents_table}': {detail}"
            )

        chunk_cols = schema.chunk_columns
        chunk_text_col = _pick_column(chunk_cols, ("content", "chunk_text", "text")) or "content"
        chunk_filename_col = _pick_column(chunk_cols, ("filename", "file_name"))
        chunk_date_col = _pick_column(chunk_cols, ("upload_date", "uploaded_at", "created_at"))
        chunk_storage_col = _pick_column(chunk_cols, ("storage_path", "file_path", "object_path"))

        chunk_rows: list[dict[str, Any]] = []
        for idx, (chunk, embedding) in enumerate(zip(chunks, embeddings)):
            excerpt = build_excerpt(chunk)
            row: dict[str, Any] = {
                "document_id": document_id,
                chunk_text_col: chunk,
                "embedding": _format_pgvector(embedding),
            }
            if "chunk_index" in chunk_cols:
                row["chunk_index"] = idx
            if "embedding_model" in chunk_cols:
                row["embedding_model"] = self.embed_model
            if user_id and "user_id" in chunk_cols:
                row["user_id"] = user_id
            if "excerpt" in chunk_cols:
                row["excerpt"] = excerpt
            if chunk_filename_col:
                row[chunk_filename_col] = filename
            if "title" in chunk_cols:
                row["title"] = title
            if "project" in chunk_cols:
                row["project"] = project
            if "department" in chunk_cols:
                row["department"] = department
            if chunk_date_col:
                row[chunk_date_col] = upload_date
            if chunk_storage_col:
                row[chunk_storage_col] = storage_path
            if "metadata" in chunk_cols:
                row["metadata"] = {
                    "document_id": document_id,
                    "filename": filename,
                    "title": title,
                    "upload_date": upload_date,
                    "project": project,
                    "department": department,
                    "excerpt": excerpt,
                    "chunk_index": idx,
                    "storage_bucket": self.storage_bucket,
                    "storage_path": storage_path,
                }
            chunk_rows.append(row)

        chunk_resp = self._request(
            "POST",
            f"/rest/v1/{self.chunks_table}",
            headers={"Content-Type": "application/json", "Prefer": "return=minimal"},
            json_body=chunk_rows,
        )
        if chunk_resp.status_code >= 400:
            # Roll back metadata row in public.documents if chunk insertion fails.
            self._request(
                "DELETE",
                f"/rest/v1/{self.documents_table}",
                params={doc_id_col: f"eq.{document_id}"},
            )
            detail = self._extract_error_detail(chunk_resp)
            raise VectorStoreError(
                f"Failed to insert chunks into '{self.chunks_table}': {detail}"
            )

    def query_chunks(
        self,
        query_embedding: list[float],
        top_k: int = 5,
        user_id: str | None = None,
    ) -> list[RetrievedChunk]:
        """Call Supabase `match_document_chunks` RPC and enrich source citation metadata."""
        self._validate_embeddings([query_embedding])
        schema = self._get_schema()
        rpc_params = schema.rpc_params

        emb_param = (
            _pick_column(rpc_params, ("query_embedding", "embedding", "p_query_embedding", "query_vector"))
            or "query_embedding"
        )
        count_param = (
            _pick_column(rpc_params, ("match_count", "top_k", "limit_count", "p_match_count", "count"))
            or "match_count"
        )
        threshold_param = _pick_column(
            rpc_params,
            ("match_threshold", "min_similarity", "similarity_threshold", "threshold", "p_match_threshold"),
        )
        user_param = _pick_column(
            rpc_params,
            ("filter_user_id", "p_user_id", "user_id"),
        )

        rpc_body: dict[str, Any] = {
            emb_param: _format_pgvector(query_embedding),
            count_param: max(1, int(top_k)),
        }
        if threshold_param:
            rpc_body[threshold_param] = float(self.min_similarity_score)
        if user_param:
            rpc_body[user_param] = user_id

        resp = self._request(
            "POST",
            f"/rest/v1/rpc/{self.match_rpc}",
            headers={"Content-Type": "application/json"},
            json_body=rpc_body,
        )
        if resp.status_code >= 400:
            detail = self._extract_error_detail(resp)
            raise VectorStoreError(
                f"Failed to call Supabase RPC '{self.match_rpc}': {detail}"
            )

        rows = resp.json()
        if not isinstance(rows, list) or not rows:
            return []

        doc_ids = {
            str(r.get("document_id") or (r.get("metadata") or {}).get("document_id") or "").strip()
            for r in rows
            if isinstance(r, dict)
        }
        doc_ids.discard("")
        docs_by_id = self._fetch_documents_by_ids(list(doc_ids)) if doc_ids else {}

        hits: list[RetrievedChunk] = []
        for idx, row in enumerate(rows):
            if not isinstance(row, dict):
                continue
            meta = row.get("metadata") if isinstance(row.get("metadata"), dict) else {}
            doc_id = str(row.get("document_id") or meta.get("document_id") or "").strip()
            doc_row = docs_by_id.get(doc_id, {})
            if user_id and "user_id" in schema.doc_columns:
                if not doc_row or str(doc_row.get("user_id") or "") != user_id:
                    continue
            doc_meta = (
                doc_row.get("metadata") if isinstance(doc_row.get("metadata"), dict) else {}
            )

            text = str(
                row.get("content")
                or row.get("chunk_text")
                or row.get("text")
                or ""
            )
            filename = str(
                row.get("filename")
                or row.get("file_name")
                or meta.get("filename")
                or meta.get("file_name")
                or doc_row.get("filename")
                or doc_row.get("file_name")
                or doc_meta.get("filename")
                or "Unknown file"
            )
            title = str(
                row.get("title")
                or meta.get("title")
                or doc_row.get("title")
                or doc_meta.get("title")
                or filename
            )
            upload_date = str(
                row.get("upload_date")
                or row.get("uploaded_at")
                or row.get("created_at")
                or meta.get("upload_date")
                or doc_row.get("uploaded_at")
                or doc_row.get("upload_date")
                or doc_row.get("created_at")
                or doc_meta.get("upload_date")
                or ""
            )
            project = str(
                row.get("project")
                or meta.get("project")
                or doc_row.get("project")
                or doc_meta.get("project")
                or "General"
            )
            department = _normalize_department(
                row.get("department")
                or meta.get("department")
                or doc_row.get("department")
                or doc_meta.get("department")
            )
            excerpt = str(
                row.get("excerpt")
                or meta.get("excerpt")
                or build_excerpt(text)
            )
            raw_similarity = row.get("similarity")
            if raw_similarity is None:
                if row.get("score") is not None:
                    raw_similarity = row.get("score")
                elif row.get("distance") is not None:
                    raw_similarity = 1.0 - float(row["distance"])
                else:
                    raw_similarity = 0.0
            similarity = max(0.0, min(1.0, float(raw_similarity)))
            chunk_index = int(row.get("chunk_index") or meta.get("chunk_index") or idx)
            chunk_id = str(row.get("id") or f"{doc_id}::chunk::{chunk_index}")

            hits.append(
                RetrievedChunk(
                    chunk_id=chunk_id,
                    document_id=doc_id,
                    filename=filename,
                    title=title,
                    upload_date=upload_date,
                    project=project,
                    department=department,
                    excerpt=excerpt,
                    text=text,
                    similarity=similarity,
                    chunk_index=chunk_index,
                )
            )
        return hits

    def _fetch_documents_by_ids(self, doc_ids: list[str]) -> dict[str, dict[str, Any]]:
        """Batch-fetch document metadata rows for citation enrichment."""
        if not doc_ids:
            return {}
        schema = self._get_schema()
        doc_id_col = _pick_column(schema.doc_columns, ("id", "document_id")) or "id"
        joined = ",".join(doc_ids)
        resp = self._request(
            "GET",
            f"/rest/v1/{self.documents_table}",
            params={"select": "*", doc_id_col: f"in.({joined})"},
        )
        if resp.status_code >= 400:
            return {}
        rows = resp.json()
        if not isinstance(rows, list):
            return {}
        return {
            str(r.get(doc_id_col) or r.get("id")): r
            for r in rows
            if isinstance(r, dict) and (r.get(doc_id_col) or r.get("id"))
        }

    def list_documents(self, user_id: str | None = None) -> list[DocumentItem]:
        """List indexed documents stored in `public.documents`."""
        schema = self._get_schema()
        date_col = _pick_column(
            schema.doc_columns, ("uploaded_at", "upload_date", "created_at")
        )
        params: dict[str, str] = {"select": "*"}
        if date_col:
            params["order"] = f"{date_col}.desc"
        if user_id and "user_id" in schema.doc_columns:
            params["user_id"] = f"eq.{user_id}"

        resp = self._request(
            "GET",
            f"/rest/v1/{self.documents_table}",
            params=params,
        )
        if resp.status_code >= 400:
            detail = self._extract_error_detail(resp)
            raise VectorStoreError(
                f"Failed to list documents from '{self.documents_table}': {detail}"
            )

        rows = resp.json()
        if not isinstance(rows, list) or not rows:
            return []

        doc_id_col = _pick_column(schema.doc_columns, ("id", "document_id")) or "id"
        needs_chunk_preview = any(
            isinstance(r, dict) and not r.get("extracted_text")
            for r in rows
        )
        chunks_by_doc: dict[str, list[str]] = {}
        if needs_chunk_preview:
            doc_ids = [
                str(r.get(doc_id_col) or r.get("id"))
                for r in rows
                if isinstance(r, dict) and (r.get(doc_id_col) or r.get("id"))
            ]
            chunks_by_doc = self._fetch_chunk_texts_by_doc_ids(doc_ids, schema)

        items: list[DocumentItem] = []
        for row in rows:
            if not isinstance(row, dict):
                continue
            doc_id = str(row.get(doc_id_col) or row.get("id") or "")
            if not doc_id:
                continue
            meta = row.get("metadata") if isinstance(row.get("metadata"), dict) else {}

            filename = str(
                row.get("filename")
                or row.get("file_name")
                or row.get("name")
                or meta.get("filename")
                or "unknown"
            )
            title = str(row.get("title") or meta.get("title") or filename)
            upload_date = str(
                row.get("uploaded_at")
                or row.get("upload_date")
                or row.get("created_at")
                or meta.get("upload_date")
                or ""
            )
            doc_chunks = chunks_by_doc.get(doc_id, [])
            extracted_text = str(
                row.get("extracted_text") or "\n\n".join(doc_chunks)
            )
            if len(extracted_text) > 12000:
                extracted_text = extracted_text[:12000] + "\n\n[...truncated preview...]"

            raw_tags = row.get("tags") if row.get("tags") is not None else meta.get("tags")
            if isinstance(raw_tags, list):
                tags = [str(t).strip() for t in raw_tags if str(t).strip()]
            elif isinstance(raw_tags, str):
                tags = [t.strip() for t in raw_tags.split(",") if t.strip()]
            else:
                tags = []

            chunks_count = int(
                row.get("chunks_count")
                or row.get("chunk_count")
                or meta.get("chunks_count")
                or len(doc_chunks)
            )

            items.append(
                DocumentItem(
                    id=doc_id,
                    title=title,
                    fileName=filename,
                    type=_normalize_doc_type(
                        row.get("file_type")
                        or row.get("type")
                        or row.get("doc_type")
                        or meta.get("file_type"),
                        filename=filename,
                    ),
                    category=str(row.get("category") or meta.get("category") or "Uploaded Source"),
                    project=str(row.get("project") or meta.get("project") or "General"),
                    department=_normalize_department(
                        row.get("department") or meta.get("department")
                    ),
                    author=str(row.get("author") or meta.get("author") or "Workspace Member"),
                    uploadedAt=upload_date[:10] if upload_date else "",
                    relativeDate=format_relative_date(upload_date),
                    sizeBytes=int(row.get("size_bytes") or row.get("file_size") or meta.get("size_bytes") or 0),
                    status="Indexed",
                    chunksCount=chunks_count,
                    connectionsCount=0,
                    tags=tags,
                    summary=str(
                        row.get("summary")
                        or meta.get("summary")
                        or build_excerpt(extracted_text, max_length=240)
                    ),
                    extractedText=extracted_text,
                    accessCount=0,
                )
            )
        return items

    def _fetch_chunk_texts_by_doc_ids(
        self, doc_ids: list[str], schema: _SchemaMeta
    ) -> dict[str, list[str]]:
        """Fetch chunk text snippets grouped by document_id when `documents` lacks extracted_text."""
        if not doc_ids:
            return {}
        text_col = _pick_column(schema.chunk_columns, ("content", "chunk_text", "text")) or "content"
        select_cols = ["document_id", text_col]
        if "chunk_index" in schema.chunk_columns:
            select_cols.append("chunk_index")

        params: dict[str, str] = {
            "select": ",".join(select_cols),
            "document_id": f"in.({','.join(doc_ids)})",
        }
        if "chunk_index" in schema.chunk_columns:
            params["order"] = "chunk_index.asc"

        resp = self._request(
            "GET",
            f"/rest/v1/{self.chunks_table}",
            params=params,
        )
        if resp.status_code >= 400:
            return {}
        rows = resp.json()
        if not isinstance(rows, list):
            return {}

        grouped: dict[str, list[str]] = {}
        for row in rows:
            if not isinstance(row, dict):
                continue
            doc_id = str(row.get("document_id") or "")
            text = str(row.get(text_col) or "")
            if doc_id and text:
                grouped.setdefault(doc_id, []).append(text)
        return grouped

    def delete_document(self, document_id: str, user_id: str | None = None) -> None:
        """Delete a document's chunks, Postgres row, and private Storage file."""
        schema = self._get_schema()
        doc_id_col = _pick_column(schema.doc_columns, ("id", "document_id")) or "id"
        params: dict[str, str] = {"select": "*", doc_id_col: f"eq.{document_id}"}
        if user_id and "user_id" in schema.doc_columns:
            params["user_id"] = f"eq.{user_id}"
        lookup = self._request(
            "GET",
            f"/rest/v1/{self.documents_table}",
            params=params,
        )
        if lookup.status_code >= 400:
            detail = self._extract_error_detail(lookup)
            raise VectorStoreError(
                f"Failed to look up document '{document_id}': {detail}"
            )

        rows = lookup.json()
        if not isinstance(rows, list) or not rows:
            raise DocumentNotFoundError(
                f"Document '{document_id}' was not found in the index."
            )

        doc_row = rows[0] if isinstance(rows[0], dict) else {}
        doc_meta = (
            doc_row.get("metadata") if isinstance(doc_row.get("metadata"), dict) else {}
        )
        storage_path = (
            doc_row.get("storage_path")
            or doc_row.get("file_path")
            or doc_row.get("object_path")
            or doc_meta.get("storage_path")
        )

        # Delete chunks first (safe even if FK has ON DELETE CASCADE).
        del_chunk_params: dict[str, str] = {"document_id": f"eq.{document_id}"}
        if user_id and "user_id" in schema.chunk_columns:
            del_chunk_params["user_id"] = f"eq.{user_id}"
        del_chunks = self._request(
            "DELETE",
            f"/rest/v1/{self.chunks_table}",
            params=del_chunk_params,
        )
        if del_chunks.status_code >= 400:
            detail = self._extract_error_detail(del_chunks)
            raise VectorStoreError(
                f"Failed to delete chunks for document '{document_id}': {detail}"
            )

        del_doc_params: dict[str, str] = {doc_id_col: f"eq.{document_id}"}
        if user_id and "user_id" in schema.doc_columns:
            del_doc_params["user_id"] = f"eq.{user_id}"
        del_doc = self._request(
            "DELETE",
            f"/rest/v1/{self.documents_table}",
            params=del_doc_params,
        )
        if del_doc.status_code >= 400:
            detail = self._extract_error_detail(del_doc)
            raise VectorStoreError(
                f"Failed to delete document '{document_id}': {detail}"
            )

        self.delete_original_file(
            document_id=document_id,
            storage_path=str(storage_path) if storage_path else None,
        )
