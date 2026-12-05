import {
  ActivityEvent,
  ChatThread,
  ForgottenDiscovery,
  GraphEntityDetails,
  KnowledgeDocument,
  OrganizationalDecision,
  TeamMember,
} from "@/types/memora";
import { Edge, Node } from "@xyflow/react";

export const OVERVIEW_STATS = {
  totalKnowledgeSources: 1284,
  indexedDocuments: 856,
  aiConversations: 342,
  knowledgeConnections: 2450,
};

export const INITIAL_DOCUMENTS: KnowledgeDocument[] = [
  {
    id: "doc-alpha-perf",
    title: "Project Alpha Technical Report",
    fileName: "Project Alpha Technical Report.pdf",
    type: "PDF",
    category: "Postmortem & Architecture",
    project: "Project Alpha",
    department: "Engineering",
    author: "Elena Rostova",
    uploadedAt: "2026-06-05",
    relativeDate: "6 months ago",
    sizeBytes: 3_420_000,
    status: "Indexed",
    chunksCount: 148,
    connectionsCount: 27,
    tags: ["PostgreSQL", "Composite Indexing", "Latency", "Read Replicas"],
    summary:
      "Root-cause analysis of p99 query latency spikes during concurrent analytics ingestion. Documents partial B-tree composite indexing and connection pooling optimizations that cut p99 latency from 2.4s to 110ms.",
    extractedText: `[SECTION 4.2 — DATABASE PERFORMANCE REMEDIATION]\nDuring Q2 load spikes on Project Alpha, PostgreSQL sequential scans on tenant_events(org_id, created_at) saturated IOPS.\n\nResolution Implemented:\n1. Added partial composite index CONCURRENTLY on (org_id, event_type, created_at DESC) WHERE archived = false.\n2. Tuned PgBouncer transaction pooling (default_pool_size = 45) to eliminate connection churn.\n3. Shifted 72-hour rolling aggregations to materialized views refreshed every 5 minutes.\n\nOutcome: p99 latency reduced by 95.4% (2,410ms -> 110ms) and CPU utilization dropped from 91% to 34%.`,
    accessCount: 194,
  },
  {
    id: "doc-auth-rfc",
    title: "Zero-Trust SSO & Token Rotation RFC",
    fileName: "RFC-042-Zero-Trust-SSO.docx",
    type: "DOCX",
    category: "Architecture RFC",
    project: "Identity Core",
    department: "Security",
    author: "Marcus Vance",
    uploadedAt: "2026-10-18",
    relativeDate: "7 weeks ago",
    sizeBytes: 1_180_000,
    status: "Indexed",
    chunksCount: 84,
    connectionsCount: 19,
    tags: ["OAuth2", "OIDC", "JWT", "Zero-Trust"],
    summary:
      "Architectural specification for migrating enterprise tenants from long-lived session cookies to short-lived JWT access tokens with refresh token family detection.",
    extractedText: `[RFC-042 SUMMARY]\nWe evaluated opaque session tokens stored in Redis vs. asymmetric EdDSA JWTs with 15-minute TTL and rotating refresh tokens.\nDecision: Adopt EdDSA short-lived JWTs paired with Redis-backed revocation bloom filters for immediate enterprise offboarding.`,
    accessCount: 142,
  },
  {
    id: "doc-q3-meeting",
    title: "Q3 Infrastructure Scaling Sync Transcript",
    fileName: "Q3-Infra-Scaling-Transcript.txt",
    type: "TXT",
    category: "Meeting Transcript",
    project: "Project Nova",
    department: "Infrastructure",
    author: "Priya Nair",
    uploadedAt: "2026-11-12",
    relativeDate: "3 weeks ago",
    sizeBytes: 412_000,
    status: "Indexed",
    chunksCount: 52,
    connectionsCount: 15,
    tags: ["Kubernetes", "Autoscaling", "GPU Cluster", "Cost"],
    summary:
      "Transcript from the weekly infrastructure leadership sync covering Karpenter node consolidation, Spot instance fallback, and embedding pipeline throughput.",
    extractedText: `[00:14:22] Priya Nair: Our embedding workers hit OOM when batch sizes exceed 128 chunks.\n[00:15:08] Devon Brooks: Remember in Project Alpha we capped batch size at 64 and enabled streaming backpressure on SQS.\n[00:16:40] Action Item: Benchmark g5.xlarge spot pools before Q4 traffic surge.`,
    accessCount: 88,
  },
  {
    id: "doc-churn-metrics",
    title: "Enterprise Onboarding Funnel Telemetry",
    fileName: "Onboarding-Funnel-2026.csv",
    type: "CSV",
    category: "Product Telemetry",
    project: "Project Orion",
    department: "Data Science",
    author: "Sofia Chen",
    uploadedAt: "2026-11-28",
    relativeDate: "1 week ago",
    sizeBytes: 890_500,
    status: "Indexed",
    chunksCount: 64,
    connectionsCount: 11,
    tags: ["Retention", "Funnel", "Enterprise", "Activation"],
    summary:
      "Cohort breakdown of 420 enterprise workspaces showing 3.1x higher 90-day retention when teams connect at least 3 knowledge sources during week one.",
    extractedText: `cohort_week,workspaces,connected_sources_avg,day_30_retention,day_90_retention\n2026-W36,54,4.2,94.4%,88.9%\n2026-W37,61,1.6,68.2%,52.4%\n2026-W38,68,3.9,92.6%,86.8%`,
    accessCount: 167,
  },
  {
    id: "doc-legacy-cache",
    title: "Legacy Cache Invalidation Playbook (v1)",
    fileName: "Cache-Invalidation-Playbook-2024.pdf",
    type: "PDF",
    category: "Runbook",
    project: "Platform Core",
    department: "Engineering",
    author: "Liam O'Connor",
    uploadedAt: "2025-04-14",
    relativeDate: "19 months ago",
    sizeBytes: 2_050_000,
    status: "Outdated",
    chunksCount: 73,
    connectionsCount: 14,
    tags: ["Redis", "TTL", "Stale Read", "Legacy"],
    summary:
      "2024 runbook prescribing manual Redis FLUSHDB during schema migrations. Flagged as outdated by Eco Bird due to newer zero-downtime key versioning policy.",
    extractedText: `[OUTDATED WARNING]\nThis 2024 playbook recommends global cache flushes on deployment. Superseded by ADR-089 (Versioned Namespace Keys) in August 2026.`,
    accessCount: 63,
  },
  {
    id: "doc-rag-eval",
    title: "Hybrid Vector + BM25 Retrieval Benchmark",
    fileName: "Hybrid-Retrieval-Benchmark.pdf",
    type: "PDF",
    category: "AI Research",
    project: "Eco Bird Engine",
    department: "Data Science",
    author: "Dr. Aris Thorne",
    uploadedAt: "2026-11-30",
    relativeDate: "5 days ago",
    sizeBytes: 4_780_000,
    status: "Indexed",
    chunksCount: 210,
    connectionsCount: 31,
    tags: ["RAG", "RRF", "BM25", "Embeddings", "Reranking"],
    summary:
      "Evaluation across 1,500 enterprise queries demonstrating +18.6% MRR@5 improvement using Reciprocal Rank Fusion and cross-encoder reranking.",
    extractedText: `[RESULTS SUMMARY]\nPure dense vector recall@10: 78.4%\nDense + BM25 RRF + Cross-Encoder Rerank recall@10: 94.7%\nLatency overhead: +42ms p95 on quantized bge-reranker-large.`,
    accessCount: 215,
  },
  {
    id: "doc-gdpr-audit",
    title: "EU AI Act & SOC2 Data Residency Matrix",
    fileName: "Compliance-Residency-Matrix.docx",
    type: "DOCX",
    category: "Governance & Legal",
    project: "Enterprise Trust",
    department: "Operations",
    author: "Hannah Sterling",
    uploadedAt: "2026-12-01",
    relativeDate: "4 days ago",
    sizeBytes: 1_540_000,
    status: "Indexed",
    chunksCount: 95,
    connectionsCount: 18,
    tags: ["SOC2", "GDPR", "PII Redaction", "Encryption"],
    summary:
      "Cross-regional PII scrubbing, KMS customer-managed keys, and audit retention schedules required for EU healthcare and fintech deployments.",
    extractedText: `[COMPLIANCE CONTROLS]\nAll ingested documents pass deterministic PII scrubbing before embedding generation. EU tenant vectors remain isolated in eu-central-1.`,
    accessCount: 109,
  },
  {
    id: "doc-incident-409",
    title: "Incident #409: Webhook Retry Storm Postmortem",
    fileName: "Incident-409-Webhook-Storm.txt",
    type: "TXT",
    category: "Incident Postmortem",
    project: "Project Nova",
    department: "Infrastructure",
    author: "Devon Brooks",
    uploadedAt: "2026-12-03",
    relativeDate: "2 days ago",
    sizeBytes: 328_000,
    status: "Processing",
    chunksCount: 41,
    connectionsCount: 9,
    tags: ["Webhooks", "Exponential Backoff", "Circuit Breaker"],
    summary:
      "Analysis of synchronous webhook timeouts cascading into worker pool exhaustion. Recommends jittered exponential backoff and dead-letter queues.",
    extractedText: `[TIMELINE]\n14:02 UTC — Downstream partner endpoint returned 504s.\n14:05 UTC — Unbounded immediate retries exhausted 200 worker threads.\n14:19 UTC — Circuit breaker deployed; queue stabilized.`,
    accessCount: 54,
  },
];

