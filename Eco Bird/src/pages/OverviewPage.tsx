import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  BookOpen,
  Database,
  FileCheck2,
  Flame,
  MessageSquare,
  Network,
  Sparkles,
} from "lucide-react";
import { ActivityTimeline } from "@/components/ActivityTimeline";
import { ChartCard } from "@/components/ChartCard";
import { DocumentCard } from "@/components/DocumentCard";
import { SearchBar } from "@/components/SearchBar";
import { StatCard } from "@/components/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { KNOWLEDGE_GROWTH_DATA } from "@/data/mockData";
import { useAppState } from "@/hooks/useAppState";
import { formatNumber } from "@/utils/formatters";

export function OverviewPage() {
  const {
    stats,
    documents,
    threads,
    activities,
    setActiveThreadId,
    setSelectedDocModalId,
  } = useAppState();
  const [aiQuery, setAiQuery] = useState("");
  const navigate = useNavigate();

  const handleAskAi = () => {
    if (!aiQuery.trim()) {
      navigate("/chat");
      return;
    }
    navigate(`/chat?q=${encodeURIComponent(aiQuery.trim())}`);
  };

  const recentDocs = documents.slice(0, 4);
  const frequentDocs = [...documents]
    .sort((a, b) => b.accessCount - a.accessCount)
    .slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Top Welcome + Prominent AI Search */}
      <section className="relative overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-bg-card via-bg-card to-primary/10 p-6 sm:p-8 shadow-glow">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary mb-3">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Eco Bird Organizational Intelligence</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-main">
            Good morning, Welcome back!
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-text-muted">
            Your organization&apos;s intelligence, connected.
          </p>

          <div className="mt-5">
            <SearchBar
              variant="ai"
              value={aiQuery}
              onChange={setAiQuery}
              onSubmit={handleAskAi}
              placeholder="Ask anything about your organization..."
              buttonLabel="Ask Eco Bird"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-text-muted">
            <span>Try asking:</span>
            <button
              type="button"
              onClick={() =>
                navigate(
                  `/chat?q=${encodeURIComponent(
                    "How did our previous development team solve the database performance issue?"
                  )}`
                )
              }
              className="rounded-full border border-border-subtle bg-bg-base/70 px-3 py-1 hover:border-primary/50 hover:text-text-main transition-colors"
            >
              Database performance fix?
            </button>
            <button
              type="button"
              onClick={() => navigate("/forgotten")}
              className="rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-accent hover:bg-accent/20 transition-colors"
            >
              View 5 forgotten knowledge discoveries →
            </button>
          </div>
        </div>
      </section>

      {/* KPI Stat Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Knowledge Sources"
          value={formatNumber(stats.totalKnowledgeSources)}
          delta="+14.2% vs last month"
          icon={Database}
          accentColor="primary"
          onClick={() => navigate("/library")}
        />
        <StatCard
          label="Indexed Documents"
          value={formatNumber(stats.indexedDocuments)}
          delta="99.1% chunked & embedded"
          icon={FileCheck2}
          accentColor="cyan"
          onClick={() => navigate("/documents")}
        />
        <StatCard
          label="AI Conversations"
          value={formatNumber(stats.aiConversations)}
          delta="+28 queries this week"
          icon={MessageSquare}
          accentColor="secondary"
          onClick={() => navigate("/chat")}
        />
        <StatCard
          label="Knowledge Connections"
          value={formatNumber(stats.knowledgeConnections)}
          delta="17 active graph clusters"
          icon={Network}
          accentColor="emerald"
          onClick={() => navigate("/graph")}
        />
      </section>

      {/* Growth Chart + Activity Timeline */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <ChartCard
          title="Knowledge Growth & Graph Connections"
          subtitle="Cumulative indexed sources and semantic entity links (6 months)"
          action={<Badge variant="cyan">+107% Growth</Badge>}
          className="xl:col-span-7"
        >
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={KNOWLEDGE_GROWTH_DATA}>
                <defs>
                  <linearGradient id="sourcesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="connGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#22D3EE" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#263247" vertical={false} />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#121B2B",
                    borderColor: "#263247",
                    borderRadius: "0.75rem",
                    color: "#F8FAFC",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="connections"
                  name="Graph Connections"
                  stroke="#22D3EE"
                  strokeWidth={2}
                  fill="url(#connGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="sources"
                  name="Knowledge Sources"
                  stroke="#8B5CF6"
                  strokeWidth={2}
                  fill="url(#sourcesGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Knowledge Activity Timeline"
          subtitle="Real-time ingestion, graph linking, and proactive discoveries"
          action={
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/decisions")}
            >
              <span>Decisions</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          }
          className="xl:col-span-5"
        >
          <div className="max-h-[290px] overflow-y-auto pr-1">
            <ActivityTimeline events={activities} />
          </div>
        </ChartCard>
      </section>

      {/* Recent Documents + Recent AI Conversations + Frequently Accessed */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Recent Documents */}
        <div className="xl:col-span-6 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-semibold text-text-main">
                Recent Documents
              </h3>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/library")}
            >
              <span>View Library</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {recentDocs.map((doc) => (
              <DocumentCard
                key={doc.id}
                doc={doc}
                onInspect={(d) => setSelectedDocModalId(d.id)}
              />
            ))}
          </div>
        </div>

        {/* Recent AI Conversations + Frequently Accessed */}
        <div className="xl:col-span-6 grid grid-cols-1 gap-5">
          {/* Recent AI Conversations */}
          <div className="rounded-xl border border-border-subtle bg-bg-card p-5 shadow-card">
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-accent" />
                <h3 className="text-sm font-semibold text-text-main">
                  Recent AI Conversations
                </h3>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate("/chat")}
              >
                <span>Open Chat</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
            <div className="space-y-2.5">
              {threads.slice(0, 3).map((thread) => (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => {
                    setActiveThreadId(thread.id);
                    navigate("/chat");
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-elevated/40 p-3 text-left hover:border-primary/45 hover:bg-bg-elevated transition-all"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-text-main truncate">
                      {thread.title}
                    </p>
                    <p className="text-[11px] text-text-muted truncate mt-0.5">
                      {thread.preview}
                    </p>
                  </div>
                  <span className="text-[11px] text-text-muted shrink-0">
                    {thread.updatedAt}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Frequently Accessed Knowledge */}
          <div className="rounded-xl border border-border-subtle bg-bg-card p-5 shadow-card">
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-text-main">
                  Frequently Accessed Knowledge
                </h3>
              </div>
              <Badge variant="neutral">Top Citations</Badge>
            </div>
            <div className="space-y-2.5">
              {frequentDocs.map((doc, index) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setSelectedDocModalId(doc.id)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-elevated/40 px-3.5 py-2.5 text-left hover:border-accent/45 transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/15 text-xs font-bold text-primary">
                      #{index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-medium text-text-main truncate">
                        {doc.title}
                      </p>
                      <p className="text-[11px] text-text-muted truncate">
                        {doc.project} • {doc.department}
                      </p>
                    </div>
                  </div>
                  <Badge variant="cyan">{doc.accessCount} reads</Badge>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
