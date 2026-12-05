import { AlertTriangle, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ExternalAiConsentModalProps {
  open: boolean;
  modelName?: string;
  actionLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ExternalAiConsentModal({
  open,
  modelName = "qwen3.5-397b",
  actionLabel = "Send Request",
  onCancel,
  onConfirm,
}: ExternalAiConsentModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="external-ai-consent-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-amber-500/40 bg-bg-card p-6 shadow-card space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <h3
              id="external-ai-consent-title"
              className="text-base font-semibold text-text-main"
            >
              Confirm External AI Processing
            </h3>
            <p className="text-xs text-text-muted mt-1 leading-relaxed">
              This workspace is currently configured to use{" "}
              <span className="font-semibold text-amber-200">
                Adaption AI ({modelName})
              </span>
              . Proceeding will send your query and relevant retrieved excerpts from
              your private documents to an external AI service outside this LAN host.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
          <span>
            Do not proceed if the matched documents contain confidential material
            that must stay strictly on-premise (switch <code>AI_PROVIDER=ollama</code>{" "}
            for local-only processing).
          </span>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={onConfirm}
            className="bg-amber-600 hover:bg-amber-500 text-white"
          >
            {actionLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
