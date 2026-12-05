import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  GitCompare,
  History,
  Scale,
  ShieldAlert,
  User,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SearchBar } from "@/components/SearchBar";
import { useAppState } from "@/hooks/useAppState";
import { useToast } from "@/hooks/useToast";
import { OrganizationalDecision } from "@/types/memora";
import { cn } from "@/utils/cn";

const STATUS_BADGE: Record<
  OrganizationalDecision["status"],
  "success" | "warning" | "danger" | "cyan"
> = {
  Active: "success",
  Superseded: "warning",
  "Contradiction Detected": "danger",
  "Needs Review": "cyan",
};

export function DecisionsPage() {
  const { decisions, updateDecisionStatus } = useAppState();
  const { showToast } = useToast();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "All" | OrganizationalDecision["status"]
  >("All");
  const [selectedId, setSelectedId] = useState<string>(decisions[0]?.id ?? "");

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return decisions.filter((d) => {
      const matchesStatus = statusFilter === "All" || d.status === statusFilter;
      const matchesQuery =
        !q ||
        d.title.toLowerCase().includes(q) ||
        d.maker.toLowerCase().includes(q) ||
        d.project.toLowerCase().includes(q) ||
        d.reasoning.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [decisions, search, statusFilter]);

  const selectedDecision =
    decisions.find((d) => d.id === selectedId) ?? filtered[0] ?? decisions[0];

  const contradictionsCount = decisions.filter(
    (d) => d.status === "Contradiction Detected"
  ).length;
  const outdatedCount = decisions.filter(
    (d) => d.status === "Superseded" || Boolean(d.outdatedAlert)
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-text-main tracking-tight">
            Decisions & Organizational Insights
          </h2>
          <p className="text-xs sm:text-sm text-text-muted mt-0.5">
            Track architectural decisions, their original reasoning, owners, superseded history, and conflicting policies.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="danger">{contradictionsCount} Contradictions</Badge>
          <Badge variant="warning">{outdatedCount} Outdated</Badge>
        </div>
      </div>

      {/* Contradiction & Outdated Alerts Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-rose-500/35 bg-rose-500/5 p-4 flex items-start gap-3.5">
          <ShieldAlert className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-rose-400">
              Contradiction Detection
            </p>
            <p className="text-sm font-medium text-text-main mt-1">
              Synchronous webhook retries conflict with Incident #409 circuit breaker standard.
            </p>
            <button
              type="button"
              onClick={() => setSelectedId("dec-5")}
              className="mt-2 text-xs font-medium text-rose-300 hover:underline"
            >
              Inspect conflicting decision →
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-amber-500/35 bg-amber-500/5 p-4 flex items-start gap-3.5">
          <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Outdated Information Alert
            </p>
            <p className="text-sm font-medium text-text-main mt-1">
              2024 Global Redis FLUSHDB playbook is still linked in 2 active Platform Core tickets.
            </p>
            <button
              type="button"
              onClick={() => setSelectedId("dec-4")}
              className="mt-2 text-xs font-medium text-amber-300 hover:underline"
            >
              Compare old vs superseded ADR →
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="w-full md:w-80">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search decisions, makers, or projects..."
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              "All",
              "Active",
              "Contradiction Detected",
              "Superseded",
              "Needs Review",
            ] as const
          ).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                statusFilter === st
                  ? "border-primary bg-primary/15 text-text-main"
                  : "border-border-subtle bg-bg-card text-text-muted hover:text-text-main"
              )}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Split Layout: Decision Timeline Cards + Comparison & Reasoning Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Timeline Cards */}
        <div className="lg:col-span-6 space-y-3">
          {filtered.map((dec) => {
            const active = selectedDecision?.id === dec.id;
            return (
              <div
                key={dec.id}
                onClick={() => setSelectedId(dec.id)}
                className={cn(
                  "rounded-2xl border bg-bg-card p-4 shadow-card cursor-pointer transition-all",
                  active
                    ? "border-primary/60 ring-1 ring-primary/30"
                    : "border-border-subtle hover:border-primary/35"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant={STATUS_BADGE[dec.status]}>{dec.status}</Badge>
                  <span className="inline-flex items-center gap-1 text-[11px] text-text-muted">
                    <History className="h-3 w-3" />
                    {dec.date} ({dec.relativeDate})
                  </span>
                </div>

                <h3 className="mt-2.5 text-sm sm:text-base font-semibold text-text-main">
                  {dec.title}
                </h3>
                <p className="mt-1.5 text-xs text-text-muted line-clamp-2 leading-relaxed">
                  {dec.decision}
                </p>

                <div className="mt-3 pt-3 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-primary" />
                    <strong className="text-text-main">{dec.maker}</strong> •{" "}
                    {dec.makerRole}
                  </span>
                  <Badge variant="default">{dec.project}</Badge>
                </div>
              </div>
            );
          })}
        </div>

        {/* Comparison & Reasoning Detail Panel */}
        <div className="lg:col-span-6">
          {selectedDecision && (
            <div className="sticky top-20 rounded-2xl border border-border-subtle bg-bg-card p-6 shadow-card space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-border-subtle">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Scale className="h-4 w-4 text-primary" />
                    <Badge variant={STATUS_BADGE[selectedDecision.status]}>
                      {selectedDecision.status}
                    </Badge>
                    <Badge variant="neutral">{selectedDecision.department}</Badge>
                  </div>
                  <h3 className="text-lg font-semibold text-text-main tracking-tight">
                    {selectedDecision.title}
                  </h3>
                  <p className="text-xs text-text-muted mt-1">
                    Decided by <strong className="text-text-main">{selectedDecision.maker}</strong> ({selectedDecision.makerRole}) • {selectedDecision.relativeDate}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="rounded-xl border border-border-subtle bg-bg-elevated/50 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-accent mb-1">
                    Decision Statement
                  </p>
                  <p className="text-sm text-text-main leading-relaxed">
                    {selectedDecision.decision}
                  </p>
                </div>

                <div className="rounded-xl border border-border-subtle bg-bg-elevated/50 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-primary mb-1">
                    Reasoning & Context
                  </p>
                  <p className="text-sm text-text-main/90 leading-relaxed">
                    {selectedDecision.reasoning}
                  </p>
                </div>
              </div>

              {/* Alternatives Considered */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mb-2">
                  Alternatives Considered & Rejected
                </p>
                <ul className="space-y-1.5">
                  {selectedDecision.alternativesConsidered.map((alt) => (
                    <li
                      key={alt}
                      className="rounded-lg border border-border-subtle bg-bg-base/60 px-3 py-2 text-xs text-text-muted"
                    >
                      • {alt}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Comparison Panel for Superseded / Contradicting Decisions */}
              {(selectedDecision.supersededBy ||
                selectedDecision.contradictionNote ||
                selectedDecision.outdatedAlert) && (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/5 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
                    <GitCompare className="h-4 w-4" />
                    <span>Change & Conflict Comparison</span>
                  </div>
                  {selectedDecision.supersededBy && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div className="rounded-lg border border-border-subtle bg-bg-base/70 p-2.5">
                        <span className="text-[10px] uppercase text-text-muted block">
                          Previous Policy
                        </span>
                        <span className="text-text-main">
                          {selectedDecision.title}
                        </span>
                      </div>
                      <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5">
                        <span className="text-[10px] uppercase text-emerald-400 block">
                          Updated Standard
                        </span>
                        <span className="text-text-main font-medium">
                          {selectedDecision.supersededBy}
                        </span>
                      </div>
                    </div>
                  )}
                  {selectedDecision.outdatedAlert && (
                    <p className="text-xs text-amber-300">
                      {selectedDecision.outdatedAlert}
                    </p>
                  )}
                  {selectedDecision.contradictionNote && (
                    <p className="text-xs text-rose-300">
                      {selectedDecision.contradictionNote}
                    </p>
                  )}
                </div>
              )}

              {/* Interactive Resolution Actions */}
              <div className="pt-3 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-text-muted font-mono">
                  Source: {selectedDecision.sourceDoc}
                </span>
                <div className="flex items-center gap-2">
                  {selectedDecision.status !== "Active" && (
                    <Button
                      size="sm"
                      variant="cyan"
                      onClick={() => {
                        updateDecisionStatus(selectedDecision.id, "Active");
                        showToast({
                          title: "Decision marked Active",
                          description: "Conflict status resolved across workspace.",
                          variant: "success",
                        });
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Resolve & Mark Active</span>
                    </Button>
                  )}
                  {selectedDecision.status === "Active" && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        updateDecisionStatus(selectedDecision.id, "Needs Review");
                        showToast({
                          title: "Flagged for Architecture Review",
                          variant: "info",
                        });
                      }}
                    >
                      Flag for Review
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
