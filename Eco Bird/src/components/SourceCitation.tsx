import { CitationSource } from "@/types/memora";
import { ArrowUpRight, FileText } from "lucide-react";

interface SourceCitationProps {
  source: CitationSource;
  index: number;
  onOpenSource: (documentId: string) => void;
}

export function SourceCitation({
  source,
  index,
  onOpenSource,
}: SourceCitationProps) {
  return (
    <button
      type="button"
      onClick={() => onOpenSource(source.documentId)}
      className="group text-left rounded-xl border border-border-subtle bg-bg-elevated/60 hover:bg-bg-elevated hover:border-primary/45 p-3 transition-all flex flex-col justify-between gap-2"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-primary/20 text-[11px] font-semibold text-primary">
            {index + 1}
          </span>
          <span className="text-xs font-medium text-text-main truncate group-hover:text-primary transition-colors">
            {source.fileName}
          </span>
        </div>
        <ArrowUpRight className="h-3.5 w-3.5 text-text-muted group-hover:text-accent shrink-0 transition-colors" />
      </div>

      <p className="text-[11px] text-text-muted line-clamp-2 leading-relaxed">
        {source.excerpt}
      </p>

      <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
        <span className="inline-flex items-center gap-1 text-text-muted">
          <FileText className="h-3 w-3 text-secondary" />
          {source.dateLabel}
        </span>
        <span className="rounded-full bg-accent/15 border border-accent/30 px-2 py-0.5 text-[10px] font-semibold text-accent">
          {source.relevance}% Relevance
        </span>
      </div>
    </button>
  );
}
