import React, { useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { Navbar } from "@/components/Navbar";
import { Modal } from "@/components/Modal";
import { ToastContainer } from "@/components/Toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAppState } from "@/hooks/useAppState";
import { useNavigate } from "react-router-dom";
import { formatFileSize } from "@/utils/formatters";
import { Cpu, Database, GitBranch, MessageSquare } from "lucide-react";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { documents, selectedDocModalId, setSelectedDocModalId } = useAppState();
  const [helpOpen, setHelpOpen] = useState(false);
  const navigate = useNavigate();

  const inspectedDoc = documents.find((d) => d.id === selectedDocModalId) ?? null;

  return (
    <div className="flex min-h-screen bg-bg-base text-text-main">
      <Sidebar onOpenHelp={() => setHelpOpen(true)} />

      <div className="flex flex-1 flex-col min-w-0">
        <Navbar />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Global Document Preview Modal */}
      <Modal
        open={Boolean(inspectedDoc)}
        onOpenChange={(open) => !open && setSelectedDocModalId(null)}
        title={inspectedDoc?.title ?? "Document Preview"}
        subtitle={
          inspectedDoc
            ? `${inspectedDoc.fileName} • ${inspectedDoc.project} • ${inspectedDoc.department}`
            : undefined
        }
      >
        {inspectedDoc && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default">{inspectedDoc.type}</Badge>
              <Badge variant="cyan">{inspectedDoc.status}</Badge>
              <Badge variant="neutral">
                {formatFileSize(inspectedDoc.sizeBytes)}
              </Badge>
              <Badge variant="neutral">
                {inspectedDoc.chunksCount} vector chunks
              </Badge>
              <Badge variant="neutral">
                {inspectedDoc.connectionsCount} graph links
              </Badge>
            </div>

            <div className="rounded-xl border border-border-subtle bg-bg-elevated/60 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mb-1">
                AI Executive Summary
              </p>
              <p className="text-sm text-text-main leading-relaxed">
                {inspectedDoc.summary}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mb-2">
                Extracted Text Preview
              </p>
              <pre className="whitespace-pre-wrap rounded-xl border border-border-subtle bg-bg-base p-4 font-mono text-xs text-text-main/90 leading-relaxed max-h-64 overflow-y-auto">
                {inspectedDoc.extractedText}
              </pre>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {inspectedDoc.tags.map((tag) => (
                <Badge key={tag} variant="secondary">
                  #{tag}
                </Badge>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border-subtle text-xs text-text-muted">
              <span>
                Author: <strong className="text-text-main">{inspectedDoc.author}</strong> • Uploaded{" "}
                {inspectedDoc.relativeDate}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setSelectedDocModalId(null);
                    navigate("/graph");
                  }}
                >
                  Explore in Graph
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    const title = inspectedDoc.title;
                    setSelectedDocModalId(null);
                    navigate(`/chat?q=${encodeURIComponent(`Summarize key decisions in ${title}`)}`);
                  }}
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Ask AI about this doc
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Help & Architecture Integration Modal */}
      <Modal
        open={helpOpen}
        onOpenChange={setHelpOpen}
        title="Eco Bird Help & System Architecture"
        subtitle="Frontend intelligence workspace ready for FastAPI, Vector DB & Knowledge Graph integration"
      >
        <div className="space-y-4 text-sm text-text-muted">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-border-subtle bg-bg-elevated/60 p-3.5">
              <Cpu className="h-5 w-5 text-primary mb-2" />
              <p className="font-semibold text-text-main text-xs">Simulated AI Layer</p>
              <p className="text-xs mt-1">
                Queries run through <code className="text-accent">src/services/memoraApi.ts</code> using live workspace documents.
              </p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-bg-elevated/60 p-3.5">
              <Database className="h-5 w-5 text-accent mb-2" />
              <p className="font-semibold text-text-main text-xs">Vector & RAG Ready</p>
              <p className="text-xs mt-1">
                Designed for FastAPI + Qdrant/Pinecone hybrid BM25 + dense retrieval with citations.
              </p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-bg-elevated/60 p-3.5">
              <GitBranch className="h-5 w-5 text-emerald-400 mb-2" />
              <p className="font-semibold text-text-main text-xs">Knowledge Graph</p>
              <p className="text-xs mt-1">
                Entity schema maps Employees, Projects, Decisions, Documents, Meetings & Issues.
              </p>
            </div>
          </div>
          <p className="text-xs leading-relaxed">
            Keyboard tip: Press <kbd className="rounded bg-bg-elevated px-1.5 py-0.5 text-text-main border border-border-subtle">Enter</kbd> in the top search bar from any page to launch an AI Knowledge Chat query.
          </p>
        </div>
      </Modal>

      <ToastContainer />
    </div>
  );
}