export const SUGGESTED_QUESTIONS: string[] = [
  "How did our previous development team solve the database performance issue?",
  "Why did we choose EdDSA JWTs over opaque Redis sessions in Identity Core?",
  "What were the key takeaways from the Q3 Infrastructure Scaling sync?",
  "Are there any outdated cache invalidation policies still referenced by engineering?",
];

export const INITIAL_CHAT_THREADS: ChatThread[] = [
  {
    id: "thread-db-perf",
    title: "Database performance issue resolution",
    updatedAt: "Just now",
    preview: "Project Alpha indexing optimization & PgBouncer tuning",
    messages: [
      {
        id: "msg-1",
        role: "user",
        content: "How did our previous development team solve the database performance issue?",
        timestamp: "10:14 AM",
      },
      {
        id: "msg-2",
        role: "assistant",
        timestamp: "10:14 AM",
        confidence: 94,
        isSimulated: true,
        content: `Your organization previously encountered a similar database performance issue in **Project Alpha** [1]. The engineering team documented an indexing optimization approach that improved query performance and stabilized production IOPS.\n\n**Key Remediation Steps Documented:**\n1. **Partial Composite Indexing:** Added a non-blocking \`CONCURRENTLY\` index on \`(org_id, event_type, created_at DESC) WHERE archived = false\`, eliminating full sequential scans on high-churn tenant tables [1].\n2. **Connection Pool Tuning:** Configured PgBouncer in transaction-pooling mode (\`default_pool_size = 45\`) to prevent connection churn during burst ingestion [1].\n3. **Materialized Rollups:** Offloaded 72-hour rolling aggregations to materialized views refreshed every 5 minutes, cutting p99 latency from **2,410ms down to 110ms** (a 95.4% reduction) [1][2].`,
        sources: [
          {
            id: "src-1",
            documentId: "doc-alpha-perf",
            title: "Project Alpha Technical Report",
            fileName: "Project Alpha Technical Report.pdf",
            dateLabel: "6 months ago",
            relevance: 94,
            project: "Project Alpha",
            department: "Engineering",
            excerpt:
              "Added partial composite index CONCURRENTLY on (org_id, event_type, created_at DESC) WHERE archived = false... p99 latency reduced by 95.4% (2,410ms -> 110ms).",
          },
          {
            id: "src-2",
            documentId: "doc-q3-meeting",
            title: "Q3 Infrastructure Scaling Sync Transcript",
            fileName: "Q3-Infra-Scaling-Transcript.txt",
            dateLabel: "3 weeks ago",
            relevance: 81,
            project: "Project Nova",
            department: "Infrastructure",
            excerpt:
              "Devon Brooks: Remember in Project Alpha we capped batch size at 64 and enabled streaming backpressure on SQS.",
          },
        ],
        followUps: [
          "Show the exact SQL migration used in Project Alpha",
          "Who led the PgBouncer tuning effort?",
          "Are any current Project Nova tables missing this index pattern?",
        ],
      },
    ],
  },
  {
    id: "thread-auth-arch",
    title: "Zero-Trust SSO token architecture",
    updatedAt: "Yesterday",
    preview: "RFC-042 EdDSA JWT vs opaque session trade-offs",
    messages: [
      {
        id: "msg-a1",
        role: "user",
        content: "Why did we choose EdDSA JWTs over opaque Redis sessions in Identity Core?",
        timestamp: "Yesterday",
      },
      {
        id: "msg-a2",
        role: "assistant",
        timestamp: "Yesterday",
        confidence: 91,
        isSimulated: true,
        content:
          "In **RFC-042**, Marcus Vance and the Security team selected **short-lived EdDSA JWTs (15-minute TTL)** paired with a lightweight Redis revocation bloom filter [1]. This eliminated per-request Redis round-trips across edge gateways while still guaranteeing sub-second enterprise session revocation when employees are offboarded.",
        sources: [
          {
            id: "src-a1",
            documentId: "doc-auth-rfc",
            title: "Zero-Trust SSO & Token Rotation RFC",
            fileName: "RFC-042-Zero-Trust-SSO.docx",
            dateLabel: "7 weeks ago",
            relevance: 91,
            project: "Identity Core",
            department: "Security",
            excerpt:
              "Adopt EdDSA short-lived JWTs paired with Redis-backed revocation bloom filters for immediate enterprise offboarding.",
          },
        ],
        followUps: [
          "What is the refresh token rotation TTL?",
          "Does EU AI Act compliance impact token logging?",
        ],
      },
    ],
  },
  {
    id: "thread-rag-bench",
    title: "Hybrid BM25 + Vector benchmark",
    updatedAt: "3 days ago",
    preview: "+18.6% MRR@5 with RRF and cross-encoder rerank",
    messages: [
      {
        id: "msg-r1",
        role: "user",
        content: "How much did hybrid retrieval improve search accuracy?",
        timestamp: "3 days ago",
      },
      {
        id: "msg-r2",
        role: "assistant",
        timestamp: "3 days ago",
        confidence: 96,
        isSimulated: true,
        content:
          "Combining dense embeddings with **BM25 lexical search via Reciprocal Rank Fusion (RRF)** and cross-encoder reranking boosted **Recall@10 from 78.4% to 94.7%** and improved **MRR@5 by +18.6%**, adding only 42ms at p95 [1].",
        sources: [
          {
            id: "src-r1",
            documentId: "doc-rag-eval",
            title: "Hybrid Vector + BM25 Retrieval Benchmark",
            fileName: "Hybrid-Retrieval-Benchmark.pdf",
            dateLabel: "5 days ago",
            relevance: 96,
            project: "Eco Bird Engine",
            department: "Data Science",
            excerpt:
              "Dense + BM25 RRF + Cross-Encoder Rerank recall@10: 94.7%. Latency overhead: +42ms p95.",
          },
        ],
        followUps: [
          "Which reranker model was benchmarked?",
          "How are PDF tables chunked during ingestion?",
        ],
      },
    ],
  },
];

