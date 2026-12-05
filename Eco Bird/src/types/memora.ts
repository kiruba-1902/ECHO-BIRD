export type DocumentType = "PDF" | "DOCX" | "TXT" | "CSV";

export type ProcessingStatus = "Indexed" | "Processing" | "Queued" | "Outdated";

export type Department =
  | "Engineering"
  | "Product"
  | "Infrastructure"
  | "Security"
  | "Data Science"
  | "Operations";

export interface KnowledgeDocument {
  id: string;
  title: string;
  fileName: string;
  type: DocumentType;
  category: string;
  project: string;
  department: Department;
  author: string;
  uploadedAt: string;
  relativeDate: string;
  sizeBytes: number;
  status: ProcessingStatus;
  chunksCount: number;
  connectionsCount: number;
  tags: string[];
  summary: string;
  extractedText: string;
  accessCount: number;
}

export interface CitationSource {
  id: string;
  documentId: string;
  title: string;
  fileName: string;
  dateLabel: string;
  relevance: number;
  excerpt: string;
  project: string;
  department: Department;
}

export interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  sources?: CitationSource[];
  followUps?: string[];
  confidence?: number;
  isSimulated?: boolean;
}

export interface ChatThread {
  id: string;
  title: string;
  updatedAt: string;
  preview: string;
  messages: ChatMessageItem[];
}

export type GraphEntityType =
  | "Employee"
  | "Project"
  | "Decision"
  | "Document"
  | "Meeting"
  | "TechnicalIssue";

export interface GraphEntityDetails {
  id: string;
  label: string;
  type: GraphEntityType;
  subtitle: string;
  department?: Department;
  date?: string;
  description: string;
  metrics?: { label: string; value: string }[];
  relatedIds: string[];
}

export interface ForgottenDiscovery {
  id: string;
  category:
    | "Similar Historical Problems"
    | "Forgotten Decisions"
    | "Unused Knowledge"
    | "Repeated Organizational Challenges"
    | "Recommended Historical Solutions";
  currentProblem: string;
  aiDiscovery: string;
  historicalIssue: string;
  documentedSolution: string;
  relatedProject: string;
  sourceDocumentId: string;
  sourceDocumentName: string;
  sourceDate: string;
  whyRelevant: string;
  similarityScore: number;
  estimatedTimeSaved: string;
  owner: string;
  impactLevel: "Critical" | "High" | "Medium";
}

export interface OrganizationalDecision {
  id: string;
  title: string;
  date: string;
  relativeDate: string;
  maker: string;
  makerRole: string;
  project: string;
  department: Department;
  status: "Active" | "Superseded" | "Contradiction Detected" | "Needs Review";
  decision: string;
  reasoning: string;
  alternativesConsidered: string[];
  sourceDoc: string;
  supersededBy?: string;
  contradictionNote?: string;
  outdatedAlert?: string;
}

export interface ActivityEvent {
  id: string;
  title: string;
  description: string;
  actor: string;
  timestamp: string;
  type: "upload" | "discovery" | "decision" | "query" | "graph";
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: "Admin" | "Knowledge Architect" | "Editor" | "Viewer";
  department: Department;
  avatarInitials: string;
  lastActive: string;
}

export type ThemeMode = "dark" | "light";

export interface AuthUser {
  name: string;
  email: string;
  role: string;
  avatarInitials: string;
  organization: string;
}
