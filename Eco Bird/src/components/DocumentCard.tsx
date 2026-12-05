import { KnowledgeDocument } from "@/types/memora";
import { Badge } from "@/components/ui/badge";
import { formatFileSize } from "@/utils/formatters";
import {
  FileSpreadsheet,
  FileText,
  FileType2,
  GitFork,
  Layers,
  Trash2,
} from "lucide-react";

interface DocumentCardProps {
  doc: KnowledgeDocument;
  view?: "grid" | "list";
  onInspect: (doc: KnowledgeDocument) => void;
  onDelete?: (doc: KnowledgeDocument) => void;
}

const FILE_TYPE_ICON = {
  PDF: { icon: FileText, color: "text-rose-400 bg-rose-500/10 border-rose-500/25" },
  DOCX: { icon: FileType2, color: "text-indigo-400 bg-secondary/10 border-secondary/25" },
  TXT: { icon: FileText, color: "text-accent bg-accent/10 border-accent/25" },
  CSV: { icon: FileSpreadsheet, color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/25" },
};

const STATUS_BADGE = {
  Indexed: "success",
  Processing: "cyan",
  Queued: "neutral",
  Outdated: "warning",
} as const;

export function DocumentCard({
  doc,
  view = "grid",
  onInspect,
  onDelete,
}: DocumentCardProps) {
  const typeMeta = FILE_TYPE_ICON[doc.type];
  const Icon = typeMeta.icon;

  if (view === "list") {
    return (
      <div
        onClick={() => onInspect(doc)}
        className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-border-subtle bg-bg-card px-4 py-3.5 hover:border-primary/40 transition-all cursor-pointer"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${typeMeta.color}`}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-text-main truncate group-hover:text-primary transition-colors">
                {doc.title}
              </p>
              <Badge variant={STATUS_BADGE[doc.status]}>{doc.status}</Badge>
            </div>
            <p className="text-xs text-text-muted truncate mt-0.5">
              {doc.fileName} • {doc.project} • {doc.department}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs text-text-muted shrink-0">
          <span className="hidden md:inline-flex items-center gap-1">
            <Layers className="h-3.5 w-3.5" />
            {doc.chunksCount} chunks
          </span>
          <span className="hidden lg:inline-flex items-center gap-1">
            <GitFork className="h-3.5 w-3.5" />
            {doc.connectionsCount} links
          </span>
          <span>{formatFileSize(doc.sizeBytes)}</span>
          <span>{doc.relativeDate}</span>
          {onDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(doc);
              }}
              className="p-1.5 rounded-lg text-text-muted hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
              aria-label={`Delete ${doc.title}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={() => onInspect(doc)}
      className="group flex flex-col justify-between rounded-xl border border-border-subtle bg-bg-card p-4 shadow-card hover:border-primary/45 transition-all cursor-pointer"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-lg border ${typeMeta.color}`}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div className="flex items-center gap-1.5">
            <Badge variant={STATUS_BADGE[doc.status]}>{doc.status}</Badge>
            {onDelete && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(doc);
                }}
                className="p-1 rounded-md text-text-muted opacity-0 group-hover:opacity-100 hover:text-rose-400 hover:bg-rose-500/10 transition-all"
                aria-label={`Delete ${doc.title}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <h4 className="mt-3.5 text-sm font-semibold text-text-main group-hover:text-primary transition-colors line-clamp-1">
          {doc.title}
        </h4>
        <p className="text-[11px] font-mono text-text-muted mt-0.5 truncate">
          {doc.fileName}
        </p>
        <p className="mt-2.5 text-xs text-text-muted line-clamp-2 leading-relaxed">
          {doc.summary}
        </p>
      </div>

      <div className="mt-4 pt-3 border-t border-border-subtle">
        <div className="flex flex-wrap gap-1.5 mb-2.5">
          <Badge variant="default">{doc.project}</Badge>
          <Badge variant="neutral">{doc.department}</Badge>
        </div>
        <div className="flex items-center justify-between text-[11px] text-text-muted">
          <span>
            {doc.chunksCount} chunks • {doc.connectionsCount} links
          </span>
          <span>{doc.relativeDate}</span>
        </div>
      </div>
    </div>
  );
}
