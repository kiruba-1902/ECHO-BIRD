import React, { createContext, useCallback, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  ACTIVITY_TIMELINE,
  INITIAL_CHAT_THREADS,
  INITIAL_DECISIONS,
  INITIAL_DOCUMENTS,
  INITIAL_TEAM,
  OVERVIEW_STATS,
} from "@/data/mockData";
import {
  MEMORA_BACKEND_CONFIG,
  deleteDocument as apiDeleteDocument,
  listDocuments as apiListDocuments,
} from "@/services/memoraApi";
import {
  ActivityEvent,
  ChatThread,
  KnowledgeDocument,
  OrganizationalDecision,
  TeamMember,
  ThemeMode,
} from "@/types/memora";

const LIVE_INITIAL_THREADS: ChatThread[] = [
  {
    id: "thread-live-1",
    title: "New Knowledge Query",
    updatedAt: "Just now",
    preview: "Ask anything across indexed organizational documents",
    messages: [],
  },
];

interface AppContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  documents: KnowledgeDocument[];
  documentsLoading: boolean;
  documentsError: string | null;
  refreshDocuments: () => Promise<void>;
  addDocument: (doc: KnowledgeDocument) => void;
  updateDocumentStatus: (id: string, status: KnowledgeDocument["status"]) => void;
  deleteDocument: (id: string) => Promise<void>;
  threads: ChatThread[];
  activeThreadId: string;
  setActiveThreadId: (id: string) => void;
  setThreads: React.Dispatch<React.SetStateAction<ChatThread[]>>;
  decisions: OrganizationalDecision[];
  updateDecisionStatus: (id: string, status: OrganizationalDecision["status"]) => void;
  activities: ActivityEvent[];
  addActivity: (event: Omit<ActivityEvent, "id">) => void;
  team: TeamMember[];
  addTeamMember: (member: Omit<TeamMember, "id">) => void;
  selectedDocModalId: string | null;
  setSelectedDocModalId: (id: string | null) => void;
  globalQuery: string;
  setGlobalQuery: (q: string) => void;
  stats: typeof OVERVIEW_STATS;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const isSimulated = MEMORA_BACKEND_CONFIG.mode === "simulated";
  const { user, loading: authLoading } = useAuth();

  const [theme, setThemeState] = useState<ThemeMode>("dark");
  const [documents, setDocuments] = useState<KnowledgeDocument[]>(
    isSimulated ? INITIAL_DOCUMENTS : []
  );
  const [documentsLoading, setDocumentsLoading] = useState<boolean>(!isSimulated);
  const [documentsError, setDocumentsError] = useState<string | null>(null);

  const [threads, setThreads] = useState<ChatThread[]>(
    isSimulated ? INITIAL_CHAT_THREADS : LIVE_INITIAL_THREADS
  );
  const [activeThreadId, setActiveThreadId] = useState<string>(
    isSimulated ? INITIAL_CHAT_THREADS[0].id : LIVE_INITIAL_THREADS[0].id
  );
  const [decisions, setDecisions] = useState<OrganizationalDecision[]>(INITIAL_DECISIONS);
  const [activities, setActivities] = useState<ActivityEvent[]>(ACTIVITY_TIMELINE);
  const [team, setTeam] = useState<TeamMember[]>(INITIAL_TEAM);
  const [selectedDocModalId, setSelectedDocModalId] = useState<string | null>(null);
  const [globalQuery, setGlobalQuery] = useState<string>("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("dark", "light");
    root.classList.add(theme);
  }, [theme]);

  const refreshDocuments = useCallback(async () => {
    if (isSimulated) {
      setDocuments(INITIAL_DOCUMENTS);
      setDocumentsLoading(false);
      setDocumentsError(null);
      return;
    }
    if (!user?.id) {
      setDocuments([]);
      setDocumentsLoading(false);
      setDocumentsError(null);
      return;
    }
    setDocumentsLoading(true);
    setDocumentsError(null);
    try {
      const docs = await apiListDocuments();
      setDocuments(docs);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load indexed documents.";
      setDocumentsError(message);
    } finally {
      setDocumentsLoading(false);
    }
  }, [isSimulated, user?.id]);

  useEffect(() => {
    if (authLoading && !isSimulated) return;
    if (!isSimulated && !user?.id) {
      setDocuments([]);
      setThreads(LIVE_INITIAL_THREADS);
      setActiveThreadId(LIVE_INITIAL_THREADS[0].id);
      setSelectedDocModalId(null);
      setDocumentsLoading(false);
      setDocumentsError(null);
      return;
    }
    if (!isSimulated) {
      setThreads(LIVE_INITIAL_THREADS);
      setActiveThreadId(LIVE_INITIAL_THREADS[0].id);
      setSelectedDocModalId(null);
    }
    void refreshDocuments();
  }, [authLoading, isSimulated, refreshDocuments, user?.id]);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const setTheme = useCallback((mode: ThemeMode) => {
    setThemeState(mode);
  }, []);

  const addDocument = useCallback((doc: KnowledgeDocument) => {
    setDocuments((prev) => [doc, ...prev.filter((d) => d.id !== doc.id)]);
  }, []);

  const updateDocumentStatus = useCallback(
    (id: string, status: KnowledgeDocument["status"]) => {
      setDocuments((prev) => prev.map((d) => (d.id === id ? { ...d, status } : d)));
    },
    []
  );

  const deleteDocument = useCallback(
    async (id: string) => {
      if (!isSimulated) {
        await apiDeleteDocument(id);
      }
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      setSelectedDocModalId((curr) => (curr === id ? null : curr));
    },
    [isSimulated]
  );

  const updateDecisionStatus = useCallback(
    (id: string, status: OrganizationalDecision["status"]) => {
      setDecisions((prev) => prev.map((dec) => (dec.id === id ? { ...dec, status } : dec)));
    },
    []
  );

  const addActivity = useCallback((event: Omit<ActivityEvent, "id">) => {
    setActivities((prev) => [{ ...event, id: `act-${Date.now()}` }, ...prev.slice(0, 12)]);
  }, []);

  const addTeamMember = useCallback((member: Omit<TeamMember, "id">) => {
    setTeam((prev) => [...prev, { ...member, id: `tm-${Date.now()}` }]);
  }, []);

  const stats = isSimulated
    ? {
        totalKnowledgeSources:
          OVERVIEW_STATS.totalKnowledgeSources +
          (documents.length - INITIAL_DOCUMENTS.length),
        indexedDocuments:
          OVERVIEW_STATS.indexedDocuments +
          documents.filter((d) => d.status === "Indexed").length -
          INITIAL_DOCUMENTS.filter((d) => d.status === "Indexed").length,
        aiConversations:
          OVERVIEW_STATS.aiConversations +
          Math.max(
            0,
            threads.reduce((acc, t) => acc + Math.floor(t.messages.length / 2), 0) - 3
          ),
        knowledgeConnections:
          OVERVIEW_STATS.knowledgeConnections +
          (documents.length - INITIAL_DOCUMENTS.length) * 12,
      }
    : {
        totalKnowledgeSources: documents.length,
        indexedDocuments: documents.filter((d) => d.status === "Indexed").length,
        aiConversations: threads.reduce(
          (acc, t) => acc + Math.floor(t.messages.length / 2),
          0
        ),
        knowledgeConnections: documents.reduce(
          (acc, d) => acc + d.chunksCount,
          0
        ),
      };

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        setTheme,
        documents,
        documentsLoading,
        documentsError,
        refreshDocuments,
        addDocument,
        updateDocumentStatus,
        deleteDocument,
        threads,
        activeThreadId,
        setActiveThreadId,
        setThreads,
        decisions,
        updateDecisionStatus,
        activities,
        addActivity,
        team,
        addTeamMember,
        selectedDocModalId,
        setSelectedDocModalId,
        globalQuery,
        setGlobalQuery,
        stats,
        sidebarCollapsed,
        setSidebarCollapsed,
        mobileMenuOpen,
        setMobileMenuOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
