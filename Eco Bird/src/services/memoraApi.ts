import { FORGOTTEN_DISCOVERIES, INITIAL_DOCUMENTS } from "@/data/mockData";
import { getAccessToken, signOutUser } from "@/services/authService";
import {
  ChatMessageItem,
  CitationSource,
  Department,
  ForgottenDiscovery,
  KnowledgeDocument,
} from "@/types/memora";

/**
 * MEMORA / Eco Bird API Adapter Layer
 * -----------------------------------
 * Single boundary between UI components and the FastAPI + Supabase + Ollama backend.
 * Uses the real FastAPI backend by default; simulated mode is strictly an explicit
 * development option via `VITE_MEMORA_API_MODE=simulated`.
 */

export interface BackendConfig {
  mode: "simulated" | "fastapi";
  apiBaseUrl: string;
}

export interface ConnectionStatus {
  aiProvider: "ollama" | "adaption";
  adaption?: {
    enabled: boolean;
    configured: boolean;
    model: string;
    externalProcessingNotice?: string | null;
  };
}

export interface UploadDocumentMetadata {
  project: string;
  department: Department;
  title?: string;
  author?: string;
}

export interface ForgottenKnowledgeResponse {
  discoveries: ForgottenDiscovery[];
  totalMatches: number;
  message?: string | null;
}

export class MemoraApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "MemoraApiError";
    this.status = status;
  }
}

const rawApiUrl = import.meta.env.VITE_MEMORA_API_URL || "http://localhost:8000/api/v1";
const explicitMode =
  import.meta.env.VITE_MEMORA_API_MODE?.toLowerCase() === "simulated"
    ? "simulated"
    : "fastapi";

export const MEMORA_BACKEND_CONFIG: BackendConfig = {
  mode: explicitMode,
  apiBaseUrl: rawApiUrl.replace(/\/+$/, ""),
};

async function requestJson<T>(path: string, init?: RequestInit, retryAuth = true): Promise<T> {
  const url = `${MEMORA_BACKEND_CONFIG.apiBaseUrl}${path}`;
  const headers = new Headers(init?.headers ?? {});
  if (!headers.has("Authorization")) {
    const token = await getAccessToken();
    if (!token) {
      throw new MemoraApiError("Please sign in to access your Eco Bird workspace.", 401);
    }
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(url, { ...init, headers });
  } catch {
    throw new MemoraApiError(
      `Unable to reach the Eco Bird backend at ${MEMORA_BACKEND_CONFIG.apiBaseUrl}. Ensure FastAPI is running.`
    );
  }

  if (response.status === 401 && retryAuth) {
    const refreshedToken = await getAccessToken(true);
    if (refreshedToken) {
      const retryHeaders = new Headers(init?.headers ?? {});
      retryHeaders.set("Authorization", `Bearer ${refreshedToken}`);
      return requestJson<T>(path, { ...init, headers: retryHeaders }, false);
    }
    await signOutUser().catch(() => undefined);
    throw new MemoraApiError("Your session has expired. Please sign in again.", 401);
  }

  const contentType = response.headers.get("content-type") ?? "";
  let payload: unknown = null;
  if (contentType.includes("application/json")) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  } else {
    const text = await response.text().catch(() => "");
    payload = text ? { detail: text } : null;
  }

  if (!response.ok) {
    const detail =
      payload &&
      typeof payload === "object" &&
      "detail" in payload &&
      typeof (payload as { detail: unknown }).detail === "string"
        ? (payload as { detail: string }).detail
        : `Request failed with status ${response.status}.`;
    throw new MemoraApiError(detail, response.status);
  }

  return payload as T;
}

export async function getConnectionStatus(): Promise<ConnectionStatus> {
  if (MEMORA_BACKEND_CONFIG.mode === "simulated") {
    return { aiProvider: "ollama" };
  }
  const resp = await fetch(`${MEMORA_BACKEND_CONFIG.apiBaseUrl}/health/connections`);
  if (!resp.ok) {
    throw new MemoraApiError(`Health check failed with status ${resp.status}.`, resp.status);
  }
  return (await resp.json()) as ConnectionStatus;
}

export async function listDocuments(): Promise<KnowledgeDocument[]> {
  if (MEMORA_BACKEND_CONFIG.mode === "simulated") {
    return INITIAL_DOCUMENTS;
  }
  const data = await requestJson<{ documents: KnowledgeDocument[]; total: number }>(
    "/documents"
  );
  return data.documents ?? [];
}

export async function uploadDocument(
  file: File,
  metadata: UploadDocumentMetadata
): Promise<KnowledgeDocument> {
  if (MEMORA_BACKEND_CONFIG.mode === "simulated") {
    throw new MemoraApiError("Upload endpoint is disabled in simulated mode.");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("project", metadata.project.trim() || "General");
  formData.append("department", metadata.department);
  if (metadata.title?.trim()) {
    formData.append("title", metadata.title.trim());
  }
  if (metadata.author?.trim()) {
    formData.append("author", metadata.author.trim());
  }

  return requestJson<KnowledgeDocument>("/documents/upload", {
    method: "POST",
    body: formData,
  });
}

export async function deleteDocument(documentId: string): Promise<void> {
  if (MEMORA_BACKEND_CONFIG.mode === "simulated") {
    return;
  }
  await requestJson<{ deleted: boolean; documentId: string; message: string }>(
    `/documents/${encodeURIComponent(documentId)}`,
    { method: "DELETE" }
  );
}

export async function queryKnowledgeChat(
  query: string,
  history: ChatMessageItem[] = [],
  documents: KnowledgeDocument[] = [],
  externalAiConsent = false
): Promise<ChatMessageItem> {
  if (MEMORA_BACKEND_CONFIG.mode === "simulated") {
    return simulateAiKnowledgeQuery(query, documents);
  }

  return requestJson<ChatMessageItem>("/chat/query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query,
      history: history
        .filter((msg) => msg.content.trim().length > 0)
        .map((msg) => ({
          role: msg.role,
          content: msg.content,
        })),
      topK: 5,
      externalAiConsent,
    }),
  });
}

