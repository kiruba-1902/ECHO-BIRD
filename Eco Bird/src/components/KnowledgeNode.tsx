import { Handle, NodeProps, Position } from "@xyflow/react";
import { GraphEntityDetails, GraphEntityType } from "@/types/memora";
import {
  AlertOctagon,
  Calendar,
  FileText,
  FolderKanban,
  Scale,
  User,
} from "lucide-react";
import { cn } from "@/utils/cn";

export const ENTITY_STYLES: Record<
  GraphEntityType,
  {
    color: string;
    bg: string;
    border: string;
    dot: string;
    icon: typeof User;
    label: string;
  }
> = {
  Employee: {
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/40",
    dot: "#34D399",
    icon: User,
    label: "Employee",
  },
  Project: {
    color: "text-primary",
    bg: "bg-primary/15",
    border: "border-primary/50",
    dot: "#8B5CF6",
    icon: FolderKanban,
    label: "Project",
  },
  Decision: {
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/40",
    dot: "#FBBF24",
    icon: Scale,
    label: "Decision",
  },
  Document: {
    color: "text-accent",
    bg: "bg-accent/10",
    border: "border-accent/40",
    dot: "#22D3EE",
    icon: FileText,
    label: "Document",
  },
  Meeting: {
    color: "text-indigo-400",
    bg: "bg-secondary/15",
    border: "border-secondary/45",
    dot: "#6366F1",
    icon: Calendar,
    label: "Meeting",
  },
  TechnicalIssue: {
    color: "text-rose-400",
    bg: "bg-rose-500/10",
    border: "border-rose-500/45",
    dot: "#FB7185",
    icon: AlertOctagon,
    label: "Technical Issue",
  },
};

export function KnowledgeNode({ data, selected }: NodeProps) {
  const entity = data as unknown as GraphEntityDetails;
  const style = ENTITY_STYLES[entity.type] ?? ENTITY_STYLES.Document;
  const Icon = style.icon;

  return (
    <div
      className={cn(
        "min-w-[190px] max-w-[230px] rounded-xl border bg-bg-card/95 backdrop-blur-md px-3.5 py-2.5 shadow-card transition-all",
        style.border,
        selected && "ring-2 ring-primary shadow-glow scale-[1.03]"
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !bg-primary !border-2 !border-bg-card"
      />
      <div className="flex items-center gap-2.5">
        <div
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border",
            style.bg,
            style.border,
            style.color
          )}
        >
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <span
            className={cn(
              "block text-[10px] font-semibold uppercase tracking-wider",
              style.color
            )}
          >
            {style.label}
          </span>
          <p className="text-xs font-semibold text-text-main truncate">
            {entity.label}
          </p>
        </div>
      </div>
      <p className="mt-1.5 text-[11px] text-text-muted truncate">
        {entity.subtitle}
      </p>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !bg-accent !border-2 !border-bg-card"
      />
    </div>
  );
}
