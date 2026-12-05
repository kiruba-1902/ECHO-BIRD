"""Core RAG service orchestrating document ingestion, QA, and forgotten-knowledge discovery."""

import json
import re
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

from app.core.config import Settings
from app.schemas.chat import (
    ChatHistoryMessage,
    ChatQueryResponse,
    CitationSourceSchema,
)
from app.schemas.documents import (
    Department,
    DocumentItem,
    VALID_DEPARTMENTS,
)
from app.schemas.forgotten_knowledge import (
    DiscoveryCategory,
    ForgottenDiscoverySchema,
    ForgottenKnowledgeResponse,
    ImpactLevel,
)
from app.services.adaption_client import AdaptionClient
from app.services.document_parser import (
    build_excerpt,
    chunk_text,
    extract_document_text,
    format_relative_date,
)
from app.services.exceptions import (
    AIProviderError,
    AuthenticationError,
    DocumentValidationError,
    OllamaUnavailableError,
)
from app.services.ollama_client import OllamaClient
from app.services.vector_store import RetrievedChunk, SupabaseVectorStore

VALID_DISCOVERY_CATEGORIES: tuple[DiscoveryCategory, ...] = (
    "Similar Historical Problems",
    "Forgotten Decisions",
    "Unused Knowledge",
    "Repeated Organizational Challenges",
    "Recommended Historical Solutions",
)

VALID_IMPACT_LEVELS: tuple[ImpactLevel, ...] = ("Critical", "High", "Medium")


def _safe_filename(filename: str) -> str:
    """Sanitize an uploaded filename to a safe basename."""
    base = Path(filename or "document.txt").name
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", base).strip("._")
    return cleaned or "document.txt"


def _validate_department(department: str) -> Department:
    """Validate and normalize the incoming department string."""
    cleaned = (department or "").strip()
    if cleaned not in VALID_DEPARTMENTS:
        allowed = ", ".join(VALID_DEPARTMENTS)
        raise DocumentValidationError(
            f"Invalid department '{cleaned}'. Allowed values: {allowed}."
        )
    return cleaned  # type: ignore[return-value]


def _deduplicate_by_document(
    hits: list[RetrievedChunk], limit: int
) -> list[RetrievedChunk]:
    """Keep the highest-similarity chunk per document, preserving rank order."""
    seen: set[str] = set()
    unique: list[RetrievedChunk] = []
    for hit in hits:
        doc_key = hit.document_id or hit.filename
        if doc_key in seen:
            continue
        seen.add(doc_key)
        unique.append(hit)
        if len(unique) >= limit:
            break
    return unique


CONTENT_TYPE_BY_DOC_TYPE = {
    "PDF": "application/pdf",
    "DOCX": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "TXT": "text/plain; charset=utf-8",
    "CSV": "text/csv; charset=utf-8",
}


