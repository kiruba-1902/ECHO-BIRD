import { ChatMessageItem } from "@/types/memora";
import { SourceCitation } from "@/components/SourceCitation";
import { Badge } from "@/components/ui/badge";
import {
  Check,
  Copy,
  RefreshCw,
  Sparkles,
  User,
} from "lucide-react";
import { useState } from "react";
import { motion } from "framer-motion";

interface ChatMessageProps {
  message: ChatMessageItem;
  onOpenSource: (documentId: string) => void;
  onFollowUp: (question: string) => void;
  onRegenerate?: () => void;
}

function renderFormattedText(text: string) {
  return text.split("\n").map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return (
      <p key={i} className={line.trim() === "" ? "h-2" : "leading-relaxed"}>
        {parts.map((part, j) => {
          if (part.startsWith("**") && part.endsWith("**")) {
            return (
              <strong key={j} className="font-semibold text-text-main">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith("`") && part.endsWith("`")) {
            return (
              <code
                key={j}
                className="rounded bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-accent border border-border-subtle"
              >
                {part.slice(1, -1)}
              </code>
            );
          }
          return <span key={j}>{part}</span>;
        })}
      </p>
    );
  });
}

export function ChatMessage({
  message,
  onOpenSource,
  onFollowUp,
  onRegenerate,
}: ChatMessageProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (message.role === "user") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-end"
      >
        <div className="flex items-start gap-3 max-w-2xl">
          <div className="rounded-2xl rounded-tr-sm bg-gradient-to-br from-primary/25 to-secondary/20 border border-primary/35 px-4 py-3 text-sm text-text-main">
            {message.content}
          </div>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-bg-elevated border border-border-subtle text-text-muted">
            <User className="h-4 w-4" />
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-border-subtle bg-bg-card p-5 shadow-card"
    >
      {/* Assistant Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-border-subtle">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent text-white shadow-sm">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="text-sm font-semibold text-text-main">
            Eco Bird Answer
          </span>
          {typeof message.confidence === "number" && message.confidence > 0 && (
            <Badge variant="cyan">{message.confidence}% Confidence</Badge>
          )}
          {message.isSimulated && (
            <Badge variant="neutral">Simulated RAG Preview</Badge>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-elevated/60 px-2.5 py-1 text-xs text-text-muted hover:text-text-main hover:border-primary/40 transition-colors"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
          {onRegenerate && (
            <button
              type="button"
              onClick={onRegenerate}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-elevated/60 px-2.5 py-1 text-xs text-text-muted hover:text-text-main hover:border-primary/40 transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Regenerate</span>
            </button>
          )}
        </div>
      </div>

      {/* Sources (Perplexity-style top source strip) */}
      {message.sources && message.sources.length > 0 && (
        <div className="mb-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mb-2">
            Sources ({message.sources.length})
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {message.sources.map((source, idx) => (
              <SourceCitation
                key={source.id}
                source={source}
                index={idx}
                onOpenSource={onOpenSource}
              />
            ))}
          </div>
        </div>
      )}

      {/* Answer Body */}
      <div className="text-sm text-text-main/95 space-y-1.5">
        {renderFormattedText(message.content)}
      </div>

      {/* Follow-up Questions */}
      {message.followUps && message.followUps.length > 0 && (
        <div className="mt-5 pt-4 border-t border-border-subtle">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mb-2">
            Related Follow-ups
          </p>
          <div className="flex flex-wrap gap-2">
            {message.followUps.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onFollowUp(q)}
                className="rounded-lg border border-border-subtle bg-bg-elevated/50 px-3 py-1.5 text-xs text-text-muted hover:text-text-main hover:border-primary/50 hover:bg-primary/10 transition-all text-left"
              >
                + {q}
              </button>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
