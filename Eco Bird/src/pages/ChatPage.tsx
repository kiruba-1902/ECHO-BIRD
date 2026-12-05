import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertCircle,
  History,
  Loader2,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { ChatMessage } from "@/components/ChatMessage";
import { ExternalAiConsentModal } from "@/components/ExternalAiConsentModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { SUGGESTED_QUESTIONS } from "@/data/mockData";
import { useAppState } from "@/hooks/useAppState";
import { useToast } from "@/hooks/useToast";
import {
  ConnectionStatus,
  MEMORA_BACKEND_CONFIG,
  getConnectionStatus,
  queryKnowledgeChat,
} from "@/services/memoraApi";
import { ChatMessageItem, ChatThread } from "@/types/memora";
import { cn } from "@/utils/cn";

export function ChatPage() {
  const {
    threads,
    setThreads,
    activeThreadId,
    setActiveThreadId,
    documents,
    setSelectedDocModalId,
    addActivity,
  } = useAppState();
  const { showToast } = useToast();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [providerStatus, setProviderStatus] = useState<ConnectionStatus | null>(null);
  const [pendingConsent, setPendingConsent] = useState<{
    query: string;
    threadId?: string;
    clearInput: boolean;
  } | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const handledQueryRef = useRef<string | null>(null);

  useEffect(() => {
    if (MEMORA_BACKEND_CONFIG.mode === "simulated") return;
    let active = true;
    getConnectionStatus()
      .then((status) => {
        if (active) setProviderStatus(status);
      })
      .catch(() => {
        // Ignore non-fatal status fetch failures; chat error handling remains authoritative.
      });
    return () => {
      active = false;
    };
  }, []);

  const activeThread =
    threads.find((t) => t.id === activeThreadId) ?? threads[0];

  const handleSend = async (
    promptText?: string,
    targetThreadId?: string,
    externalConsentConfirmed = false
  ) => {
    const query = (promptText ?? input).trim();
    if (!query || isLoading) return;

    if (
      MEMORA_BACKEND_CONFIG.mode !== "simulated" &&
      providerStatus?.aiProvider === "adaption" &&
      !externalConsentConfirmed
    ) {
      setPendingConsent({
        query,
        threadId: targetThreadId,
        clearInput: !promptText,
      });
      return;
    }

    const threadId = targetThreadId ?? activeThread.id;
    const priorMessages =
      threads.find((t) => t.id === threadId)?.messages ?? [];
    const userMsg: ChatMessageItem = {
      id: `user-${Date.now()}`,
      role: "user",
      content: query,
      timestamp: "Just now",
    };

    if (!promptText) setInput("");
    setChatError(null);
    setIsLoading(true);

    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              title:
                t.messages.length === 0
                  ? query.slice(0, 42) + (query.length > 42 ? "..." : "")
                  : t.title,
              preview: query,
              updatedAt: "Just now",
              messages: [...t.messages, userMsg],
            }
          : t
      )
    );

    try {
      const response = await queryKnowledgeChat(
        query,
        priorMessages,
        documents,
        externalConsentConfirmed
      );
      setThreads((prev) =>
        prev.map((t) =>
          t.id === threadId
            ? {
                ...t,
                updatedAt: "Just now",
                messages: [...t.messages, response],
              }
            : t
        )
      );
      addActivity({
        title: "AI Knowledge Chat Query Answered",
        description: `Answered "${query.slice(0, 58)}" using ${response.sources?.length ?? 0} verified sources.`,
        actor: user?.fullName || user?.email || "Team Member",
        timestamp: "Just now",
        type: "query",
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to query the Eco Bird backend.";
      setChatError(message);
      showToast({
        title: "Knowledge query failed",
        description: message,
        variant: "error",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const q = searchParams.get("q");
    if (q && handledQueryRef.current !== q) {
      handledQueryRef.current = q;
      const newThread: ChatThread = {
        id: `thread-${Date.now()}`,
        title: q.slice(0, 40) + (q.length > 40 ? "..." : ""),
        updatedAt: "Just now",
        preview: q,
        messages: [],
      };
      setThreads((prev) => [newThread, ...prev]);
      setActiveThreadId(newThread.id);
      setSearchParams({}, { replace: true });
      void handleSend(q, newThread.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeThread?.messages.length, isLoading]);

  const handleNewChat = () => {
    const fresh: ChatThread = {
      id: `thread-${Date.now()}`,
      title: "New Knowledge Query",
      updatedAt: "Just now",
      preview: "Start asking across organizational memory",
      messages: [],
    };
    setThreads((prev) => [fresh, ...prev]);
    setActiveThreadId(fresh.id);
  };

  const handleRegenerate = async () => {
    if (!activeThread || isLoading) return;
    const lastUserIndex = [...activeThread.messages]
      .map((m) => m.role)
      .lastIndexOf("user");
    if (lastUserIndex === -1) return;
    const lastUser = activeThread.messages[lastUserIndex];
    const priorHistory = activeThread.messages.slice(0, lastUserIndex);

    setChatError(null);
    setIsLoading(true);
    try {
      const response = await queryKnowledgeChat(
        lastUser.content,
        priorHistory,
        documents
      );
      setThreads((prev) =>
        prev.map((t) => {
          if (t.id !== activeThread.id) return t;
          const trimmed =
            t.messages[t.messages.length - 1]?.role === "assistant"
              ? t.messages.slice(0, -1)
              : t.messages;
          return { ...t, messages: [...trimmed, response] };
        })
      );
      showToast({
        title: "Response regenerated",
        description: "Re-ranked citations from live organizational index.",
        variant: "info",
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to regenerate response.";
      setChatError(message);
      showToast({
        title: "Regenerate failed",
        description: message,
        variant: "error",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteThread = (id: string) => {
    if (threads.length <= 1) {
      showToast({
        title: "At least one conversation thread is required",
        variant: "warning",
      });
      return;
    }
    const remaining = threads.filter((t) => t.id !== id);
    setThreads(remaining);
    if (activeThreadId === id) {
      setActiveThreadId(remaining[0].id);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[calc(100vh-8rem)]">
      {/* Chat History Sidebar */}
      <aside className="lg:col-span-3 flex flex-col rounded-2xl border border-border-subtle bg-bg-card p-3.5 shadow-card lg:max-h-[calc(100vh-8rem)]">
        <Button
          onClick={handleNewChat}
          className="w-full justify-start bg-gradient-to-r from-primary to-secondary mb-3"
        >
          <MessageSquarePlus className="h-4 w-4" />
          <span>New Knowledge Chat</span>
        </Button>

        <div className="flex items-center gap-2 px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
          <History className="h-3.5 w-3.5" />
          <span>Recent Conversations</span>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1.5 mt-1 pr-1">
          {threads.map((thread) => {
            const active = thread.id === activeThread?.id;
            return (
              <div
                key={thread.id}
                onClick={() => setActiveThreadId(thread.id)}
                className={cn(
                  "group flex items-start justify-between gap-2 rounded-xl border p-2.5 cursor-pointer transition-all",
                  active
                    ? "border-primary/45 bg-primary/10"
                    : "border-transparent hover:border-border-subtle hover:bg-bg-elevated/60"
                )}
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-text-main truncate">
                    {thread.title}
                  </p>
                  <p className="text-[11px] text-text-muted truncate mt-0.5">
                    {thread.preview}
                  </p>
                  <p className="text-[10px] text-text-muted/70 mt-1">
                    {thread.updatedAt}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteThread(thread.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded text-text-muted hover:text-rose-400 transition-opacity"
                  aria-label="Delete thread"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-3 pt-3 border-t border-border-subtle text-[11px] text-text-muted">
          <div className="flex items-center justify-between">
            <span>Active Corpus</span>
            <Badge variant="cyan">{documents.length} Docs</Badge>
          </div>
          <p className="mt-1 text-[10px] text-text-muted/80">
            {MEMORA_BACKEND_CONFIG.mode === "simulated"
              ? "Simulated RAG mode (dev)"
              : providerStatus?.aiProvider === "adaption"
                ? `Live FastAPI • Supabase + Adaption (${providerStatus.adaption?.model ?? "qwen3.5-397b"})`
                : "Live FastAPI • Supabase + Ollama"}
          </p>
        </div>
      </aside>

      {/* Main Chat Canvas */}
      <section className="lg:col-span-9 flex flex-col rounded-2xl border border-border-subtle bg-bg-card/50 shadow-card overflow-hidden lg:max-h-[calc(100vh-8rem)]">
        {/* Top Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-card px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 border border-primary/30 text-primary">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-text-main">
                AI Knowledge Chat
              </h2>
              <p className="text-[11px] text-text-muted">
                Perplexity-style synthesis with verified organizational citations
              </p>
            </div>
          </div>
          <Badge variant="default">Hybrid Vector + Graph RAG</Badge>
        </div>

        {providerStatus?.aiProvider === "adaption" && (
          <div className="flex items-center gap-2 border-b border-amber-500/30 bg-amber-500/10 px-5 py-2 text-xs text-amber-200">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span>
              {providerStatus.adaption?.externalProcessingNotice ??
                "External AI active: retrieved document excerpts will be processed by Adaption AI."}
            </span>
          </div>
        )}

        {/* Messages Scroll Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {activeThread && activeThread.messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-10 max-w-2xl mx-auto">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/25 to-accent/20 border border-primary/35 mb-4">
                <Sparkles className="h-7 w-7 text-accent" />
              </div>
              <h3 className="text-xl font-semibold text-text-main tracking-tight">
                Ask anything about your organization&apos;s memory
              </h3>
              <p className="text-sm text-text-muted mt-2 max-w-lg">
                Query past technical postmortems, architecture RFCs, meeting
                transcripts, and historical decisions with instant source
                citations.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full mt-6">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void handleSend(q)}
                    className="rounded-xl border border-border-subtle bg-bg-card p-3.5 text-left text-xs text-text-main hover:border-primary/50 hover:bg-bg-elevated/70 transition-all"
                  >
                    <span className="text-accent font-semibold block mb-1">
                      Suggested Query
                    </span>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            activeThread?.messages.map((msg, idx) => (
              <ChatMessage
                key={msg.id}
                message={msg}
                onOpenSource={(docId) => setSelectedDocModalId(docId)}
                onFollowUp={(q) => void handleSend(q)}
                onRegenerate={
                  msg.role === "assistant" &&
                  idx === activeThread.messages.length - 1
                    ? handleRegenerate
                    : undefined
                }
              />
            ))
          )}

          {isLoading && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-primary/30 bg-bg-card p-5 flex items-center gap-3.5"
            >
              <Loader2 className="h-5 w-5 text-accent animate-spin shrink-0" />
              <div>
                <p className="text-sm font-medium text-text-main">
                  Searching organizational memory...
                </p>
                <p className="text-xs text-text-muted mt-0.5">
                  Retrieving top semantic chunks from Supabase and synthesizing grounded citations with Ollama
                </p>
              </div>
            </motion.div>
          )}

          {chatError && (
            <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-rose-300">
                  Unable to complete knowledge query
                </p>
                <p className="text-xs text-text-main/90 mt-1 break-words">
                  {chatError}
                </p>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Bottom Input Area */}
        <div className="border-t border-border-subtle bg-bg-card p-4">
          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {SUGGESTED_QUESTIONS.slice(0, 2).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void handleSend(q)}
                className="rounded-full border border-border-subtle bg-bg-elevated/60 px-3 py-1 text-[11px] text-text-muted hover:text-text-main hover:border-primary/40 transition-colors truncate max-w-full sm:max-w-xs"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="flex items-end gap-2.5 rounded-2xl border border-primary/35 bg-bg-base p-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all"
          >
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              placeholder="Ask anything about your organization... (e.g., How did our previous development team solve the database performance issue?)"
              className="flex-1 resize-none bg-transparent px-2.5 py-1.5 text-sm text-text-main placeholder:text-text-muted focus:outline-none"
            />
            <Button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="shrink-0 bg-gradient-to-r from-primary to-secondary h-10 px-4"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Ask Eco Bird</span>
            </Button>
          </form>
        </div>
      </section>

      <ExternalAiConsentModal
        open={Boolean(pendingConsent)}
        modelName={providerStatus?.adaption?.model ?? "qwen3.5-397b"}
        actionLabel="Confirm & Send to Adaption AI"
        onCancel={() => setPendingConsent(null)}
        onConfirm={() => {
          const next = pendingConsent;
          setPendingConsent(null);
          if (!next) return;
          if (next.clearInput) setInput("");
          void handleSend(next.query, next.threadId, true);
        }}
      />
    </div>
  );
}
