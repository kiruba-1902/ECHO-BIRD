import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";
import { cn } from "@/utils/cn";

interface StatCardProps {
  label: string;
  value: string | number;
  delta?: string;
  icon: LucideIcon;
  accentColor?: "primary" | "secondary" | "cyan" | "emerald";
  onClick?: () => void;
}

const ACCENT_MAP = {
  primary: "text-primary bg-primary/10 border-primary/25",
  secondary: "text-indigo-400 bg-secondary/10 border-secondary/25",
  cyan: "text-accent bg-accent/10 border-accent/25",
  emerald: "text-emerald-400 bg-emerald-500/10 border-emerald-500/25",
};

export function StatCard({
  label,
  value,
  delta,
  icon: Icon,
  accentColor = "primary",
  onClick,
}: StatCardProps) {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18 }}
      onClick={onClick}
      className={cn(
        "group rounded-xl border border-border-subtle bg-bg-card p-5 shadow-card transition-colors hover:border-primary/40",
        onClick && "cursor-pointer"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
            {label}
          </p>
          <p className="mt-2.5 text-2xl sm:text-3xl font-semibold tracking-tight text-text-main">
            {value}
          </p>
          {delta && (
            <p className="mt-1.5 text-xs text-emerald-400 font-medium">{delta}</p>
          )}
        </div>
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-transform group-hover:scale-105",
            ACCENT_MAP[accentColor]
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </motion.div>
  );
}