export const FORGOTTEN_DISCOVERIES: ForgottenDiscovery[] = [
  {
    id: "fd-1",
    category: "Similar Historical Problems",
    currentProblem: "Current team is experiencing database performance issues.",
    aiDiscovery: "An almost identical issue was resolved by another team six months ago.",
    historicalIssue:
      "PostgreSQL sequential scans on multi-tenant event tables caused 2.4s p99 latency spikes and IOPS saturation under concurrent ingestion.",
    documentedSolution:
      "Apply partial composite indexing CONCURRENTLY on (org_id, event_type, created_at DESC) WHERE archived = false, enable PgBouncer transaction pooling (size 45), and move 72h rollups to materialized views.",
    relatedProject: "Project Alpha",
    sourceDocumentId: "doc-alpha-perf",
    sourceDocumentName: "Project Alpha Technical Report.pdf",
    sourceDate: "6 months ago",
    whyRelevant:
      "94% semantic overlap with current Project Nova slow-query logs and identical PostgreSQL 16 query planner signatures.",
    similarityScore: 94,
    estimatedTimeSaved: "~3.5 engineering days",
    owner: "Elena Rostova",
    impactLevel: "Critical",
  },
  {
    id: "fd-2",
    category: "Forgotten Decisions",
    currentProblem: "Product team is drafting a new Redis cache flush step for schema migrations.",
    aiDiscovery: "Engineering already deprecated global cache flushes in ADR-089 to prevent thundering herds.",
    historicalIssue:
      "2024 global Redis FLUSHDB during deployments triggered 14-minute origin database overload.",
    documentedSolution:
      "Use versioned key namespaces (v{schema_hash}:entity:id) so stale keys expire naturally without cold-cache spikes.",
    relatedProject: "Platform Core",
    sourceDocumentId: "doc-legacy-cache",
    sourceDocumentName: "Cache-Invalidation-Playbook-2024.pdf",
    sourceDate: "19 months ago",
    whyRelevant:
      "Current sprint ticket CORE-812 references the deprecated 2024 runbook instead of ADR-089.",
    similarityScore: 89,
    estimatedTimeSaved: "~2 days + outage prevention",
    owner: "Liam O'Connor",
    impactLevel: "High",
  },
  {
    id: "fd-3",
    category: "Repeated Organizational Challenges",
    currentProblem: "Embedding worker pods hit OOMKills when indexing large PDF batches.",
    aiDiscovery: "Project Alpha hit the exact same worker memory ceiling during Q2 document backfills.",
    historicalIssue:
      "Batch sizes > 128 chunks caused PyTorch tensor allocations to exceed 8GB container limits.",
    documentedSolution:
      "Cap micro-batch size to 64 chunks and enforce SQS visibility backpressure with streaming generator yields.",
    relatedProject: "Project Nova",
    sourceDocumentId: "doc-q3-meeting",
    sourceDocumentName: "Q3-Infra-Scaling-Transcript.txt",
    sourceDate: "3 weeks ago",
    whyRelevant:
      "Matches Kubernetes OOMKill telemetry reported in #infra-alerts over the past 48 hours.",
    similarityScore: 91,
    estimatedTimeSaved: "~1.5 engineering days",
    owner: "Devon Brooks",
    impactLevel: "High",
  },
  {
    id: "fd-4",
    category: "Unused Knowledge",
    currentProblem: "Enterprise onboarding conversion dropped 14% in November cohorts.",
    aiDiscovery: "Data Science published a 420-workspace telemetry study proving a 3-source activation threshold.",
    historicalIssue:
      "Workspaces connecting fewer than 2 knowledge sources in Week 1 retain at 52.4% vs 88.9% for 3+ sources.",
    documentedSolution:
      "Trigger a guided 3-connector setup checklist (Drive, Slack, Notion) during workspace creation.",
    relatedProject: "Project Orion",
    sourceDocumentId: "doc-churn-metrics",
    sourceDocumentName: "Onboarding-Funnel-2026.csv",
    sourceDate: "1 week ago",
    whyRelevant:
      "Only 2 members of Product Growth have viewed this CSV dataset since upload.",
    similarityScore: 86,
    estimatedTimeSaved: "+36% projected retention lift",
    owner: "Sofia Chen",
    impactLevel: "Medium",
  },
  {
    id: "fd-5",
    category: "Recommended Historical Solutions",
    currentProblem: "Partner webhook spikes are causing thread starvation in notification workers.",
    aiDiscovery: "Circuit breaker + jittered exponential backoff template already exists from Incident #409.",
    historicalIssue:
      "Unbounded synchronous retries against failing 504 endpoints exhausted all 200 worker threads within 3 minutes.",
    documentedSolution:
      "Deploy the token-bucket circuit breaker middleware with 500ms-30s jittered backoff and DLQ replay.",
    relatedProject: "Project Nova",
    sourceDocumentId: "doc-incident-409",
    sourceDocumentName: "Incident-409-Webhook-Storm.txt",
    sourceDate: "2 days ago",
    whyRelevant:
      "Exact stack trace match in partner-sync microservice retry handler.",
    similarityScore: 92,
    estimatedTimeSaved: "~2 engineering days",
    owner: "Devon Brooks",
    impactLevel: "Critical",
  },
];

