import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileUp,
  Filter,
  LayoutGrid,
  List,
  RotateCcw,
} from "lucide-react";
import { DocumentCard } from "@/components/DocumentCard";
import { SearchBar } from "@/components/SearchBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAppState } from "@/hooks/useAppState";
import { useToast } from "@/hooks/useToast";
import { Department, DocumentType } from "@/types/memora";
import { cn } from "@/utils/cn";

const DOC_TYPES: Array<"All" | DocumentType> = ["All", "PDF", "DOCX", "TXT", "CSV"];
const DEPARTMENTS: Array<"All" | Department> = [
  "All",
  "Engineering",
  "Data Science",
  "Infrastructure",
  "Security",
  "Product",
  "Operations",
];

export function LibraryPage() {
  const { documents, setSelectedDocModalId, deleteDocument } = useAppState();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [typeFilter, setTypeFilter] = useState<(typeof DOC_TYPES)[number]>("All");
  const [deptFilter, setDeptFilter] = useState<(typeof DEPARTMENTS)[number]>("All");
  const [projectFilter, setProjectFilter] = useState<string>("All");
  const [dateFilter, setDateFilter] = useState<"all" | "recent" | "archive">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");

  const projects = useMemo(
    () => ["All", ...Array.from(new Set(documents.map((d) => d.project)))],
    [documents]
  );

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(documents.map((d) => d.category)))],
    [documents]
  );

  const filteredDocs = useMemo(() => {
    const q = search.toLowerCase().trim();
    return documents.filter((doc) => {
      const matchesQuery =
        !q ||
        doc.title.toLowerCase().includes(q) ||
        doc.fileName.toLowerCase().includes(q) ||
        doc.summary.toLowerCase().includes(q) ||
        doc.tags.some((t) => t.toLowerCase().includes(q));
      const matchesType = typeFilter === "All" || doc.type === typeFilter;
      const matchesDept = deptFilter === "All" || doc.department === deptFilter;
      const matchesProject =
        projectFilter === "All" || doc.project === projectFilter;
      const matchesCategory =
        categoryFilter === "All" || doc.category === categoryFilter;
      const matchesDate =
        dateFilter === "all" ||
        (dateFilter === "recent" && doc.uploadedAt >= "2026-10-01") ||
        (dateFilter === "archive" && doc.uploadedAt < "2026-10-01");

      return (
        matchesQuery &&
        matchesType &&
        matchesDept &&
        matchesProject &&
        matchesCategory &&
        matchesDate
      );
    });
  }, [
    documents,
    search,
    typeFilter,
    deptFilter,
    projectFilter,
    categoryFilter,
    dateFilter,
  ]);

  const resetFilters = () => {
    setSearch("");
    setTypeFilter("All");
    setDeptFilter("All");
    setProjectFilter("All");
    setCategoryFilter("All");
    setDateFilter("all");
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-semibold text-text-main tracking-tight">
              Knowledge Library
            </h2>
            <Badge variant="default">{filteredDocs.length} Documents</Badge>
          </div>
          <p className="text-xs sm:text-sm text-text-muted mt-0.5">
            Centralized, searchable repository of organizational reports, RFCs, transcripts, and datasets.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-border-subtle bg-bg-card p-1">
            <button
              type="button"
              onClick={() => setView("grid")}
              className={cn(
                "rounded-lg p-1.5 transition-colors",
                view === "grid"
                  ? "bg-primary/20 text-primary"
                  : "text-text-muted hover:text-text-main"
              )}
              aria-label="Grid view"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              className={cn(
                "rounded-lg p-1.5 transition-colors",
                view === "list"
                  ? "bg-primary/20 text-primary"
                  : "text-text-muted hover:text-text-main"
              )}
              aria-label="List view"
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          <Button onClick={() => navigate("/documents")}>
            <FileUp className="h-4 w-4" />
            <span>Upload Document</span>
          </Button>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-all",
              categoryFilter === cat
                ? "border-primary bg-primary/15 text-text-main"
                : "border-border-subtle bg-bg-card text-text-muted hover:text-text-main"
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Search & Multi-Facet Filter Bar */}
      <div className="rounded-2xl border border-border-subtle bg-bg-card p-4 shadow-card space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search titles, tags, or summaries..."
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="w-full h-10 rounded-xl border border-border-subtle bg-bg-base px-3 text-xs text-text-main focus:outline-none focus:border-primary"
              aria-label="Filter by project"
            >
              {projects.map((p) => (
                <option key={p} value={p}>
                  Project: {p}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value as (typeof DEPARTMENTS)[number])}
              className="w-full h-10 rounded-xl border border-border-subtle bg-bg-base px-3 text-xs text-text-main focus:outline-none focus:border-primary"
              aria-label="Filter by department"
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  Dept: {d}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as "all" | "recent" | "archive")}
              className="w-full h-10 rounded-xl border border-border-subtle bg-bg-base px-3 text-xs text-text-main focus:outline-none focus:border-primary"
              aria-label="Filter by date"
            >
              <option value="all">Date: All Time</option>
              <option value="recent">Last 90 Days</option>
              <option value="archive">Older Archive</option>
            </select>
          </div>

          <div className="md:col-span-2 flex items-center justify-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="w-full"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </Button>
          </div>
        </div>

        {/* File Type Chips */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="inline-flex items-center gap-1 text-xs text-text-muted mr-1">
            <Filter className="h-3.5 w-3.5" />
            Format:
          </span>
          {DOC_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setTypeFilter(type)}
              className={cn(
                "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                typeFilter === type
                  ? "border-accent/50 bg-accent/15 text-accent"
                  : "border-border-subtle bg-bg-base/60 text-text-muted hover:text-text-main"
              )}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Documents Collection */}
      {filteredDocs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-subtle bg-bg-card/60 p-12 text-center">
          <p className="text-sm font-medium text-text-main">
            No knowledge documents match these filters.
          </p>
          <p className="text-xs text-text-muted mt-1">
            Try clearing filters or uploading a new PDF, DOCX, TXT, or CSV file.
          </p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={resetFilters}>
            Clear All Filters
          </Button>
        </div>
      ) : view === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredDocs.map((doc) => (
            <DocumentCard
              key={doc.id}
              doc={doc}
              view="grid"
              onInspect={(d) => setSelectedDocModalId(d.id)}
              onDelete={async (d) => {
                try {
                  await deleteDocument(d.id);
                  showToast({
                    title: "Document removed",
                    description: `${d.fileName} removed from workspace index.`,
                    variant: "warning",
                  });
                } catch (err) {
                  showToast({
                    title: "Delete failed",
                    description:
                      err instanceof Error ? err.message : "Could not delete document.",
                    variant: "error",
                  });
                }
              }}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredDocs.map((doc) => (
            <DocumentCard
              key={doc.id}
              doc={doc}
              view="list"
              onInspect={(d) => setSelectedDocModalId(d.id)}
              onDelete={async (d) => {
                try {
                  await deleteDocument(d.id);
                  showToast({
                    title: "Document removed",
                    description: `${d.fileName} removed from workspace index.`,
                    variant: "warning",
                  });
                } catch (err) {
                  showToast({
                    title: "Delete failed",
                    description:
                      err instanceof Error ? err.message : "Could not delete document.",
                    variant: "error",
                  });
                }
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
