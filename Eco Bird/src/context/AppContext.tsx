import React, { createContext, useCallback, useEffect, useState } from "react";
import {
  ACTIVITY_TIMELINE,
  INITIAL_CHAT_THREADS,
  INITIAL_DECISIONS,
  INITIAL_DOCUMENTS,
  INITIAL_TEAM,
  OVERVIEW_STATS,
} from "@/data/mockData";
import {
  ActivityEvent,
  ChatThread,
  KnowledgeDocument,
  OrganizationalDecision,
  TeamMember,
  ThemeMode,
} from "@/types/memora";

interface AppContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  documents: KnowledgeDocument[];
  addDocument: (doc: KnowledgeDocument) => void;
  updateDocumentStatus: (id: string, status: KnowledgeDocument["status"]) => void;
  deleteDocument: (id: string) => void;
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
  const [theme, setThemeState] = useState<ThemeMode>("dark");
  const [documents, setDocuments] = useState<KnowledgeDocument[]>(INITIAL_DOCUMENTS);
  const [threads, setThreads] = useState<ChatThread[]>(INITIAL_CHAT_THREADS);
  const [activeThreadId, setActiveThreadId] = useState<string>(INITIAL_CHAT_THREADS[0].id);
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

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const setTheme = useCallback((mode: ThemeMode) => {
    setThemeState(mode);
  }, []);

  const addDocument = useCallback((doc: KnowledgeDocument) => {
    setDocuments((prev) => [doc, ...prev]);
  }, []);

  const updateDocumentStatus = useCallback(
    (id: string, status: KnowledgeDocument["status"]) => {
      setDocuments((prev) => prev.map((d) => (d.id === id ? { ...d, status } : d)));
    },
    []
  );

  const deleteDocument = useCallback((id: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
  }, []);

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

  const extraDocsCount = documents.length - INITIAL_DOCUMENTS.length;
  const extraMessagesCount = threads.reduce((acc, t) => acc + Math.floor(t.messages.length / 2), 0) - 3;

  const stats = {
    totalKnowledgeSources: OVERVIEW_STATS.totalKnowledgeSources + extraDocsCount,
    indexedDocuments:
      OVERVIEW_STATS.indexedDocuments +
      documents.filter((d) => d.status === "Indexed").length -
      INITIAL_DOCUMENTS.filter((d) => d.status === "Indexed").length,
    aiConversations: OVERVIEW_STATS.aiConversations + Math.max(0, extraMessagesCount),
    knowledgeConnections: OVERVIEW_STATS.knowledgeConnections + extraDocsCount * 12,
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        setTheme,
        documents,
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
