"""Document validation, text extraction, and chunking utilities."""

import csv
import io
import re
from datetime import datetime, timezone
from pathlib import Path

from docx import Document as DocxDocument
from pypdf import PdfReader

from app.schemas.documents import DocumentType
from app.services.exceptions import DocumentValidationError

EXTENSION_TO_TYPE: dict[str, DocumentType] = {
    ".pdf": "PDF",
    ".docx": "DOCX",
    ".txt": "TXT",
    ".csv": "CSV",
}


def detect_document_type(filename: str) -> DocumentType:
    """Validate file extension and map it to a supported `DocumentType`."""
    ext = Path(filename or "").suffix.lower()
    if ext not in EXTENSION_TO_TYPE:
        supported = ", ".join(sorted(EXTENSION_TO_TYPE.keys()))
        raise DocumentValidationError(
            f"Unsupported file type '{ext or 'unknown'}'. Supported formats: {supported}."
        )
    return EXTENSION_TO_TYPE[ext]


def _decode_text_bytes(content: bytes, label: str) -> str:
    """Decode text bytes cleanly while rejecting binary payloads."""
    if b"\x00" in content:
        raise DocumentValidationError(
            f"The uploaded {label} file appears to be binary or corrupted."
        )

    for encoding in ("utf-8-sig", "utf-8", "cp1252"):
        try:
            text = content.decode(encoding)
            # Reject payloads dominated by non-printable control characters.
            sample = text[:2000]
            if sample:
                printable = sum(
                    1 for ch in sample if ch.isprintable() or ch in ("\n", "\r", "\t")
                )
                if printable / len(sample) < 0.85:
                    raise DocumentValidationError(
                        f"The uploaded {label} file contains unreadable binary content."
                    )
            return text
        except UnicodeDecodeError:
            continue

    raise DocumentValidationError(
        f"Could not decode the {label} file as UTF-8 or Windows-1252 text."
    )


def _extract_pdf_text(content: bytes) -> str:
    """Extract text across all pages of a PDF byte payload."""
    try:
        reader = PdfReader(io.BytesIO(content))
        if reader.is_encrypted:
            try:
                decrypt_result = reader.decrypt("")
            except Exception as exc:
                raise DocumentValidationError(
                    "Encrypted PDF files cannot be indexed. Please upload an unlocked PDF."
                ) from exc
            if decrypt_result == 0:
                raise DocumentValidationError(
                    "Encrypted PDF files cannot be indexed. Please upload an unlocked PDF."
                )

        pages: list[str] = []
        for page in reader.pages:
            page_text = (page.extract_text() or "").strip()
            if page_text:
                pages.append(page_text)
        return "\n\n".join(pages)
    except DocumentValidationError:
        raise
    except Exception as exc:
        raise DocumentValidationError(
            f"Could not read PDF file. Ensure it is a valid, uncorrupted PDF ({exc})."
        ) from exc


def _extract_docx_text(content: bytes) -> str:
    """Extract paragraph and table text from a Word (.docx) payload."""
    try:
        doc = DocxDocument(io.BytesIO(content))
        parts: list[str] = []
        for para in doc.paragraphs:
            text = para.text.strip()
            if text:
                parts.append(text)
        for table in doc.tables:
            for row in table.rows:
                cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                if cells:
                    parts.append(" | ".join(cells))
        return "\n\n".join(parts)
    except Exception as exc:
        raise DocumentValidationError(
            f"Could not read DOCX file. Ensure it is a valid .docx document ({exc})."
        ) from exc


def _extract_csv_text(content: bytes) -> str:
    """Parse CSV rows into readable structured lines for semantic indexing."""
    decoded = _decode_text_bytes(content, "CSV")
    try:
        rows = list(csv.reader(io.StringIO(decoded)))
    except csv.Error as exc:
        raise DocumentValidationError(f"Could not parse CSV file: {exc}") from exc

    non_empty_rows = [row for row in rows if any(cell.strip() for cell in row)]
    if not non_empty_rows:
        return ""

    headers = [cell.strip() for cell in non_empty_rows[0]]
    lines: list[str] = []
    if len(non_empty_rows) > 1 and any(headers):
        lines.append("Columns: " + ", ".join(h or f"col_{i+1}" for i, h in enumerate(headers)))
        for row in non_empty_rows[1:]:
            pairs = []
            for idx, value in enumerate(row):
                val = value.strip()
                if not val:
                    continue
                col_name = headers[idx] if idx < len(headers) and headers[idx] else f"col_{idx+1}"
                pairs.append(f"{col_name}: {val}")
            if pairs:
                lines.append(" | ".join(pairs))
    else:
        for row in non_empty_rows:
            cells = [cell.strip() for cell in row if cell.strip()]
            if cells:
                lines.append(" | ".join(cells))

    return "\n".join(lines)


