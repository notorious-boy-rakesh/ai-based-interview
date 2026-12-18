import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Database, Play, RotateCcw, Table2 } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { EditorialReveal } from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CodeEditorSurface } from '@/components/ui/CodeEditorSurface';
import { Panel, SectionHeading } from '@/components/ui/Panel';
import { SimulationNotice, WorkspaceSkeleton } from '@/components/ui/States';
import { sqlService } from '@/services/sqlService';
import { SqlExecutionResult, SqlProblem, SqlSubmission } from '@/types/domain';
import { formatDateTime } from '@/utils/formatters';

function DataTable({ columns, rows }: { columns: string[]; rows: Array<Record<string, string | number>> }) {
  if (!columns.length || !rows.length) return <p className="text-xs text-ash">No rows returned.</p>;
  return (
    <div className="overflow-x-auto rounded border border-bordergrey">
      <table className="w-full text-left font-mono text-xs">
        <thead className="bg-elevated text-chalk">
          <tr>
            {columns.map((c) => (
              <th key={c} className="px-3 py-2 border-b border-bordergrey">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-bordergrey bg-carbon">
          {rows.map((row, idx) => (
            <tr key={idx}>
              {columns.map((c) => (
                <td key={c} className="px-3 py-2 text-ash">{String(row[c] ?? 'NULL')}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SqlWorkspacePage() {
  const { bumpMetrics } = useAuth();
  const { showToast } = useToast();

  const [problems, setProblems] = useState<SqlProblem[]>([]);
  const [submissions, setSubmissions] = useState<SqlSubmission[]>([]);
  const [activeProblem, setActiveProblem] = useState<SqlProblem | null>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SqlExecutionResult | null>(null);

  useEffect(() => {
    sqlService
      .getWorkspaceData()
      .then((res) => {
        setProblems(res.problems);
        setSubmissions(res.submissions);
        if (res.problems[0]) {
          setActiveProblem(res.problems[0]);
          setQuery(res.problems[0].starterQuery);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || !activeProblem) return <WorkspaceSkeleton />;

  const selectProblem = (p: SqlProblem) => {
    setActiveProblem(p);
    setQuery(p.starterQuery);
    setResult(null);
  };

  const handleRunQuery = async () => {
    setRunning(true);
    try {
      const res = await sqlService.runQuery(activeProblem.id, query);
      setResult(res.result);
      setSubmissions(res.submissions);
      bumpMetrics();
      showToast({
        title: `Simulated SQL: ${res.result.status}`,
        description: res.result.message,
        type: res.result.matched ? 'success' : 'warning',
      });
    } finally {
      setRunning(false);
    }
  };

  const solvedCount = new Set(submissions.filter((s) => s.status === 'Accepted').map((s) => s.problemId)).size;

  return (
    <div className="space-y-6">
      <EditorialReveal className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          eyebrow="Module 05 / SQL"
          title="SQL Practice Workspace"
          subtitle="Inspect table schemas, author read-only SELECT queries, and verify simulated output tables."
        />
        <Badge tone="acid">{solvedCount} / {problems.length} Verified</Badge>
      </EditorialReveal>

      <SimulationNotice
        label="Simulated SQL Engine"
        message="Queries are validated deterministically against predefined datasets. No live relational database executes arbitrary SQL."
      />

      {/* Catalogue Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {problems.map((p) => {
          const isCurrent = p.id === activeProblem.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => selectProblem(p)}
              className={`text-left rounded border p-3.5 transition-colors ${
                isCurrent ? 'border-acid bg-elevated' : 'border-bordergrey bg-charcoal hover:border-moss'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <Badge tone="copper">{p.topic}</Badge>
                <span className="font-mono text-[10px] text-ash">{p.difficulty}</span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-chalk line-clamp-1">{p.title}</p>
            </button>
          );
        })}
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Schema & Sample Tables */}
        <Panel className="lg:col-span-5 space-y-4 h-fit">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Database className="h-4 w-4 text-acidtext" />
              <h2 className="font-display text-lg font-semibold text-chalk">{activeProblem.title}</h2>
            </div>
            <p className="text-xs sm:text-sm text-ash leading-relaxed">{activeProblem.description}</p>
          </div>

          <div className="space-y-4 pt-2 border-t border-bordergrey">
            <p className="font-mono text-[11px] uppercase tracking-wider text-copper flex items-center gap-1.5">
              <Table2 className="h-3.5 w-3.5" /> Database Schema & Sample Rows
            </p>
            {activeProblem.schema.map((tbl) => (
              <div key={tbl.tableName} className="space-y-2">
                <p className="font-mono text-xs font-semibold text-acidtext">Table: {tbl.tableName}</p>
                <div className="flex flex-wrap gap-1.5">
                  {tbl.columns.map((col) => (
                    <span key={col.name} className="font-mono text-[10px] bg-carbon border border-bordergrey px-2 py-0.5 rounded-sm text-ash">
                      {col.name} ({col.type})
                    </span>
                  ))}
                </div>
                <DataTable columns={tbl.columns.map((c) => c.name)} rows={tbl.sampleRows} />
              </div>
            ))}
          </div>
        </Panel>

        {/* Query Editor & Result Table */}
        <div className="lg:col-span-7 space-y-4">
          <Panel padding="p-4" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs uppercase tracking-wider text-ash">SQL Query Editor</span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setQuery(activeProblem.starterQuery);
                    setResult(null);
                  }}
                >
                  Reset Query
                </Button>
                <Button
                  variant="acid"
                  size="sm"
                  leftIcon={<Play className="h-3.5 w-3.5" />}
                  onClick={handleRunQuery}
                  loading={running}
                >
                  Run Query
                </Button>
              </div>
            </div>

            <CodeEditorSurface
              value={query}
              onChange={setQuery}
              language="sql"
              height="250px"
              ariaLabel="SQL query editor"
            />
          </Panel>

          <Panel padding="p-4" className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-mono text-xs uppercase tracking-wider text-copper">
                Simulated Result Table
              </h3>
              {result && (
                <Badge tone={result.matched ? 'success' : 'error'}>
                  {result.status} (Simulated)
                </Badge>
              )}
            </div>

            {!result ? (
              <p className="text-xs text-ash">Click Run Query to verify your SELECT statement against the sample dataset.</p>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${result.status}-${result.rows.length}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-3"
                >
                  <p className={`text-xs ${result.matched ? 'text-semantic-success' : 'text-semantic-error'}`}>
                    {result.message}
                  </p>
                  <DataTable columns={result.columns} rows={result.rows} />
                </motion.div>
              </AnimatePresence>
            )}
          </Panel>

          <Panel padding="p-4" className="space-y-2.5">
            <h3 className="font-mono text-xs uppercase tracking-wider text-ash">Query History</h3>
            <div className="space-y-2 max-h-44 overflow-y-auto">
              {submissions.slice(0, 5).map((s) => (
                <div key={s.id} className="rounded border border-bordergrey bg-carbon p-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-medium text-chalk truncate">{s.problemTitle}</p>
                    <p className="font-mono text-[10px] text-ash truncate">{s.query}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <Badge tone={s.status === 'Accepted' ? 'success' : 'error'}>{s.status}</Badge>
                    <p className="font-mono text-[10px] text-ash mt-1">{formatDateTime(s.submittedAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