class RagService:
    """Application service coordinating Supabase pgvector retrieval and AI generation."""

    def __init__(
        self,
        settings: Settings,
        ollama: OllamaClient | None = None,
        vector_store: SupabaseVectorStore | None = None,
        adaption: AdaptionClient | None = None,
    ) -> None:
        self.settings = settings
        self.ollama = ollama or OllamaClient(settings)
        self.vector_store = vector_store or SupabaseVectorStore(settings)
        self.adaption = adaption

    def _resolve_owner_id(self, user_id: str | None) -> str | None:
        """Enforce authenticated user ownership whenever `REQUIRE_AUTH=true`."""
        clean_uid = (user_id or "").strip() or None
        if self.settings.require_auth and not clean_uid:
            raise AuthenticationError("Authenticated user identity is required.")
        return clean_uid

    def _require_external_ai_consent(self, external_ai_consent: bool) -> None:
        """Block sending document excerpts to Adaption without explicit user confirmation."""
        if self.settings.ai_provider == "adaption" and not external_ai_consent:
            raise DocumentValidationError(
                "Explicit user confirmation is required before sending document content to external Adaption AI."
            )

    def _generate_chat_completion(
        self,
        messages: list[dict[str, str]],
        *,
        format_json: bool = False,
    ) -> str:
        """Dispatch retrieved-context generation to the configured AI provider."""
        if self.settings.ai_provider == "adaption":
            provider = self.adaption or AdaptionClient(self.settings)
            return provider.chat(messages, format_json=format_json)
        return self.ollama.chat(messages, format_json=format_json)

    def ingest_document(
        self,
        *,
        filename: str,
        content: bytes,
        project: str,
        department: str,
        title: str | None = None,
        author: str | None = None,
        user_id: str | None = None,
    ) -> DocumentItem:
        """Validate, parse, chunk, embed, and persist an uploaded document."""
        owner_id = self._resolve_owner_id(user_id)
        clean_project = (project or "").strip()
        if not clean_project:
            raise DocumentValidationError("Project name is required.")

        valid_dept = _validate_department(department)
        doc_type, extracted_text = extract_document_text(
            filename=filename,
            content=content,
            max_size_mb=self.settings.max_upload_size_mb,
        )

        chunks = chunk_text(
            extracted_text,
            chunk_size=self.settings.chunk_size,
            chunk_overlap=self.settings.chunk_overlap,
        )
        if not chunks:
            raise DocumentValidationError(
                "Could not produce searchable text chunks from the uploaded file."
            )

        # Generate embeddings before storing anything so failed Ollama calls
        # never leave partial or falsely "Indexed" documents behind.
        embeddings = self.ollama.embed_texts(chunks)

        document_id = str(uuid4())
        upload_iso = datetime.now(timezone.utc).isoformat()
        base_filename = Path(filename).name
        safe_name = _safe_filename(base_filename)
        storage_path = (
            f"{owner_id}/{document_id}/{safe_name}"
            if owner_id
            else f"{document_id}/{safe_name}"
        )
        clean_title = (
            (title or "").strip()
            or Path(base_filename).stem.replace("-", " ").replace("_", " ").strip()
            or base_filename
        )
        clean_author = (author or "").strip() or "Workspace Member"
        summary = build_excerpt(extracted_text, max_length=240)
        tags = [
            clean_project.replace(" ", ""),
            doc_type,
            valid_dept,
        ]
        preview_text = (
            extracted_text[:12000] + "\n\n[...truncated preview...]"
            if len(extracted_text) > 12000
            else extracted_text
        )

        self.vector_store.upload_original_file(
            storage_path=storage_path,
            content=content,
            content_type=CONTENT_TYPE_BY_DOC_TYPE.get(doc_type, "application/octet-stream"),
        )

        try:
            self.vector_store.add_document_chunks(
                document_id=document_id,
                filename=base_filename,
                title=clean_title,
                upload_date=upload_iso,
                project=clean_project,
                department=valid_dept,
                file_type=doc_type,
                size_bytes=len(content),
                author=clean_author,
                summary=summary,
                extracted_text=preview_text,
                tags=tags,
                storage_path=storage_path,
                chunks=chunks,
                embeddings=embeddings,
                user_id=owner_id,
            )
        except Exception:
            # Roll back uploaded storage object if Postgres metadata/chunk insert fails.
            try:
                self.vector_store.delete_original_file(
                    document_id=document_id,
                    storage_path=storage_path,
                )
            except Exception:
                pass
            raise

        return DocumentItem(
            id=document_id,
            title=clean_title,
            fileName=base_filename,
            type=doc_type,
            category="Uploaded Source",
            project=clean_project,
            department=valid_dept,
            author=clean_author,
            uploadedAt=upload_iso[:10],
            relativeDate="Just now",
            sizeBytes=len(content),
            status="Indexed",
            chunksCount=len(chunks),
            connectionsCount=0,
            tags=tags,
            summary=summary,
            extractedText=preview_text,
            accessCount=0,
        )

    def list_documents(self, user_id: str | None = None) -> list[DocumentItem]:
        """Return all indexed documents from Supabase Postgres."""
        owner_id = self._resolve_owner_id(user_id)
        return self.vector_store.list_documents(user_id=owner_id)

    def delete_document(self, document_id: str, user_id: str | None = None) -> None:
        """Delete a document's chunks, Postgres record, and stored Supabase file."""
        owner_id = self._resolve_owner_id(user_id)
        self.vector_store.delete_document(document_id, user_id=owner_id)

    def answer_question(
        self,
        *,
        query: str,
        history: list[ChatHistoryMessage] | None = None,
        top_k: int = 5,
        user_id: str | None = None,
        external_ai_consent: bool = False,
    ) -> ChatQueryResponse:
        """Retrieve relevant Supabase pgvector chunks and generate a grounded answer."""
        owner_id = self._resolve_owner_id(user_id)
        clean_query = (query or "").strip()
        if not clean_query:
            raise DocumentValidationError("Question cannot be empty.")
        self._require_external_ai_consent(external_ai_consent)

        if self.vector_store.count_chunks(user_id=owner_id) == 0:
            return ChatQueryResponse(
                id=f"msg-{uuid4().hex[:12]}",
                role="assistant",
                content=(
                    "No indexed documents were found in Eco Bird yet. "
                    "Upload PDF, DOCX, TXT, or CSV files in Document Management first "
                    "so I can answer using verified organizational sources."
                ),
                timestamp="Just now",
                sources=[],
                followUps=[],
                confidence=None,
                isSimulated=False,
            )

        prior_messages = history or []
        retrieval_query = clean_query
        if prior_messages and len(clean_query.split()) <= 8:
            last_user = next(
                (m.content.strip() for m in reversed(prior_messages) if m.role == "user"),
                "",
            )
            if last_user and last_user.lower() != clean_query.lower():
                retrieval_query = f"{last_user}\n{clean_query}"

        query_embedding = self.ollama.embed_texts([retrieval_query])[0]
        raw_hits = self.vector_store.query_chunks(
            query_embedding=query_embedding,
            top_k=max(top_k * 3, 8),
            user_id=owner_id,
        )
        deduped_hits = _deduplicate_by_document(raw_hits, limit=top_k)
        strong_hits = [
            hit
            for hit in deduped_hits
            if hit.similarity >= self.settings.min_similarity_score
        ]

        if not strong_hits:
            return ChatQueryResponse(
                id=f"msg-{uuid4().hex[:12]}",
                role="assistant",
                content=(
                    "I could not find a strong match for your question in the currently "
                    "indexed documents. Try rephrasing with more specific project or "
                    "technical terms, or upload relevant documentation first."
                ),
                timestamp="Just now",
                sources=[],
                followUps=[],
                confidence=None,
                isSimulated=False,
            )

        context_blocks = []
        for idx, hit in enumerate(strong_hits, start=1):
            date_label = hit.upload_date[:10] if hit.upload_date else "Unknown date"
            context_blocks.append(
                f"[{idx}] Document: {hit.title} (File: {hit.filename}, "
                f"Project: {hit.project}, Department: {hit.department}, "
                f"Date: {date_label}, Similarity: {round(hit.similarity * 100)}%)\n"
                f"Excerpt:\n{hit.text}"
            )

        system_prompt = (
            "You are Eco Bird, an organizational memory assistant. "
            "Answer the user's question ONLY using the provided numbered document excerpts. "
            "Do not use outside knowledge or invent facts, people, metrics, or decisions. "
            "Cite supporting sources inline using [1], [2], etc. matching the excerpt numbers. "
            "If the provided excerpts do not contain enough information to answer the question, "
            "explicitly say that the indexed documents do not contain a strong enough answer."
        )

        llm_messages: list[dict[str, str]] = [
            {"role": "system", "content": system_prompt},
        ]
        for msg in prior_messages[-6:]:
            content = msg.content.strip()
            if content:
                llm_messages.append({"role": msg.role, "content": content})

        user_prompt = (
            "Indexed Organizational Excerpts:\n\n"
            + "\n\n---\n\n".join(context_blocks)
            + f"\n\nUser Question: {clean_query}"
        )
        llm_messages.append({"role": "user", "content": user_prompt})

        answer_text = self._generate_chat_completion(llm_messages)

        sources = [
            CitationSourceSchema(
                id=f"src-{hit.document_id}-{hit.chunk_index}",
                documentId=hit.document_id,
                title=hit.title,
                fileName=hit.filename,
                dateLabel=format_relative_date(hit.upload_date),
                relevance=max(1, min(100, round(hit.similarity * 100))),
                excerpt=hit.excerpt,
                project=hit.project,
                department=hit.department,
            )
            for hit in strong_hits
        ]

        top_confidence = max(1, min(99, round(strong_hits[0].similarity * 100)))
        follow_ups = [
            f"Summarize the key takeaways from {strong_hits[0].title}",
            f"What other details are documented for {strong_hits[0].project}?",
        ]
        if len(strong_hits) > 1:
            follow_ups.append(
                f"How does {strong_hits[0].title} relate to {strong_hits[1].title}?"
            )

        return ChatQueryResponse(
            id=f"msg-{uuid4().hex[:12]}",
            role="assistant",
            content=answer_text,
            timestamp="Just now",
            sources=sources,
            followUps=follow_ups,
            confidence=top_confidence,
            isSimulated=False,
        )

    def discover_forgotten_knowledge(
        self,
        *,
        problem: str,
        top_k: int = 5,
        user_id: str | None = None,
        external_ai_consent: bool = False,
    ) -> ForgottenKnowledgeResponse:
        """Retrieve historical document chunks matching a current problem."""
        owner_id = self._resolve_owner_id(user_id)
        clean_problem = (problem or "").strip()
        if not clean_problem:
            raise DocumentValidationError("Problem description cannot be empty.")
        self._require_external_ai_consent(external_ai_consent)

        if self.vector_store.count_chunks(user_id=owner_id) == 0:
            return ForgottenKnowledgeResponse(
                discoveries=[],
                totalMatches=0,
                message=(
                    "No indexed documents found in Eco Bird yet. Upload documents "
                    "in Document Management to scan for related historical knowledge."
                ),
            )

        problem_embedding = self.ollama.embed_texts([clean_problem])[0]
        raw_hits = self.vector_store.query_chunks(
            query_embedding=problem_embedding,
            top_k=max(top_k * 3, 8),
            user_id=owner_id,
        )
        deduped_hits = _deduplicate_by_document(raw_hits, limit=top_k)
        strong_hits = [
            hit
            for hit in deduped_hits
            if hit.similarity >= self.settings.min_similarity_score
        ]

        if not strong_hits:
            return ForgottenKnowledgeResponse(
                discoveries=[],
                totalMatches=0,
                message=(
                    "No strong historical matches were found in the indexed documents "
                    "for this problem description."
                ),
            )

        analyzed_map = self._analyze_discoveries_with_ollama(clean_problem, strong_hits)

        discoveries: list[ForgottenDiscoverySchema] = []
        for idx, hit in enumerate(strong_hits, start=1):
            parsed = analyzed_map.get(idx, {})
            similarity_pct = max(1, min(100, round(hit.similarity * 100)))
            raw_cat = str(parsed.get("category", "")).strip()
            category: DiscoveryCategory = (
                raw_cat  # type: ignore[assignment]
                if raw_cat in VALID_DISCOVERY_CATEGORIES
                else "Similar Historical Problems"
            )
            raw_impact = str(parsed.get("impactLevel", "")).strip()
            if raw_impact in VALID_IMPACT_LEVELS:
                impact: ImpactLevel = raw_impact  # type: ignore[assignment]
            elif similarity_pct >= 80:
                impact = "Critical"
            elif similarity_pct >= 60:
                impact = "High"
            else:
                impact = "Medium"

            ai_discovery = str(parsed.get("aiDiscovery", "")).strip() or (
                f"Related historical context found in {hit.title} ({hit.project})."
            )
            historical_issue = (
                str(parsed.get("historicalIssue", "")).strip() or hit.excerpt
            )
            documented_solution = str(parsed.get("documentedSolution", "")).strip() or (
                build_excerpt(hit.text, max_length=320)
            )
            why_relevant = str(parsed.get("whyRelevant", "")).strip() or (
                f"{similarity_pct}% semantic similarity between the current issue and "
                f"archived text in {hit.filename}."
            )
            estimated_saved = (
                str(parsed.get("estimatedTimeSaved", "")).strip() or "Review source"
            )

            discoveries.append(
                ForgottenDiscoverySchema(
                    id=f"fd-{hit.document_id}-{hit.chunk_index}",
                    category=category,
                    currentProblem=clean_problem,
                    aiDiscovery=ai_discovery,
                    historicalIssue=historical_issue,
                    documentedSolution=documented_solution,
                    relatedProject=hit.project,
                    sourceDocumentId=hit.document_id,
                    sourceDocumentName=hit.filename,
                    sourceDate=format_relative_date(hit.upload_date),
                    whyRelevant=why_relevant,
                    similarityScore=similarity_pct,
                    estimatedTimeSaved=estimated_saved,
                    owner=hit.department,
                    impactLevel=impact,
                )
            )

        return ForgottenKnowledgeResponse(
            discoveries=discoveries,
            totalMatches=len(discoveries),
            message=None,
        )

    def _analyze_discoveries_with_ollama(
        self, problem: str, hits: list[RetrievedChunk]
    ) -> dict[int, dict[str, str]]:
        """Ask Ollama to structure historical issue/solution fields from retrieved chunks."""
        excerpts = []
        for idx, hit in enumerate(hits, start=1):
            excerpts.append(
                f"[{idx}] Title: {hit.title} | File: {hit.filename} | "
                f"Project: {hit.project} | Department: {hit.department} | "
                f"Similarity: {round(hit.similarity * 100)}%\n"
                f"Content:\n{hit.text}"
            )

        prompt = (
            "You are analyzing retrieved historical organizational documents for a current problem.\n"
            f"Current problem: {problem}\n\n"
            "For each numbered excerpt below, extract ONLY facts explicitly present in the excerpt. "
            "Do NOT invent solutions, people, or metrics. If the excerpt does not explicitly state a "
            "documented solution, summarize what the excerpt states and note that full details are in the source.\n\n"
            "Return valid JSON with a top-level key `items`, an array of objects with keys:\n"
            "- `index` (integer matching [1], [2], ...)\n"
            "- `category` (one of: \"Similar Historical Problems\", \"Forgotten Decisions\", "
            "\"Unused Knowledge\", \"Repeated Organizational Challenges\", \"Recommended Historical Solutions\")\n"
            "- `aiDiscovery` (1 concise sentence summarizing what was found in this source)\n"
            "- `historicalIssue` (1-2 sentences describing the historical issue/context from the excerpt)\n"
            "- `documentedSolution` (1-2 sentences describing the solution or guidance in the excerpt)\n"
            "- `whyRelevant` (1 concise sentence explaining why this excerpt relates to the current problem)\n"
            "- `impactLevel` (one of: \"Critical\", \"High\", \"Medium\")\n"
            "- `estimatedTimeSaved` (short phrase, e.g. \"Reuse documented fix\" or \"Review source\")\n\n"
            "Excerpts:\n\n" + "\n\n---\n\n".join(excerpts)
        )

        try:
            raw = self._generate_chat_completion(
                [
                    {
                        "role": "system",
                        "content": "Return strict JSON only. Base every claim solely on the provided excerpts.",
                    },
                    {"role": "user", "content": prompt},
                ],
                format_json=True,
            )
            cleaned_raw = raw.strip()
            if cleaned_raw.startswith("```"):
                cleaned_raw = re.sub(r"^```(?:json)?\s*|\s*```$", "", cleaned_raw).strip()
            parsed = json.loads(cleaned_raw)
            items = parsed.get("items") if isinstance(parsed, dict) else None
            if not isinstance(items, list):
                return {}
            by_index: dict[int, dict[str, str]] = {}
            for item in items:
                if isinstance(item, dict) and isinstance(item.get("index"), int):
                    by_index[item["index"]] = {
                        k: str(v) for k, v in item.items() if v is not None
                    }
            return by_index
        except (OllamaUnavailableError, AIProviderError):
            raise
        except Exception:
            # Deterministic chunk-grounded fallback if the model emits non-JSON output.
            return {}