export const INITIAL_DECISIONS: OrganizationalDecision[] = [
  {
    id: "dec-1",
    title: "Adopt Partial Composite Indexing & PgBouncer Transaction Pooling",
    date: "2026-06-05",
    relativeDate: "6 months ago",
    maker: "Elena Rostova",
    makerRole: "Principal Database Architect",
    project: "Project Alpha",
    department: "Engineering",
    status: "Active",
    decision:
      "Standardize partial composite B-tree indexes on high-volume tenant event tables and route OLTP workloads through PgBouncer transaction pooling.",
    reasoning:
      "Sharding PostgreSQL prematurely would have added 4 months of operational overhead. Partial indexing + pooling solved 95% of p99 latency spikes with zero application downtime.",
    alternativesConsidered: [
      "Immediate CitusDB horizontal sharding",
      "Migrating time-series events to DynamoDB",
    ],
    sourceDoc: "Project Alpha Technical Report.pdf",
  },
  {
    id: "dec-2",
    title: "Migrate Enterprise Auth to Short-Lived EdDSA JWTs + Bloom Revocation",
    date: "2026-10-18",
    relativeDate: "7 weeks ago",
    maker: "Marcus Vance",
    makerRole: "Head of Security",
    project: "Identity Core",
    department: "Security",
    status: "Active",
    decision:
      "Replace opaque Redis session lookups on every API gateway call with 15-minute EdDSA JWTs and a lightweight revocation bloom filter.",
    reasoning:
      "Reduced p95 auth verification overhead from 18ms to 0.8ms at edge gateways while preserving instant token revocation for enterprise SSO offboarding.",
    alternativesConsidered: [
      "Opaque tokens with regional Redis read replicas",
      "Long-lived 24h stateless JWTs without revocation",
    ],
    sourceDoc: "RFC-042-Zero-Trust-SSO.docx",
  },
  {
    id: "dec-3",
    title: "Use Hybrid Dense + BM25 RRF Retrieval with Cross-Encoder Reranking",
    date: "2026-11-30",
    relativeDate: "5 days ago",
    maker: "Dr. Aris Thorne",
    makerRole: "VP of AI Research",
    project: "Eco Bird Engine",
    department: "Data Science",
    status: "Active",
    decision:
      "Combine dense semantic vectors with BM25 keyword scoring using Reciprocal Rank Fusion, followed by a top-20 cross-encoder reranker.",
    reasoning:
      "Exact error codes, RFC IDs, and employee names suffered under pure vector search. Hybrid retrieval pushed Recall@10 to 94.7%.",
    alternativesConsidered: [
      "Pure dense cosine similarity with larger chunk overlap",
      "Fine-tuning custom bi-encoder embeddings only",
    ],
    sourceDoc: "Hybrid-Retrieval-Benchmark.pdf",
  },
  {
    id: "dec-4",
    title: "Global Redis FLUSHDB on Schema Migration",
    date: "2025-04-14",
    relativeDate: "19 months ago",
    maker: "Liam O'Connor",
    makerRole: "Staff Platform Engineer",
    project: "Platform Core",
    department: "Engineering",
    status: "Superseded",
    decision:
      "Execute Redis FLUSHDB immediately after backward-incompatible schema migrations.",
    reasoning:
      "Quickly prevented stale deserialization errors when cache volume was small (<2GB).",
    alternativesConsidered: ["Dual-read key versioning", "Manual key prefix purge"],
    sourceDoc: "Cache-Invalidation-Playbook-2024.pdf",
    supersededBy: "ADR-089: Versioned Namespace Keys (Aug 2026)",
    outdatedAlert:
      "Outdated guidance still referenced in 2 active sprint tickets (CORE-812, CORE-819).",
  },
  {
    id: "dec-5",
    title: "Allow Unbounded Synchronous Webhook Retries for Enterprise Tier",
    date: "2026-09-02",
    relativeDate: "3 months ago",
    maker: "Priya Nair",
    makerRole: "Director of Infrastructure",
    project: "Project Nova",
    department: "Infrastructure",
    status: "Contradiction Detected",
    decision:
      "Retry failed enterprise webhook deliveries synchronously up to 10 times before logging.",
    reasoning:
      "Intended to improve delivery reliability for flaky customer endpoints.",
    alternativesConsidered: ["Asynchronous DLQ with jittered backoff"],
    sourceDoc: "Incident-409-Webhook-Storm.txt",
    contradictionNote:
      "Contradicts Dec-2026 Incident #409 mandate requiring async circuit breakers and jittered exponential backoff.",
  },
];

