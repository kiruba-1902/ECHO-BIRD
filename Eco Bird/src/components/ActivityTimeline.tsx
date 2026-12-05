import { ActivityEvent } from "@/types/memora";
import {
  FileUp,
  GitBranch,
  Lightbulb,
  MessageSquare,
  Scale,
} from "lucide-react";

const EVENT_ICON = {
  upload: { icon: FileUp, color: "text-indigo-400 bg-secondary/15 border-secondary/30" },
  discovery: { icon: Lightbulb, color: "text-accent bg-accent/15 border-accent/30" },
  decision: { icon: Scale, color: "text-amber-400 bg-amber-500/15 border-amber-500/30" },
  query: { icon: MessageSquare, color: "text-primary bg-primary/15 border-primary/30" },
  graph: { icon: GitBranch, color: "text-emerald-400 bg-emerald-500/15 border-emerald-500/30" },
};

export function ActivityTimeline({ events }: { events: ActivityEvent[] }) {
  return (
    <div className="space-y-4">
      {events.map((event, idx) => {
        const cfg = EVENT_ICON[event.type];
        const Icon = cfg.icon;
        return (
          <div key={event.id} className="relative flex gap-3.5">
            {idx < events.length - 1 && (
              <span
                className="absolute left-4 top-8 -bottom-4 w-px bg-border-subtle"
                aria-hidden="true"
              />
            )}
            <div
              className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${cfg.color}`}
            >
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-text-main truncate">
                  {event.title}
                </p>
                <span className="text-[11px] text-text-muted shrink-0">
                  {event.timestamp}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-text-muted leading-relaxed">
                {event.description}
              </p>
              <p className="mt-1 text-[11px] text-text-muted/80">
                By <span className="text-text-main/90 font-medium">{event.actor}</span>
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
