import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Play, RotateCcw, Send, Table2 } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { CodeEditorWrapper } from '@/components/common/CodeEditorWrapper';
import { DemoBanner } from '@/components/common/DemoBanner';
import { ErrorState } from '@/components/common/ErrorState';
import { Skeleton } from '@/components/common/Skeleton';
import { Tabs } from '@/components/common/Tabs';
import { useToast } from '@/context/ToastContext';
import { sqlService } from '@/services/sqlService';
import { useAppStore } from '@/store/useAppStore';

function ResultTable({ columns = [], rows = [] }) {
  if (!columns.length || !rows.length) {
    return <p className="text-xs text-slate-500">No rows to display.</p>;
  }
  return (
    <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
      <table className="w-full text-left text-xs font-mono">
        <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200">
          <tr>
            {columns.map((col) => (
              <th key={col} className="px-3 py-2 font-semibold">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {rows.map((row, idx) => (
            <tr key={idx}>
              {columns.map((col) => (
                <td key={col} className="px-3 py-2 text-slate-700 dark:text-slate-300">
                  {String(row[col] ?? 'NULL')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SqlWorkspacePage() {
  const { problemId } = useParams();
  const { showToast } = useToast();
  const bumpMetrics = useAppStore((s) => s.bumpMetrics);

  const [problem, setProblem] = useState(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [queryResult, setQueryResult] = useState(null);
  const [outputTab, setOutputTab] = useState('result');

  useEffect(() => {
    let active = true;
    setLoading(true);
    sqlService
      .getProblemById(problemId)
      .then((res) => {
        if (!active) return;
        setProblem(res.problem);
        setQuery(res.problem.starterQuery || '');
      })
      .catch((err) => {
        if (active) setError(err.message || 'SQL problem not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [problemId]);

  const handleRunQuery = async () => {
    setRunning(true);
    try {
      const res = await sqlService.runQuery({ problemId, query });
      setQueryResult(res);
      setOutputTab('result');
    } catch (err) {
      showToast({ title: 'SQL Run Error', description: err.message, type: 'error' });
    } finally {
      setRunning(false);
    }
  };

  const handleSubmitQuery = async () => {
    setSubmitting(true);
    try {
      const res = await sqlService.submitQuery({ problemId, query });
      setQueryResult(res);
      setOutputTab('result');
      bumpMetrics();
      showToast({
        title: `SQL Evaluation: ${res.status}`,
        description: res.message,
        type: res.matched ? 'success' : 'warning',
      });
    } catch (err) {
      showToast({ title: 'Submission Error', description: err.message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Skeleton className="h-[500px] w-full rounded-xl" />;
  if (error) return <ErrorState message={error} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/student/sql">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              SQL Challenges
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">{problem.title}</h2>
              <Badge tone="info">{problem.topic}</Badge>
              <Badge tone={problem.difficulty === 'Hard' ? 'error' : problem.difficulty === 'Medium' ? 'warning' : 'success'}>
                {problem.difficulty}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <DemoBanner
        title="Simulated SQL Evaluator"
        description="Read-only SELECT queries are checked against predefined schema expectations. Results below are simulated."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Description, Schema & Sample Tables */}
        <Card className="lg:col-span-5 space-y-5 h-fit">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">Problem Statement</h3>
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{problem.description}</p>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Table2 className="h-4 w-4" /> Database Schema & Sample Rows
            </h3>
            {problem.schema.map((tbl) => (
              <div key={tbl.tableName} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold font-mono text-brand-600 dark:text-brand-400">
                    Table: {tbl.tableName}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {tbl.columns.map((c) => (
                    <span
                      key={c.name}
                      className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-mono text-slate-700 dark:text-slate-300"
                    >
                      {c.name} <span className="text-slate-400">({c.type})</span>
                    </span>
                  ))}
                </div>
                <ResultTable
                  columns={tbl.columns.map((c) => c.name)}
                  rows={tbl.sampleRows}
                />
              </div>
            ))}
          </div>
        </Card>

        {/* Right: SQL Editor & Output */}
        <div className="lg:col-span-7 space-y-4">
          <Card padding="p-4" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                SQL Editor (PostgreSQL / ANSI SQL)
              </span>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setQuery(problem.starterQuery || '');
                    setQueryResult(null);
                  }}
                >
                  Reset Query
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<Play className="h-3.5 w-3.5" />}
                  onClick={handleRunQuery}
                  loading={running}
                >
                  Run Query
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Send className="h-3.5 w-3.5" />}
                  onClick={handleSubmitQuery}
                  loading={submitting}
                >
                  Submit Query
                </Button>
              </div>
            </div>

            <CodeEditorWrapper
              value={query}
              onChange={setQuery}
              language="sql"
              height="280px"
              ariaLabel="SQL query editor"
            />
          </Card>

          <Card padding="p-4" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Tabs
                activeTab={outputTab}
                onChange={setOutputTab}
                tabs={[
                  { id: 'result', label: 'Simulated Query Output' },
                  { id: 'expected', label: 'Expected Output' },
                ]}
              />
              {queryResult && (
                <Badge tone={queryResult.matched ? 'success' : 'error'}>
                  {queryResult.status} (Simulated)
                </Badge>
              )}
            </div>

            {outputTab === 'result' ? (
              !queryResult ? (
                <p className="text-xs sm:text-sm text-slate-500">
                  Run or submit your SQL query to inspect the simulated result table.
                </p>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">{queryResult.message}</p>
                  <ResultTable columns={queryResult.columns} rows={queryResult.rows} />
                </div>
              )
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-slate-500">Target rows expected for acceptance:</p>
                <ResultTable columns={problem.expectedColumns} rows={problem.expectedRows} />
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