export const ACTIVITY_TIMELINE: ActivityEvent[] = [
  {
    id: "act-1",
    title: "Forgotten Knowledge Match Flagged",
    description:
      "Eco Bird linked current Project Nova slow-query alerts to Project Alpha's 6-month-old indexing report (94% match).",
    actor: "Eco Bird Proactive Engine",
    timestamp: "12 mins ago",
    type: "discovery",
  },
  {
    id: "act-2",
    title: "Indexed 210 Knowledge Chunks",
    description:
      "Hybrid-Retrieval-Benchmark.pdf completed semantic chunking and entity linking in Eco Bird Engine.",
    actor: "Dr. Aris Thorne",
    timestamp: "1 hour ago",
    type: "upload",
  },
  {
    id: "act-3",
    title: "Contradiction Alert Raised",
    description:
      "Detected policy conflict between synchronous webhook retries and Incident #409 circuit-breaker postmortem.",
    actor: "Decision Intelligence",
    timestamp: "3 hours ago",
    type: "decision",
  },
  {
    id: "act-4",
    title: "AI Knowledge Chat Query Answered",
    description:
      "Elena's database remediation strategy cited across 2 engineering channels with 94% confidence.",
    actor: "Engineering Team",
    timestamp: "5 hours ago",
    type: "query",
  },
  {
    id: "act-5",
    title: "18 New Graph Connections Mapped",
    description:
      "Linked Compliance-Residency-Matrix.docx to Identity Core, EU AI Act, and Marcus Vance.",
    actor: "Knowledge Graph Sync",
    timestamp: "Yesterday",
    type: "graph",
  },
];