export async function discoverForgottenKnowledge(
  problem: string,
  topK = 5,
  externalAiConsent = false
): Promise<ForgottenKnowledgeResponse> {
  if (MEMORA_BACKEND_CONFIG.mode === "simulated") {
    return {
      discoveries: FORGOTTEN_DISCOVERIES,
      totalMatches: FORGOTTEN_DISCOVERIES.length,
      message: null,
    };
  }

  return requestJson<ForgottenKnowledgeResponse>("/forgotten-knowledge/discover", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ problem, topK, externalAiConsent }),
  });
}

function scoreDocument(doc: KnowledgeDocument, tokens: string[]): number {
  const haystack = `${doc.title} ${doc.project} ${doc.department} ${doc.tags.join(" ")} ${doc.summary} ${doc.extractedText}`.toLowerCase();
  let hits = 0;
  for (const token of tokens) {
    if (token.length > 2 && haystack.includes(token)) {
      hits += 1;
    }
  }
  if (hits === 0) return 68;
  return Math.min(97, 74 + hits * 6);
}

export async function simulateAiKnowledgeQuery(
  query: string,
  documents: KnowledgeDocument[] = INITIAL_DOCUMENTS
): Promise<ChatMessageItem> {
  await new Promise((resolve) => setTimeout(resolve, 650));

  const q = query.toLowerCase().trim();
  const tokens = q.split(/\W+/).filter(Boolean);

  if (q.includes("database") || q.includes("performance") || q.includes("latency") || q.includes("index")) {
    const primary = documents.find((d) => d.id === "doc-alpha-perf") ?? documents[0];
    const secondary = documents.find((d) => d.id === "doc-q3-meeting") ?? documents[1];
    if (primary && secondary) {
      return {
        id: `msg-${Date.now()}`,
        role: "assistant",
        timestamp: "Just now",
        confidence: 94,
        isSimulated: true,
        content: `Your organization previously encountered a similar database performance issue in **Project Alpha** [1]. The engineering team documented an indexing optimization approach that improved query performance and stabilized production IOPS.\n\n**Synthesized Findings:**\n- **Partial Composite Indexing:** Created a non-blocking index on \`(org_id, event_type, created_at DESC) WHERE archived = false\`, eliminating full sequential scans [1].\n- **PgBouncer Transaction Pooling:** Set \`default_pool_size = 45\` to prevent connection saturation under bursty workloads [1].\n- **Backpressure Lessons:** In the Q3 Infrastructure Scaling sync, Devon Brooks confirmed the same batching ceiling also applies to Project Nova's ingestion workers [2].\n\n**Measured Impact:** p99 query latency dropped from **2,410ms to 110ms** (95.4% faster).`,
        sources: [
          {
            id: `src-${Date.now()}-1`,
            documentId: primary.id,
            title: primary.title,
            fileName: primary.fileName,
            dateLabel: primary.relativeDate,
            relevance: 94,
            project: primary.project,
            department: primary.department,
            excerpt: primary.summary,
          },
          {
            id: `src-${Date.now()}-2`,
            documentId: secondary.id,
            title: secondary.title,
            fileName: secondary.fileName,
            dateLabel: secondary.relativeDate,
            relevance: 81,
            project: secondary.project,
            department: secondary.department,
            excerpt: secondary.summary,
          },
        ],
        followUps: [
          "Compare Project Alpha vs Project Nova database schemas",
          "Who approved the PgBouncer pooling configuration?",
          "Are there any related forgotten decisions?",
        ],
      };
    }
  }

  const ranked = documents
    .map((doc) => ({ doc, score: scoreDocument(doc, tokens) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const topDoc = ranked[0]?.doc;
  const topScore = ranked[0]?.score ?? 82;

  const sources: CitationSource[] = ranked.map((entry, idx) => ({
    id: `src-${Date.now()}-${idx}`,
    documentId: entry.doc.id,
    title: entry.doc.title,
    fileName: entry.doc.fileName,
    dateLabel: entry.doc.relativeDate,
    relevance: entry.score,
    project: entry.doc.project,
    department: entry.doc.department,
    excerpt: entry.doc.summary,
  }));

  const content = topDoc
    ? `Based on your organization's indexed memory, the strongest match comes from **${topDoc.title}** (${topDoc.project} • ${topDoc.department}) [1].\n\n**Key Takeaways:**\n- ${topDoc.summary}\n- **Primary Context:** ${topDoc.extractedText.split("\n")[0]}\n${
        ranked[1]
          ? `- **Cross-Referenced Source:** Related context also appears in **${ranked[1].doc.title}** (${ranked[1].doc.relativeDate}) [2].`
          : ""
      }`
    : "No matching documents were found in the current workspace index. Try uploading relevant files in Document Management.";

  return {
    id: `msg-${Date.now()}`,
    role: "assistant",
    timestamp: "Just now",
    confidence: topScore,
    isSimulated: true,
    content,
    sources,
    followUps: [
      `Summarize key risks in ${topDoc?.project ?? "this project"}`,
      `Who are the key owners linked to ${topDoc?.title ?? "this topic"}?`,
      "Check for outdated or conflicting decisions",
    ],
  };
}