def extract_document_text(
    filename: str, content: bytes, max_size_mb: int = 25
) -> tuple[DocumentType, str]:
    """Validate file payload and extract normalized plain text."""
    doc_type = detect_document_type(filename)

    if not content:
        raise DocumentValidationError("Uploaded file is empty (0 bytes).")

    max_bytes = max_size_mb * 1024 * 1024
    if len(content) > max_bytes:
        raise DocumentValidationError(
            f"Uploaded file exceeds the {max_size_mb} MB size limit."
        )

    if doc_type == "PDF":
        raw_text = _extract_pdf_text(content)
    elif doc_type == "DOCX":
        raw_text = _extract_docx_text(content)
    elif doc_type == "CSV":
        raw_text = _extract_csv_text(content)
    else:
        raw_text = _decode_text_bytes(content, "TXT")

    normalized = raw_text.replace("\r\n", "\n").replace("\r", "\n")
    normalized = re.sub(r"\n{3,}", "\n\n", normalized).strip()

    if not normalized:
        raise DocumentValidationError(
            "No readable text could be extracted from the uploaded file."
        )

    return doc_type, normalized


def chunk_text(text: str, chunk_size: int = 900, chunk_overlap: int = 150) -> list[str]:
    """Split text into overlapping chunks preferring natural text boundaries."""
    cleaned = text.strip()
    if not cleaned:
        return []

    safe_size = max(200, chunk_size)
    safe_overlap = max(0, min(chunk_overlap, safe_size // 2))

    if len(cleaned) <= safe_size:
        return [cleaned]

    chunks: list[str] = []
    start = 0
    total_len = len(cleaned)

    while start < total_len:
        end = min(start + safe_size, total_len)
        if end < total_len:
            window = cleaned[start:end]
            split_idx = -1
            for sep in ("\n\n", "\n", ". ", " "):
                pos = window.rfind(sep)
                if pos > safe_size // 2:
                    split_idx = pos + len(sep)
                    break
            if split_idx > 0:
                end = start + split_idx

        piece = cleaned[start:end].strip()
        if piece:
            chunks.append(piece)

        if end >= total_len:
            break

        next_start = max(start + 1, end - safe_overlap)
        start = next_start

    return chunks


def build_excerpt(text: str, max_length: int = 260) -> str:
    """Create a concise single-line excerpt for citations and previews."""
    collapsed = re.sub(r"\s+", " ", text).strip()
    if len(collapsed) <= max_length:
        return collapsed
    truncated = collapsed[:max_length].rsplit(" ", 1)[0].strip()
    return f"{truncated or collapsed[:max_length]}..."


def format_relative_date(iso_timestamp: str) -> str:
    """Convert an ISO-8601 timestamp into a human-friendly relative date label."""
    try:
        dt = datetime.fromisoformat(iso_timestamp.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        now = datetime.now(timezone.utc)
        delta_seconds = max(0, int((now - dt).total_seconds()))
        if delta_seconds < 120:
            return "Just now"
        if delta_seconds < 3600:
            mins = delta_seconds // 60
            return f"{mins} min ago"
        if delta_seconds < 86400:
            hours = delta_seconds // 3600
            return "1 hour ago" if hours == 1 else f"{hours} hours ago"
        days = delta_seconds // 86400
        if days == 1:
            return "Yesterday"
        if days < 7:
            return f"{days} days ago"
        weeks = days // 7
        if weeks < 5:
            return "1 week ago" if weeks == 1 else f"{weeks} weeks ago"
        months = days // 30
        return "1 month ago" if months <= 1 else f"{months} months ago"
    except Exception:
        return iso_timestamp[:10] if iso_timestamp else "Unknown"