export const KNOWLEDGE_GROWTH_DATA = [
  { month: "Jul", sources: 620, connections: 980, queries: 112 },
  { month: "Aug", sources: 745, connections: 1240, queries: 148 },
  { month: "Sep", sources: 890, connections: 1520, queries: 195 },
  { month: "Oct", sources: 1030, connections: 1860, queries: 244 },
  { month: "Nov", sources: 1175, connections: 2180, queries: 298 },
  { month: "Dec", sources: 1284, connections: 2450, queries: 342 },
];

export const DEPARTMENT_DISTRIBUTION = [
  { department: "Engineering", documents: 312, queries: 128, coverage: 92 },
  { department: "Data Science", documents: 184, queries: 84, coverage: 88 },
  { department: "Infrastructure", documents: 146, queries: 56, coverage: 85 },
  { department: "Security", documents: 98, queries: 39, coverage: 94 },
  { department: "Product", documents: 74, queries: 24, coverage: 71 },
  { department: "Operations", documents: 42, queries: 11, coverage: 64 },
];

export const UPLOAD_ACTIVITY_DATA = [
  { week: "W1", pdf: 24, docx: 16, txt: 12, csv: 6 },
  { week: "W2", pdf: 31, docx: 19, txt: 18, csv: 9 },
  { week: "W3", pdf: 28, docx: 22, txt: 15, csv: 11 },
  { week: "W4", pdf: 39, docx: 25, txt: 21, csv: 14 },
];

export const KNOWLEDGE_GAPS = [
  {
    area: "Mobile SDK Offline Sync Architecture",
    department: "Engineering",
    unansweredQueries: 19,
    severity: "High",
    lastUpdated: "No indexed docs",
  },
  {
    area: "Product Pricing Experiment Results (Q4)",
    department: "Product",
    unansweredQueries: 14,
    severity: "Medium",
    lastUpdated: "4 months stale",
  },
  {
    area: "DR Failover Runbook for EU-Central",
    department: "Infrastructure",
    unansweredQueries: 11,
    severity: "High",
    lastUpdated: "9 months stale",
  },
];

