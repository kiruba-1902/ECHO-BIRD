import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Clock,
  Eye,
  FileText,
  Lightbulb,
  MessageSquare,
  Radar,
  Sparkles,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FORGOTTEN_DISCOVERIES } from "@/data/mockData";
import { useAppState } from "@/hooks/useAppState";
import { useToast } from "@/hooks/useToast";
import { ForgottenDiscovery } from "@/types/memora";
import { cn } from "@/utils/cn";

const CATEGORIES: Array<"All" | ForgottenDiscovery["category"]> = [
  "All",
  "Similar Historical Problems",
  "Forgotten Decisions",
  "Unused Knowledge",
  "Repeated Organizational Challenges",
  "Recommended Historical Solutions",
];

export function ForgottenKnowledgePage() {
  const { setSelectedDocModalId } = useAppState();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [selectedCategory, setSelectedCategory] =
    useState<(typeof CATEGORIES)[number]>("All");
  const [problemProbe, setProblemProbe] = useState(
    "Current team is experiencing database performance issues."
  );
  const [activeMatchId, setActiveMatchId] = useState<string>("fd-1");

  const filtered = useMemo(() => {
    if (selectedCategory === "All") return FORGOTTEN_DISCOVERIES;
    return FORGOTTEN_DISCOVERIES.filter((d) => d.category === selectedCategory);
  }, [selectedCategory]);

  const spotlight =
    FORGOTTEN_DISCOVERIES.find((d) => d.id === activeMatchId) ??
    FORGOTTEN_DISCOVERIES[0];

  const handleScanProblem = (e: React.FormEvent) => {
    e.preventDefault();
    const q = problemProbe.toLowerCase();
    let matched = FORGOTTEN_DISCOVERIES[0];
    if (q.includes("cache") || q.includes("redis") || q.includes("flush")) {
      matched = FORGOTTEN_DISCOVERIES[1];
    } else if (q.includes("oom") || q.includes("embed") || q.includes("memory")) {
      matched = FORGOTTEN_DISCOVERIES[2];
    } else if (q.includes("onboard") || q.includes("retention") || q.includes("funnel")) {
      matched = FORGOTTEN_DISCOVERIES[3];
    } else if (q.includes("webhook") || q.includes("retry") || q.includes("timeout")) {
      matched = FORGOTTEN_DISCOVERIES[4];
    }
    setActiveMatchId(matched.id);
    showToast({
      title: `Historical match found (${matched.similarityScore}% similarity)`,
      description: `Linked to ${matched.sourceDocumentName} (${matched.relatedProject}).`,
      variant: "success",
    });
  };

  return (
    <div className="space-y-6">
      {/* Innovation Header + Live Problem Scanner */}
      <div className="relative overflow-hidden rounded-2xl border border-primary/35 bg-gradient-to-br from-bg-card via-bg-card to-primary/10 p-6 shadow-glow">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-accent/35 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent mb-3">
              <Radar className="h-3.5 w-3.5 animate-pulse" />
              <span>Eco Bird Signature Innovation • Proactive Discovery Engine</span>
            </div>
            <h2 className="text-2xl font-bold text-text-main tracking-tight">
              Forgotten Knowledge Discovery
            </h2>
            <p className="text-sm text-text-muted mt-1.5 leading-relaxed">
              Eco Bird continuously compares live engineering tickets, incident logs, and team discussions against years of archived organizational memory—surfacing proven solutions before teams reinvent the wheel.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-xl border border-border-subtle bg-bg-base/70 p-3.5 text-center">
              <p className="text-xl font-bold text-accent">19</p>
              <p className="text-[11px] text-text-muted mt-0.5">Active Matches</p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-bg-base/70 p-3.5 text-center">
              <p className="text-xl font-bold text-primary">91%</p>
              <p className="text-[11px] text-text-muted mt-0.5">Avg Similarity</p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-bg-base/70 p-3.5 text-center">
              <p className="text-xl font-bold text-emerald-400">142h</p>
              <p className="text-[11px] text-text-muted mt-0.5">Saved This Qtr</p>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleScanProblem}
          className="mt-5 flex flex-col sm:flex-row gap-2.5 rounded-xl border border-border-subtle bg-bg-base/80 p-2"
        >
          <input
            type="text"
            value={problemProbe}
            onChange={(e) => setProblemProbe(e.target.value)}
            placeholder="Describe a current issue to scan historical organizational memory..."
            className="flex-1 bg-transparent px-3 py-2 text-sm text-text-main placeholder:text-text-muted focus:outline-none"
          />
          <Button
            type="submit"
            className="bg-gradient-to-r from-primary to-secondary shrink-0"
          >
            <Sparkles className="h-4 w-4" />
            <span>Scan Historical Memory</span>
          </Button>
        </form>
      </div>

      {/* Featured Discovery Spotlight Card */}
      <motion.div
        key={spotlight.id}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-accent/35 bg-bg-card p-6 shadow-glow-cyan"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border-subtle">
          <div className="flex items-center gap-2.5">
            <Badge variant="cyan">{spotlight.category}</Badge>
            <Badge variant="danger">{spotlight.impactLevel} Impact</Badge>
            <span className="inline-flex items-center gap-1 text-xs text-emerald-400 font-medium">
              <Clock className="h-3.5 w-3.5" />
              Est. Saved: {spotlight.estimatedTimeSaved}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-muted">Similarity Score</span>
            <span className="rounded-full bg-accent/15 border border-accent/40 px-3 py-1 text-sm font-bold text-accent">
              {spotlight.similarityScore}%
            </span>
          </div>
        </div>

        {/* Current Problem -> AI Discovery Banner */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 my-5">
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-400 mb-1.5">
              <AlertCircle className="h-4 w-4" />
              <span>Current Problem Detected</span>
            </div>
            <p className="text-sm sm:text-base font-medium text-text-main">
              &ldquo;{spotlight.currentProblem}&rdquo;
            </p>
          </div>

          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-1.5">
              <Lightbulb className="h-4 w-4" />
              <span>AI Discovery</span>
            </div>
            <p className="text-sm sm:text-base font-medium text-text-main">
              &ldquo;{spotlight.aiDiscovery}&rdquo;
            </p>
          </div>
        </div>

        {/* Detailed Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-border-subtle bg-bg-elevated/50 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mb-1.5">
              Historical Issue
            </p>
            <p className="text-xs sm:text-sm text-text-main/90 leading-relaxed">
              {spotlight.historicalIssue}
            </p>
          </div>

          <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-primary mb-1.5">
              Previously Documented Solution
            </p>
            <p className="text-xs sm:text-sm text-text-main/95 leading-relaxed">
              {spotlight.documentedSolution}
            </p>
          </div>

          <div className="rounded-xl border border-border-subtle bg-bg-elevated/50 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-accent mb-1.5">
              Why This Information Is Relevant
            </p>
            <p className="text-xs sm:text-sm text-text-main/90 leading-relaxed">
              {spotlight.whyRelevant}
            </p>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-border-subtle flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-text-muted">
            <span>
              Related Project:{" "}
              <strong className="text-text-main">{spotlight.relatedProject}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-accent" />
              Source:{" "}
              <strong className="text-text-main">{spotlight.sourceDocumentName}</strong>{" "}
              ({spotlight.sourceDate})
            </span>
            <span>
              Owner: <strong className="text-text-main">{spotlight.owner}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSelectedDocModalId(spotlight.sourceDocumentId)}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>View Original Knowledge</span>
            </Button>
            <Button
              size="sm"
              onClick={() =>
                navigate(
                  `/chat?q=${encodeURIComponent(
                    `Explain how ${spotlight.relatedProject} solved: ${spotlight.currentProblem}`
                  )}`
                )
              }
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Explore Solution in AI Chat</span>
            </Button>
          </div>
        </div>
      </motion.div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all",
              selectedCategory === cat
                ? "border-primary bg-primary/15 text-text-main"
                : "border-border-subtle bg-bg-card text-text-muted hover:text-text-main"
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Discovery Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((item) => {
          const isSelected = item.id === spotlight.id;
          return (
            <div
              key={item.id}
              onClick={() => setActiveMatchId(item.id)}
              className={cn(
                "rounded-2xl border bg-bg-card p-5 shadow-card transition-all cursor-pointer flex flex-col justify-between",
                isSelected
                  ? "border-accent/50 ring-1 ring-accent/30"
                  : "border-border-subtle hover:border-primary/40"
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <Badge variant="default">{item.category}</Badge>
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 border border-accent/30 px-2.5 py-0.5 text-xs font-semibold text-accent">
                    <Zap className="h-3 w-3" />
                    {item.similarityScore}% Match
                  </span>
                </div>

                <p className="text-xs font-medium text-rose-400">
                  Current: {item.currentProblem}
                </p>
                <h4 className="mt-1.5 text-sm sm:text-base font-semibold text-text-main">
                  {item.aiDiscovery}
                </h4>
                <p className="mt-2 text-xs text-text-muted leading-relaxed">
                  {item.documentedSolution}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-text-muted">
                  {item.relatedProject} • {item.sourceDocumentName}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedDocModalId(item.sourceDocumentId);
                  }}
                  className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                >
                  <span>View Original Knowledge</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
