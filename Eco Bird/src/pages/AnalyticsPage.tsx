import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  AlertTriangle,
  FileText,
  Lightbulb,
  TrendingUp,
} from "lucide-react";
import { ChartCard } from "@/components/ChartCard";
import { StatCard } from "@/components/StatCard";
import { Badge } from "@/components/ui/badge";
import {
  DEPARTMENT_DISTRIBUTION,
  KNOWLEDGE_GAPS,
  KNOWLEDGE_GROWTH_DATA,
  UPLOAD_ACTIVITY_DATA,
} from "@/data/mockData";
import { useAppState } from "@/hooks/useAppState";

const PIE_COLORS = ["#8B5CF6", "#22D3EE", "#6366F1", "#34D399", "#FBBF24", "#FB7185"];

export function AnalyticsPage() {
  const { documents, setSelectedDocModalId } = useAppState();
  const topAccessed = [...documents]
    .sort((a, b) => b.accessCount - a.accessCount)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-text-main tracking-tight">
          Enterprise Knowledge Analytics
        </h2>
        <p className="text-xs sm:text-sm text-text-muted mt-0.5">
          Measure organizational memory velocity, department coverage, AI query demand, and knowledge gaps.
        </p>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Monthly AI Queries"
          value="342"
          delta="+18.4% month-over-month"
          icon={Activity}
          accentColor="primary"
        />
        <StatCard
          label="Forgotten Matches Found"
          value="19"
          delta="142 engineering hours saved"
          icon={Lightbulb}
          accentColor="cyan"
        />
        <StatCard
          label="Citation Accuracy"
          value="94.7%"
          delta="Hybrid BM25 + Vector RRF"
          icon={TrendingUp}
          accentColor="emerald"
        />
        <StatCard
          label="Detected Knowledge Gaps"
          value={KNOWLEDGE_GAPS.length}
          delta="2 high-priority areas"
          icon={AlertTriangle}
          accentColor="secondary"
        />
      </div>

      {/* Row 1: Growth + Upload Statistics */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <ChartCard
          title="Knowledge Growth & AI Query Activity"
          subtitle="Sources indexed vs AI queries over the past 6 months"
          className="xl:col-span-7"
        >
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={KNOWLEDGE_GROWTH_DATA}>
                <defs>
                  <linearGradient id="anaSources" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="anaQueries" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#22D3EE" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#263247" vertical={false} />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#121B2B",
                    borderColor: "#263247",
                    borderRadius: "0.75rem",
                    color: "#F8FAFC",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="sources"
                  name="Knowledge Sources"
                  stroke="#8B5CF6"
                  strokeWidth={2}
                  fill="url(#anaSources)"
                />
                <Area
                  type="monotone"
                  dataKey="queries"
                  name="AI Queries"
                  stroke="#22D3EE"
                  strokeWidth={2}
                  fill="url(#anaQueries)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Document Upload Statistics"
          subtitle="Weekly ingestion volume by file format"
          className="xl:col-span-5"
        >
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={UPLOAD_ACTIVITY_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="#263247" vertical={false} />
                <XAxis dataKey="week" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#121B2B",
                    borderColor: "#263247",
                    borderRadius: "0.75rem",
                    color: "#F8FAFC",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="pdf" name="PDF" stackId="a" fill="#8B5CF6" radius={[0, 0, 0, 0]} />
                <Bar dataKey="docx" name="DOCX" stackId="a" fill="#6366F1" />
                <Bar dataKey="txt" name="TXT" stackId="a" fill="#22D3EE" />
                <Bar dataKey="csv" name="CSV" stackId="a" fill="#34D399" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Row 2: Department Distribution + Pie */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <ChartCard
          title="Department-Wise Knowledge Distribution"
          subtitle="Indexed documents and AI query demand per team"
          className="xl:col-span-7"
        >
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DEPARTMENT_DISTRIBUTION} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#263247" horizontal={false} />
                <XAxis type="number" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis
                  dataKey="department"
                  type="category"
                  stroke="#94A3B8"
                  fontSize={12}
                  width={105}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#121B2B",
                    borderColor: "#263247",
                    borderRadius: "0.75rem",
                    color: "#F8FAFC",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="documents" name="Documents" fill="#8B5CF6" radius={[0, 6, 6, 0]} />
                <Bar dataKey="queries" name="AI Queries" fill="#22D3EE" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Corpus Share by Department"
          subtitle="Percentage of total organizational knowledge"
          className="xl:col-span-5"
        >
          <div className="h-[270px] w-full flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={DEPARTMENT_DISTRIBUTION}
                  dataKey="documents"
                  nameKey="department"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={92}
                  paddingAngle={3}
                >
                  {DEPARTMENT_DISTRIBUTION.map((entry, idx) => (
                    <Cell
                      key={entry.department}
                      fill={PIE_COLORS[idx % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#121B2B",
                    borderColor: "#263247",
                    borderRadius: "0.75rem",
                    color: "#F8FAFC",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Row 3: Most Accessed Knowledge + Knowledge Gaps */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard
          title="Most Accessed Knowledge"
          subtitle="Highest-cited organizational documents"
        >
          <div className="space-y-2.5">
            {topAccessed.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => setSelectedDocModalId(doc.id)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-elevated/45 px-3.5 py-2.5 text-left hover:border-primary/45 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="h-4 w-4 text-accent shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-text-main truncate">
                      {doc.title}
                    </p>
                    <p className="text-[11px] text-text-muted truncate">
                      {doc.project} • {doc.department}
                    </p>
                  </div>
                </div>
                <Badge variant="cyan">{doc.accessCount} views</Badge>
              </button>
            ))}
          </div>
        </ChartCard>

        <ChartCard
          title="Identified Knowledge Gaps"
          subtitle="High-demand topics with missing or stale documentation"
        >
          <div className="space-y-2.5">
            {KNOWLEDGE_GAPS.map((gap) => (
              <div
                key={gap.area}
                className="rounded-xl border border-border-subtle bg-bg-elevated/45 p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-text-main truncate">
                    {gap.area}
                  </p>
                  <p className="text-[11px] text-text-muted mt-0.5">
                    {gap.department} • {gap.unansweredQueries} unanswered queries •{" "}
                    {gap.lastUpdated}
                  </p>
                </div>
                <Badge variant={gap.severity === "High" ? "danger" : "warning"}>
                  {gap.severity}
                </Badge>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>
    </div>
  );
}
