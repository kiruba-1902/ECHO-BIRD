import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { useToast } from "@/hooks/useToast";
import { ToastVariant } from "@/context/ToastContext";

const VARIANT_STYLES: Record<ToastVariant, { icon: typeof Info; ring: string }> = {
  default: { icon: Info, ring: "border-border-subtle" },
  info: { icon: Info, ring: "border-accent/40" },
  success: { icon: CheckCircle2, ring: "border-emerald-500/40" },
  warning: { icon: AlertTriangle, ring: "border-amber-500/40" },
  error: { icon: XCircle, ring: "border-rose-500/40" },
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-full max-w-sm pointer-events-none px-4 sm:px-0"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const { icon: Icon, ring } = VARIANT_STYLES[toast.variant];
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border ${ring} bg-bg-card/95 backdrop-blur-md p-3.5 shadow-card`}
            >
              <Icon className="h-4 w-4 mt-0.5 shrink-0 text-accent" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-text-main">{toast.title}</p>
                {toast.description && (
                  <p className="text-xs text-text-muted mt-0.5 leading-relaxed">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                onClick={() => dismissToast(toast.id)}
                className="text-text-muted hover:text-text-main transition-colors"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