export const GRAPH_ENTITY_DETAILS: Record<string, GraphEntityDetails> = {
  "emp-elena": {
    id: "emp-elena",
    label: "Elena Rostova",
    type: "Employee",
    subtitle: "Principal Database Architect",
    department: "Engineering",
    description:
      "Led the Project Alpha database remediation effort and authored 14 architecture RFCs on PostgreSQL scaling.",
    metrics: [
      { label: "Authored Docs", value: "14" },
      { label: "Decisions", value: "6" },
    ],
    relatedIds: ["proj-alpha", "doc-alpha", "dec-indexing", "issue-db"],
  },
  "emp-marcus": {
    id: "emp-marcus",
    label: "Marcus Vance",
    type: "Employee",
    subtitle: "Head of Security",
    department: "Security",
    description:
      "Owns Zero-Trust identity architecture and SOC2 / EU AI Act cryptographic compliance policies.",
    metrics: [
      { label: "Authored Docs", value: "9" },
      { label: "Decisions", value: "4" },
    ],
    relatedIds: ["proj-identity", "doc-rfc042", "dec-jwt"],
  },
  "emp-devon": {
    id: "emp-devon",
    label: "Devon Brooks",
    type: "Employee",
    subtitle: "Staff SRE",
    department: "Infrastructure",
    description:
      "Maintains Kubernetes autoscaling, SQS backpressure pipelines, and incident postmortem reliability reviews.",
    metrics: [
      { label: "Incidents Resolved", value: "11" },
      { label: "Docs Linked", value: "8" },
    ],
    relatedIds: ["proj-nova", "mtg-q3", "issue-db", "issue-webhook"],
  },
  "proj-alpha": {
    id: "proj-alpha",
    label: "Project Alpha",
    type: "Project",
    subtitle: "Core Telemetry Platform",
    department: "Engineering",
    date: "Q2 2026",
    description:
      "High-throughput multi-tenant analytics pipeline where partial composite indexing cut p99 latency by 95.4%.",
    metrics: [
      { label: "Linked Docs", value: "38" },
      { label: "Connections", value: "64" },
    ],
    relatedIds: ["emp-elena", "doc-alpha", "dec-indexing", "issue-db"],
  },
  "proj-nova": {
    id: "proj-nova",
    label: "Project Nova",
    type: "Project",
    subtitle: "Real-Time Ingestion Mesh",
    department: "Infrastructure",
    date: "Q4 2026",
    description:
      "Next-generation streaming ingestion service currently experiencing database latency & webhook retry spikes.",
    metrics: [
      { label: "Active Alerts", value: "2" },
      { label: "Forgotten Matches", value: "3" },
    ],
    relatedIds: ["emp-devon", "mtg-q3", "issue-db", "issue-webhook"],
  },
  "proj-identity": {
    id: "proj-identity",
    label: "Identity Core",
    type: "Project",
    subtitle: "Enterprise SSO & RBAC",
    department: "Security",
    date: "Q4 2026",
    description:
      "Central authentication and tenant RBAC layer using short-lived EdDSA JWTs and bloom revocation.",
    metrics: [
      { label: "RFCs", value: "5" },
      { label: "p95 Auth", value: "0.8ms" },
    ],
    relatedIds: ["emp-marcus", "doc-rfc042", "dec-jwt"],
  },
  "issue-db": {
    id: "issue-db",
    label: "DB p99 Latency Spike",
    type: "TechnicalIssue",
    subtitle: "Sequential Scans & IOPS Exhaustion",
    department: "Engineering",
    date: "Recurring (6m gap)",
    description:
      "High-frequency tenant queries bypassing indexes on unpartitioned tables; resolved in Alpha, rediscovered in Nova.",
    metrics: [
      { label: "Similarity", value: "94%" },
      { label: "Impact", value: "Critical" },
    ],
    relatedIds: ["proj-alpha", "proj-nova", "doc-alpha", "dec-indexing", "emp-elena", "emp-devon"],
  },
  "issue-webhook": {
    id: "issue-webhook",
    label: "Webhook Retry Storm",
    type: "TechnicalIssue",
    subtitle: "Incident #409 Thread Exhaustion",
    department: "Infrastructure",
    date: "2 days ago",
    description:
      "Synchronous retries against 504 partner endpoints saturated 200 worker threads until circuit breaker was deployed.",
    metrics: [
      { label: "MTTR", value: "17 mins" },
      { label: "Impact", value: "High" },
    ],
    relatedIds: ["proj-nova", "emp-devon"],
  },
  "dec-indexing": {
    id: "dec-indexing",
    label: "Partial Composite Indexing",
    type: "Decision",
    subtitle: "ADR-064 • Active Standard",
    department: "Engineering",
    date: "6 months ago",
    description:
      "Mandate partial composite indexes + PgBouncer transaction pooling before considering database sharding.",
    metrics: [
      { label: "Latency Drop", value: "95.4%" },
      { label: "Status", value: "Active" },
    ],
    relatedIds: ["emp-elena", "proj-alpha", "doc-alpha", "issue-db"],
  },
  "dec-jwt": {
    id: "dec-jwt",
    label: "EdDSA JWT + Bloom Filter",
    type: "Decision",
    subtitle: "RFC-042 • Active Standard",
    department: "Security",
    date: "7 weeks ago",
    description:
      "Replaced stateful Redis session round-trips with 15-minute asymmetric JWTs and edge revocation filters.",
    metrics: [
      { label: "Latency Drop", value: "95.5%" },
      { label: "Status", value: "Active" },
    ],
    relatedIds: ["emp-marcus", "proj-identity", "doc-rfc042"],
  },
  "doc-alpha": {
    id: "doc-alpha",
    label: "Project Alpha Report.pdf",
    type: "Document",
    subtitle: "148 Indexed Chunks",
    department: "Engineering",
    date: "6 months ago",
    description:
      "Definitive technical postmortem documenting partial indexing, PgBouncer pool sizing, and materialized views.",
    metrics: [
      { label: "Citations", value: "42" },
      { label: "Relevance", value: "94%" },
    ],
    relatedIds: ["emp-elena", "proj-alpha", "dec-indexing", "issue-db"],
  },
  "doc-rfc042": {
    id: "doc-rfc042",
    label: "RFC-042 Zero-Trust SSO.docx",
    type: "Document",
    subtitle: "84 Indexed Chunks",
    department: "Security",
    date: "7 weeks ago",
    description:
      "Comprehensive security architecture spec covering OIDC federation, EdDSA signing, and token rotation.",
    metrics: [
      { label: "Citations", value: "19" },
      { label: "Status", value: "Indexed" },
    ],
    relatedIds: ["emp-marcus", "proj-identity", "dec-jwt"],
  },
  "mtg-q3": {
    id: "mtg-q3",
    label: "Q3 Infra Scaling Sync",
    type: "Meeting",
    subtitle: "Transcript • 4 Participants",
    department: "Infrastructure",
    date: "3 weeks ago",
    description:
      "Cross-team sync connecting Project Alpha SQS backpressure lessons to Project Nova GPU & DB scaling.",
    metrics: [
      { label: "Action Items", value: "5" },
      { label: "Links", value: "15" },
    ],
    relatedIds: ["emp-devon", "proj-nova", "issue-db"],
  },
};

