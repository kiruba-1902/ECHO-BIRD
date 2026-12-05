import React, { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CloudUpload,
  FileSpreadsheet,
  FileText,
  FileType2,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Tag,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAppState } from "@/hooks/useAppState";
import { useToast } from "@/hooks/useToast";
import { MEMORA_BACKEND_CONFIG, uploadDocument } from "@/services/memoraApi";
import { Department, DocumentType, KnowledgeDocument } from "@/types/memora";
import { cn } from "@/utils/cn";
import { formatFileSize } from "@/utils/formatters";

interface UploadJob {
  id: string;
  fileName: string;
  type: DocumentType;
  sizeBytes: number;
  progress: number;
  stage: "Uploading" | "Processing & Embedding" | "Extracting Text" | "Chunking & Linking" | "Indexed" | "Failed";
  error?: string;
}

const SUPPORTED_EXTENSIONS = [".pdf", ".docx", ".txt", ".csv"];

function detectType(name: string): DocumentType {
  const lower = name.toLowerCase();
  if (lower.endsWith(".docx")) return "DOCX";
  if (lower.endsWith(".csv")) return "CSV";
  if (lower.endsWith(".txt")) return "TXT";
  return "PDF";
}

function isSupportedFile(name: string): boolean {
  const lower = name.toLowerCase();
  return SUPPORTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function DocumentsPage() {
  const {
    documents,
    documentsLoading,
    documentsError,
    refreshDocuments,
    addDocument,
    deleteDocument,
    addActivity,
  } = useAppState();
  const { showToast } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadJobs, setUploadJobs] = useState<UploadJob[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>(documents[0]?.id ?? "");
  const [projectInput, setProjectInput] = useState("Project Nova");
  const [deptInput, setDeptInput] = useState<Department>("Engineering");
  const [newTag, setNewTag] = useState("");
  const [customTags, setCustomTags] = useState<Record<string, string[]>>({});
  const [deletingDocId, setDeletingDocId] = useState<string | null>(null);

  const isSimulated = MEMORA_BACKEND_CONFIG.mode === "simulated";
  const selectedDoc =
    documents.find((d) => d.id === selectedDocId) ?? documents[0];

  const startSimulatedUpload = (
    files: Array<{ name: string; size: number; textPreview?: string }>
  ) => {
    files.forEach((file, index) => {
      const jobId = `job-${Date.now()}-${index}`;
      const docType = detectType(file.name);

      setUploadJobs((prev) => [
        {
          id: jobId,
          fileName: file.name,
          type: docType,
          sizeBytes: file.size || 640_000,
          progress: 18,
          stage: "Uploading",
        },
        ...prev,
      ]);

      setTimeout(() => {
        setUploadJobs((prev) =>
          prev.map((j) =>
            j.id === jobId
              ? { ...j, progress: 54, stage: "Extracting Text" }
              : j
          )
        );
      }, 650);

      setTimeout(() => {
        setUploadJobs((prev) =>
          prev.map((j) =>
            j.id === jobId
              ? { ...j, progress: 86, stage: "Chunking & Linking" }
              : j
          )
        );
      }, 1300);

      setTimeout(() => {
        setUploadJobs((prev) =>
          prev.map((j) =>
            j.id === jobId ? { ...j, progress: 100, stage: "Indexed" } : j
          )
        );

        const newDocId = `doc-${Date.now()}-${index}`;
        const cleanTitle = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
        const created: KnowledgeDocument = {
          id: newDocId,
          title: cleanTitle,
          fileName: file.name,
          type: docType,
          category: "Uploaded Source",
          project: projectInput,
          department: deptInput,
          author: "Aarav Mehta",
          uploadedAt: new Date().toISOString().slice(0, 10),
          relativeDate: "Just now",
          sizeBytes: file.size || 640_000,
          status: "Indexed",
          chunksCount: Math.max(18, Math.round((file.size || 450_000) / 14_000)),
          connectionsCount: 8,
          tags: [projectInput.replace(/\s+/g, ""), docType, deptInput],
          summary: `Automatically parsed and semantically indexed ${file.name} into ${projectInput} organizational memory.`,
          extractedText:
            file.textPreview ||
            `[EXTRACTED CONTENT — ${file.name}]\nDocument parsed cleanly by Eco Bird ingestion pipeline.\nKey entities extracted: ${projectInput}, ${deptInput}, Aarav Mehta.\nSemantic vectors stored and linked to existing knowledge graph clusters.`,
          accessCount: 1,
        };

        addDocument(created);
        setSelectedDocId(newDocId);
        addActivity({
          title: `Indexed ${file.name}`,
          description: `Extracted ${created.chunksCount} semantic chunks and linked to ${projectInput}.`,
          actor: "Aarav Mehta",
          timestamp: "Just now",
          type: "upload",
        });
        showToast({
          title: `${file.name} indexed`,
          description: "Ready for AI Knowledge Chat citations.",
          variant: "success",
        });
      }, 1950 + index * 200);
    });
  };

  const uploadRealFile = async (file: File, index: number) => {
    const jobId = `job-${Date.now()}-${index}`;
    const docType = detectType(file.name);

    if (!isSupportedFile(file.name)) {
      const errorMsg = `Unsupported file type for "${file.name}". Supported formats: PDF, DOCX, TXT, CSV.`;
      setUploadJobs((prev) => [
        {
          id: jobId,
          fileName: file.name,
          type: docType,
          sizeBytes: file.size,
          progress: 100,
          stage: "Failed",
          error: errorMsg,
        },
        ...prev,
      ]);
      showToast({
        title: "Unsupported file type",
        description: errorMsg,
        variant: "error",
      });
      return;
    }

    if (file.size === 0) {
      const errorMsg = `"${file.name}" is empty (0 bytes).`;
      setUploadJobs((prev) => [
        {
          id: jobId,
          fileName: file.name,
          type: docType,
          sizeBytes: 0,
          progress: 100,
          stage: "Failed",
          error: errorMsg,
        },
        ...prev,
      ]);
      showToast({
        title: "Empty file",
        description: errorMsg,
        variant: "error",
      });
      return;
    }

    setUploadJobs((prev) => [
      {
        id: jobId,
        fileName: file.name,
        type: docType,
        sizeBytes: file.size,
        progress: 25,
        stage: "Uploading",
      },
      ...prev,
    ]);

    const processingTimer = window.setTimeout(() => {
      setUploadJobs((prev) =>
        prev.map((j) =>
          j.id === jobId && j.stage === "Uploading"
            ? { ...j, progress: 65, stage: "Processing & Embedding" }
            : j
        )
      );
    }, 300);

    try {
      const created = await uploadDocument(file, {
        project: projectInput,
        department: deptInput,
        author: "Workspace Member",
      });
      window.clearTimeout(processingTimer);

      setUploadJobs((prev) =>
        prev.map((j) =>
          j.id === jobId ? { ...j, progress: 100, stage: "Indexed" } : j
        )
      );

      addDocument(created);
      setSelectedDocId(created.id);
      addActivity({
        title: `Indexed ${created.fileName}`,
        description: `Extracted ${created.chunksCount} semantic chunks into ${created.project}.`,
        actor: created.author,
        timestamp: "Just now",
        type: "upload",
      });
      showToast({
        title: `${created.fileName} indexed`,
        description: `${created.chunksCount} chunks stored in Supabase and ready for AI Knowledge Chat.`,
        variant: "success",
      });
    } catch (err) {
      window.clearTimeout(processingTimer);
      const message =
        err instanceof Error ? err.message : `Failed to index ${file.name}.`;
      setUploadJobs((prev) =>
        prev.map((j) =>
          j.id === jobId
            ? { ...j, progress: 100, stage: "Failed", error: message }
            : j
        )
      );
      showToast({
        title: `Failed to index ${file.name}`,
        description: message,
        variant: "error",
      });
    }
  };

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const arr = Array.from(fileList);

    if (!isSimulated) {
      arr.forEach((f, idx) => {
        void uploadRealFile(f, idx);
      });
      return;
    }

    arr.forEach((f) => {
      if (f.type.startsWith("text/") || f.name.endsWith(".txt") || f.name.endsWith(".csv")) {
        const reader = new FileReader();
        reader.onload = () => {
          startSimulatedUpload([
            {
              name: f.name,
              size: f.size,
              textPreview: String(reader.result ?? "").slice(0, 1200),
            },
          ]);
        };
        reader.readAsText(f);
      } else {
        startSimulatedUpload([{ name: f.name, size: f.size }]);
      }
    });
  };

  const handleSampleBatch = () => {
    startSimulatedUpload([
      {
        name: "Q4-Architecture-Review.pdf",
        size: 1_940_000,
        textPreview:
          "[Q4 ARCHITECTURE REVIEW]\nReviewed Project Nova database latency trends and adopted partial composite indexing guidelines from Project Alpha.",
      },
      {
        name: "Sprint-42-Standup-Notes.txt",
        size: 184_000,
        textPreview:
          "[SPRINT 42 NOTES]\nTeam aligned on migrating analytics exports to async worker queues with circuit breakers.",
      },
    ]);
  };

  const handleDeleteDocument = async (doc: KnowledgeDocument) => {
    if (deletingDocId) return;
    setDeletingDocId(doc.id);
    try {
      await deleteDocument(doc.id);
      showToast({
        title: "Document deleted",
        description: `${doc.fileName} and its vector chunks were removed.`,
        variant: "warning",
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : `Could not delete ${doc.fileName}.`;
      showToast({
        title: "Delete failed",
        description: message,
        variant: "error",
      });
    } finally {
      setDeletingDocId(null);
    }
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoc || !newTag.trim()) return;
    const tag = newTag.trim();
    setCustomTags((prev) => ({
      ...prev,
      [selectedDoc.id]: [...(prev[selectedDoc.id] ?? []), tag],
    }));
    setNewTag("");
    showToast({
      title: `Tag "#${tag}" added`,
      variant: "info",
    });
  };

  const mergedTags = selectedDoc
    ? Array.from(
        new Set([...selectedDoc.tags, ...(customTags[selectedDoc.id] ?? [])])
      )
    : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-text-main tracking-tight">
            Document Management & Ingestion
          </h2>
          <p className="text-xs sm:text-sm text-text-muted mt-0.5">
            Upload organizational PDFs, DOCX specs, TXT transcripts, and CSV datasets into Eco Bird&apos;s vector memory.
          </p>
        </div>

        {isSimulated && (
          <Button variant="secondary" onClick={handleSampleBatch}>
            <Sparkles className="h-4 w-4 text-accent" />
            <span>Simulate Batch Upload</span>
          </Button>
        )}
      </div>

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFilesSelected(e.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        className={cn(
          "relative rounded-2xl border-2 border-dashed p-8 text-center transition-all cursor-pointer",
          isDragging
            ? "border-accent bg-accent/10 shadow-glow-cyan"
            : "border-border-subtle bg-bg-card hover:border-primary/60 hover:bg-bg-card/80"
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.docx,.txt,.csv"
          className="hidden"
          onChange={(e) => {
            handleFilesSelected(e.target.files);
            e.target.value = "";
          }}
        />

        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 border border-primary/30 text-primary mb-4">
          <CloudUpload className="h-7 w-7" />
        </div>
        <h3 className="text-base font-semibold text-text-main">
          Drag & drop organizational files here, or click to browse
        </h3>
        <p className="text-xs sm:text-sm text-text-muted mt-1">
          Supports multi-file upload with automatic text extraction, chunking, and Ollama vector indexing
        </p>

        {/* File Type Icons */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-400">
            <FileText className="h-4 w-4" /> PDF Reports
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-secondary/30 bg-secondary/10 px-3 py-1.5 text-xs font-medium text-indigo-400">
            <FileType2 className="h-4 w-4" /> DOCX Specs
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-accent/30 bg-accent/10 px-3 py-1.5 text-xs font-medium text-accent">
            <FileText className="h-4 w-4" /> TXT Transcripts
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-400">
            <FileSpreadsheet className="h-4 w-4" /> CSV Telemetry
          </span>
        </div>

        {/* Target Metadata Selectors */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="mt-6 pt-4 border-t border-border-subtle flex flex-wrap items-center justify-center gap-3"
        >
          <label className="flex items-center gap-2 text-xs text-text-muted">
            <span>Target Project:</span>
            <input
              type="text"
              value={projectInput}
              onChange={(e) => setProjectInput(e.target.value)}
              className="rounded-lg border border-border-subtle bg-bg-base px-2.5 py-1 text-xs text-text-main focus:outline-none focus:border-primary"
            />
          </label>
          <label className="flex items-center gap-2 text-xs text-text-muted">
            <span>Department:</span>
            <select
              value={deptInput}
              onChange={(e) => setDeptInput(e.target.value as Department)}
              className="rounded-lg border border-border-subtle bg-bg-base px-2.5 py-1 text-xs text-text-main focus:outline-none focus:border-primary"
            >
              <option value="Engineering">Engineering</option>
              <option value="Infrastructure">Infrastructure</option>
              <option value="Data Science">Data Science</option>
              <option value="Security">Security</option>
              <option value="Product">Product</option>
              <option value="Operations">Operations</option>
            </select>
          </label>
        </div>
      </div>

      {/* Active Upload Progress Pipeline */}
      {uploadJobs.length > 0 && (
        <div className="rounded-2xl border border-border-subtle bg-bg-card p-5 shadow-card space-y-3">
          <h3 className="text-sm font-semibold text-text-main">
            Ingestion Pipeline Queue ({uploadJobs.length})
          </h3>
          <div className="space-y-2.5">
            {uploadJobs.map((job) => (
              <div
                key={job.id}
                className={cn(
                  "rounded-xl border p-3.5",
                  job.stage === "Failed"
                    ? "border-rose-500/40 bg-rose-500/5"
                    : "border-border-subtle bg-bg-elevated/50"
                )}
              >
                <div className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    {job.stage === "Indexed" ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    ) : job.stage === "Failed" ? (
                      <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
                    ) : (
                      <Loader2 className="h-4 w-4 text-accent animate-spin shrink-0" />
                    )}
                    <span className="font-medium text-text-main truncate">
                      {job.fileName}
                    </span>
                    <Badge variant="neutral">{job.type}</Badge>
                    <span className="text-text-muted">
                      {formatFileSize(job.sizeBytes)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={cn(
                        "font-medium",
                        job.stage === "Failed" ? "text-rose-400" : "text-accent"
                      )}
                    >
                      {job.stage}
                    </span>
                    <span className="text-text-muted">{job.progress}%</span>
                  </div>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-bg-base overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-300",
                      job.stage === "Indexed"
                        ? "bg-emerald-400"
                        : job.stage === "Failed"
                          ? "bg-rose-500"
                          : "bg-gradient-to-r from-primary to-accent"
                    )}
                    style={{ width: `${job.progress}%` }}
                  />
                </div>
                {job.error && (
                  <p className="mt-2 text-xs text-rose-300 break-words">
                    {job.error}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Backend Load Error Banner */}
      {documentsError && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <AlertCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-rose-300">
                Could not load indexed documents
              </p>
              <p className="text-xs text-text-main/90 mt-0.5 break-words">
                {documentsError}
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void refreshDocuments()}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </Button>
        </div>
      )}

      {/* Split View: Document List + Extracted Text & Metadata Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-2xl border border-border-subtle bg-bg-card p-4 shadow-card space-y-2.5 max-h-[540px] overflow-y-auto">
          <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
            <h3 className="text-sm font-semibold text-text-main">
              Workspace Documents ({documents.length})
            </h3>
            <span className="text-[11px] text-text-muted">Click to inspect</span>
          </div>

          {documentsLoading && documents.length === 0 ? (
            <div className="py-10 flex flex-col items-center justify-center text-center gap-2 text-text-muted">
              <Loader2 className="h-5 w-5 animate-spin text-accent" />
              <p className="text-xs">Loading indexed documents from Supabase...</p>
            </div>
          ) : documents.length === 0 ? (
            <div className="py-10 text-center px-3">
              <p className="text-sm font-medium text-text-main">
                No documents indexed yet
              </p>
              <p className="text-xs text-text-muted mt-1">
                Upload a PDF, DOCX, TXT, or CSV file above to store searchable chunks in Supabase.
              </p>
            </div>
          ) : (
            documents.map((doc) => {
              const active = selectedDoc?.id === doc.id;
              return (
                <div
                  key={doc.id}
                  onClick={() => setSelectedDocId(doc.id)}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-xl border p-3 cursor-pointer transition-all",
                    active
                      ? "border-primary/50 bg-primary/10"
                      : "border-border-subtle bg-bg-elevated/35 hover:border-primary/30"
                  )}
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-text-main truncate">
                      {doc.title}
                    </p>
                    <p className="text-[11px] text-text-muted truncate mt-0.5">
                      {doc.fileName} • {doc.project} • {doc.status}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={deletingDocId === doc.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleDeleteDocument(doc);
                    }}
                    className="p-1.5 rounded-lg text-text-muted hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0 disabled:opacity-50"
                    aria-label={`Delete ${doc.title}`}
                  >
                    {deletingDocId === doc.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Inspector Pane */}
        <div className="lg:col-span-7 rounded-2xl border border-border-subtle bg-bg-card p-5 shadow-card">
          {selectedDoc ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-border-subtle">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-text-main">
                      {selectedDoc.title}
                    </h3>
                    <Badge variant="cyan">{selectedDoc.status}</Badge>
                  </div>
                  <p className="text-xs font-mono text-text-muted mt-0.5">
                    {selectedDoc.fileName} • {formatFileSize(selectedDoc.sizeBytes)}
                  </p>
                </div>
                <Badge variant="default">{selectedDoc.type}</Badge>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="rounded-xl border border-border-subtle bg-bg-elevated/45 p-2.5">
                  <span className="text-text-muted block text-[10px] uppercase">Project</span>
                  <span className="font-semibold text-text-main">{selectedDoc.project}</span>
                </div>
                <div className="rounded-xl border border-border-subtle bg-bg-elevated/45 p-2.5">
                  <span className="text-text-muted block text-[10px] uppercase">Department</span>
                  <span className="font-semibold text-text-main">{selectedDoc.department}</span>
                </div>
                <div className="rounded-xl border border-border-subtle bg-bg-elevated/45 p-2.5">
                  <span className="text-text-muted block text-[10px] uppercase">Chunks</span>
                  <span className="font-semibold text-text-main">{selectedDoc.chunksCount}</span>
                </div>
                <div className="rounded-xl border border-border-subtle bg-bg-elevated/45 p-2.5">
                  <span className="text-text-muted block text-[10px] uppercase">Author</span>
                  <span className="font-semibold text-text-main truncate block">{selectedDoc.author}</span>
                </div>
              </div>

              {/* Tags Manager */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mb-2 flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5" />
                  Metadata Tags
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {mergedTags.map((tag) => (
                    <Badge key={tag} variant="secondary">
                      #{tag}
                    </Badge>
                  ))}
                  <form onSubmit={handleAddTag} className="inline-flex items-center gap-1">
                    <input
                      type="text"
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      placeholder="Add tag..."
                      className="w-24 rounded-full border border-border-subtle bg-bg-base px-2.5 py-0.5 text-[11px] text-text-main focus:outline-none focus:border-primary"
                    />
                    <button
                      type="submit"
                      className="rounded-full border border-border-subtle bg-bg-elevated p-1 text-text-muted hover:text-text-main"
                      aria-label="Add tag"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </form>
                </div>
              </div>

              {/* Extracted Text Preview */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mb-2">
                  Extracted Text Preview
                </p>
                <pre className="whitespace-pre-wrap rounded-xl border border-border-subtle bg-bg-base p-4 font-mono text-xs text-text-main/90 leading-relaxed max-h-60 overflow-y-auto">
                  {selectedDoc.extractedText}
                </pre>
              </div>
            </div>
          ) : (
            <p className="text-sm text-text-muted">
              {documents.length === 0
                ? "Upload and index a document to inspect its metadata and extracted chunks."
                : "Select a document to inspect."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
