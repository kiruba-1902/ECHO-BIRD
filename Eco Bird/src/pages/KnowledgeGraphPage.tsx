import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Background,
  BackgroundVariant,
  Controls,
  Edge,
  MiniMap,
  Node,
  ReactFlow,
  useEdgesState,
  useNodesState,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight,
  Filter,
  MessageSquare,
  Network,
  RotateCcw,
} from "lucide-react";
import { ENTITY_STYLES, KnowledgeNode } from "@/components/KnowledgeNode";
import { SearchBar } from "@/components/SearchBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  GRAPH_ENTITY_DETAILS,
  INITIAL_GRAPH_EDGES,
  INITIAL_GRAPH_NODES,
} from "@/data/mockData";
import { GraphEntityType } from "@/types/memora";
import { cn } from "@/utils/cn";

const NODE_TYPES = { knowledge: KnowledgeNode };

const ALL_ENTITY_TYPES: GraphEntityType[] = [
  "Project",
  "Employee",
  "Decision",
  "Document",
  "Meeting",
  "TechnicalIssue",
];

export function KnowledgeGraphPage() {
  const navigate = useNavigate();
  const [nodes, setNodes, onNodesChange] = useNodesState(INITIAL_GRAPH_NODES);
  const [edges, setEdges, onEdgesChange] = useEdgesState(INITIAL_GRAPH_EDGES);
  const [activeTypes, setActiveTypes] = useState<GraphEntityType[]>(ALL_ENTITY_TYPES);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string>("issue-db");

  const toggleType = (type: GraphEntityType) => {
    setActiveTypes((prev) =>
      prev.includes(type)
        ? prev.length > 1
          ? prev.filter((t) => t !== type)
          : prev
        : [...prev, type]
    );
  };

  const filteredNodes: Node[] = useMemo(() => {
    const q = search.toLowerCase().trim();
    return nodes
      .filter((n) => {
        const entity = GRAPH_ENTITY_DETAILS[n.id];
        if (!entity) return false;
        const typeMatch = activeTypes.includes(entity.type);
        const queryMatch =
          !q ||
          entity.label.toLowerCase().includes(q) ||
          entity.subtitle.toLowerCase().includes(q) ||
          entity.description.toLowerCase().includes(q);
        return typeMatch && queryMatch;
      })
      .map((n) => ({
        ...n,
        selected: n.id === selectedId,
      }));
  }, [nodes, activeTypes, search, selectedId]);

  const visibleNodeIds = useMemo(
    () => new Set(filteredNodes.map((n) => n.id)),
    [filteredNodes]
  );

  const filteredEdges: Edge[] = useMemo(() => {
    return edges
      .filter(
        (e) => visibleNodeIds.has(e.source) && visibleNodeIds.has(e.target)
      )
      .map((e) => {
        const isConnected = e.source === selectedId || e.target === selectedId;
        return {
          ...e,
          animated: isConnected || e.animated,
          style: {
            stroke: isConnected ? "#22D3EE" : "#3B4A66",
            strokeWidth: isConnected ? 2.4 : 1.4,
          },
          labelStyle: {
            fill: isConnected ? "#F8FAFC" : "#94A3B8",
            fontSize: 10,
            fontWeight: isConnected ? 600 : 400,
          },
          labelBgStyle: {
            fill: "#0D1321",
            fillOpacity: 0.9,
          },
        };
      });
  }, [edges, visibleNodeIds, selectedId]);

  const selectedEntity = GRAPH_ENTITY_DETAILS[selectedId];
  const selectedStyle = selectedEntity
    ? ENTITY_STYLES[selectedEntity.type]
    : ENTITY_STYLES.Document;

  const resetGraph = () => {
    setNodes(INITIAL_GRAPH_NODES);
    setEdges(INITIAL_GRAPH_EDGES);
    setActiveTypes(ALL_ENTITY_TYPES);
    setSearch("");
    setSelectedId("issue-db");
  };

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-semibold text-text-main tracking-tight">
              Organizational Knowledge Graph
            </h2>
            <Badge variant="cyan">13 Entities • 17 Relations</Badge>
          </div>
          <p className="text-xs sm:text-sm text-text-muted mt-0.5">
            Explore how people, projects, decisions, documents, meetings, and technical issues connect across time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-full sm:w-64">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Filter nodes..."
            />
          </div>
          <Button variant="secondary" size="sm" onClick={resetGraph}>
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Layout</span>
          </Button>
        </div>
      </div>

      {/* Entity Type Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border-subtle bg-bg-card px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted mr-1">
          <Filter className="h-3.5 w-3.5" />
          Node Types:
        </span>
        {ALL_ENTITY_TYPES.map((type) => {
          const st = ENTITY_STYLES[type];
          const Icon = st.icon;
          const active = activeTypes.includes(type);
          return (
            <button
              key={type}
              type="button"
              onClick={() => toggleType(type)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all",
                active
                  ? `${st.bg} ${st.border} ${st.color}`
                  : "border-border-subtle bg-transparent text-text-muted opacity-50 hover:opacity-85"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{st.label}</span>
            </button>
          );
        })}
      </div>

      {/* Graph Canvas + Right Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 xl:col-span-9 h-[540px] lg:h-[620px] rounded-2xl border border-border-subtle bg-bg-card overflow-hidden relative shadow-card">
          <ReactFlow
            nodes={filteredNodes}
            edges={filteredEdges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={(_, node) => setSelectedId(node.id)}
            nodeTypes={NODE_TYPES}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            minZoom={0.4}
            maxZoom={1.6}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={20}
              size={1.2}
              color="#263247"
            />
            <Controls />
            <MiniMap
              nodeColor={(n) => {
                const entity = GRAPH_ENTITY_DETAILS[n.id];
                return entity ? ENTITY_STYLES[entity.type].dot : "#8B5CF6";
              }}
              maskColor="rgba(9, 13, 24, 0.72)"
            />
          </ReactFlow>
        </div>

        {/* Right Detail Panel */}
        <aside className="lg:col-span-4 xl:col-span-3 rounded-2xl border border-border-subtle bg-bg-card p-5 shadow-card flex flex-col justify-between">
          {selectedEntity ? (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                      selectedStyle.bg,
                      selectedStyle.border,
                      selectedStyle.color
                    )}
                  >
                    {selectedStyle.label}
                  </span>
                  {selectedEntity.date && (
                    <span className="text-[11px] text-text-muted">
                      {selectedEntity.date}
                    </span>
                  )}
                </div>

                <h3 className="mt-3 text-lg font-semibold text-text-main tracking-tight">
                  {selectedEntity.label}
                </h3>
                <p className="text-xs text-text-muted mt-0.5">
                  {selectedEntity.subtitle}
                </p>
              </div>

              <p className="text-xs sm:text-sm text-text-main/90 leading-relaxed rounded-xl border border-border-subtle bg-bg-elevated/50 p-3.5">
                {selectedEntity.description}
              </p>

              {selectedEntity.metrics && (
                <div className="grid grid-cols-2 gap-2.5">
                  {selectedEntity.metrics.map((m) => (
                    <div
                      key={m.label}
                      className="rounded-xl border border-border-subtle bg-bg-base/60 p-3"
                    >
                      <p className="text-[10px] uppercase tracking-wider text-text-muted">
                        {m.label}
                      </p>
                      <p className="mt-1 text-base font-semibold text-text-main">
                        {m.value}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mb-2">
                  Connected Entities ({selectedEntity.relatedIds.length})
                </p>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {selectedEntity.relatedIds.map((rid) => {
                    const rel = GRAPH_ENTITY_DETAILS[rid];
                    if (!rel) return null;
                    const rStyle = ENTITY_STYLES[rel.type];
                    const RIcon = rStyle.icon;
                    return (
                      <button
                        key={rid}
                        type="button"
                        onClick={() => setSelectedId(rid)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg border border-border-subtle bg-bg-elevated/40 px-3 py-2 text-left hover:border-primary/45 hover:bg-bg-elevated transition-all"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <RIcon className={cn("h-3.5 w-3.5 shrink-0", rStyle.color)} />
                          <span className="text-xs font-medium text-text-main truncate">
                            {rel.label}
                          </span>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 text-text-muted shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center text-text-muted py-12">
              <Network className="h-8 w-8 mb-2 opacity-60" />
              <p className="text-sm">Select any node to inspect relationships</p>
            </div>
          )}

          {selectedEntity && (
            <div className="pt-4 mt-4 border-t border-border-subtle">
              <Button
                className="w-full bg-gradient-to-r from-primary to-secondary"
                onClick={() =>
                  navigate(
                    `/chat?q=${encodeURIComponent(
                      `What does our organizational memory know about ${selectedEntity.label}?`
                    )}`
                  )
                }
              >
                <MessageSquare className="h-4 w-4" />
                <span>Ask AI about this node</span>
              </Button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