export const INITIAL_GRAPH_NODES: Node[] = [
  { id: "proj-alpha", type: "knowledge", position: { x: 80, y: 120 }, data: { ...GRAPH_ENTITY_DETAILS["proj-alpha"] } },
  { id: "emp-elena", type: "knowledge", position: { x: 60, y: 310 }, data: { ...GRAPH_ENTITY_DETAILS["emp-elena"] } },
  { id: "doc-alpha", type: "knowledge", position: { x: 340, y: 60 }, data: { ...GRAPH_ENTITY_DETAILS["doc-alpha"] } },
  { id: "dec-indexing", type: "knowledge", position: { x: 340, y: 240 }, data: { ...GRAPH_ENTITY_DETAILS["dec-indexing"] } },
  { id: "issue-db", type: "knowledge", position: { x: 620, y: 160 }, data: { ...GRAPH_ENTITY_DETAILS["issue-db"] } },
  { id: "proj-nova", type: "knowledge", position: { x: 890, y: 150 }, data: { ...GRAPH_ENTITY_DETAILS["proj-nova"] } },
  { id: "mtg-q3", type: "knowledge", position: { x: 620, y: 360 }, data: { ...GRAPH_ENTITY_DETAILS["mtg-q3"] } },
  { id: "emp-devon", type: "knowledge", position: { x: 890, y: 350 }, data: { ...GRAPH_ENTITY_DETAILS["emp-devon"] } },
  { id: "issue-webhook", type: "knowledge", position: { x: 1140, y: 250 }, data: { ...GRAPH_ENTITY_DETAILS["issue-webhook"] } },
  { id: "proj-identity", type: "knowledge", position: { x: 340, y: 460 }, data: { ...GRAPH_ENTITY_DETAILS["proj-identity"] } },
  { id: "emp-marcus", type: "knowledge", position: { x: 70, y: 480 }, data: { ...GRAPH_ENTITY_DETAILS["emp-marcus"] } },
  { id: "doc-rfc042", type: "knowledge", position: { x: 620, y: 500 }, data: { ...GRAPH_ENTITY_DETAILS["doc-rfc042"] } },
  { id: "dec-jwt", type: "knowledge", position: { x: 340, y: 610 }, data: { ...GRAPH_ENTITY_DETAILS["dec-jwt"] } },
];

export const INITIAL_GRAPH_EDGES: Edge[] = [
  { id: "e1", source: "emp-elena", target: "proj-alpha", label: "leads", animated: false },
  { id: "e2", source: "emp-elena", target: "doc-alpha", label: "authored" },
  { id: "e3", source: "doc-alpha", target: "proj-alpha", label: "documents" },
  { id: "e4", source: "doc-alpha", target: "dec-indexing", label: "establishes" },
  { id: "e5", source: "dec-indexing", target: "issue-db", label: "resolves", animated: true },
  { id: "e6", source: "issue-db", target: "proj-nova", label: "impacts", animated: true },
  { id: "e7", source: "proj-alpha", target: "issue-db", label: "experienced" },
  { id: "e8", source: "mtg-q3", target: "issue-db", label: "referenced" },
  { id: "e9", source: "emp-devon", target: "mtg-q3", label: "attended" },
  { id: "e10", source: "emp-devon", target: "proj-nova", label: "maintains" },
  { id: "e11", source: "proj-nova", target: "issue-webhook", label: "triggered" },
  { id: "e12", source: "emp-devon", target: "issue-webhook", label: "mitigated" },
  { id: "e13", source: "emp-marcus", target: "proj-identity", label: "owns" },
  { id: "e14", source: "proj-identity", target: "doc-rfc042", label: "specified in" },
  { id: "e15", source: "doc-rfc042", target: "dec-jwt", label: "defines" },
  { id: "e16", source: "emp-marcus", target: "dec-jwt", label: "approved" },
  { id: "e17", source: "mtg-q3", target: "proj-identity", label: "aligned with" },
];

export const INITIAL_TEAM: TeamMember[] = [
  {
    id: "tm-1",
    name: "Aarav Mehta",
    email: "aarav@ecobird.ai",
    role: "Admin",
    department: "Engineering",
    avatarInitials: "AM",
    lastActive: "Online now",
  },
  {
    id: "tm-2",
    name: "Elena Rostova",
    email: "elena@ecobird.ai",
    role: "Knowledge Architect",
    department: "Engineering",
    avatarInitials: "ER",
    lastActive: "14 mins ago",
  },
  {
    id: "tm-3",
    name: "Marcus Vance",
    email: "marcus@ecobird.ai",
    role: "Knowledge Architect",
    department: "Security",
    avatarInitials: "MV",
    lastActive: "1 hour ago",
  },
  {
    id: "tm-4",
    name: "Sofia Chen",
    email: "sofia@ecobird.ai",
    role: "Editor",
    department: "Data Science",
    avatarInitials: "SC",
    lastActive: "3 hours ago",
  },
  {
    id: "tm-5",
    name: "Devon Brooks",
    email: "devon@ecobird.ai",
    role: "Editor",
    department: "Infrastructure",
    avatarInitials: "DB",
    lastActive: "Yesterday",
  },
];
