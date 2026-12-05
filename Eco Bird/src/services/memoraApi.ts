import { INITIAL_DOCUMENTS } from "@/data/mockData";
import { ChatMessageItem, CitationSource, KnowledgeDocument } from "@/types/memora";

/**
 * MEMORA API Adapter Layer
 * ------------------------
 * Clean boundary between UI components and backend intelligence services.
 * Currently backed by deterministic simulated responses over local state,
 * ready to be swapped for Python FastAPI + Vector DB + Neo4j/Graph DB + LLM endpoints.
 */

export interface BackendConfig {
  mode: "simulated" | "fastapi";
  apiBaseUrl: string;
}

export const MEMORA_BACKEND_CONFIG: BackendConfig = {
  mode: "simulated",
  apiBaseUrl: import.meta.env.VITE_MEMORA_API_URL || "http://localhost:8000/api/v1",
};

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
  // Simulated network + vector retrieval latency
  await new Promise((resolve) => setTimeout(resolve, 850));

  const q = query.toLowerCase().trim();
  const tokens = q.split(/\W+/).filter(Boolean);

  // Special-case exact showcase prompt for crisp Perplexity-grade response
  if (q.includes("database") || q.includes("performance") || q.includes("latency") || q.includes("index")) {
    const primary = documents.find((d) => d.id === "doc-alpha-perf") ?? documents[0];
    const secondary = documents.find((d) => d.id === "doc-q3-meeting") ?? documents[1];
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

  // Rank matching documents from live workspace state (including newly uploaded docs!)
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
