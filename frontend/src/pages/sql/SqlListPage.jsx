import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Database, History, Search } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardHeader } from '@/components/common/Card';
import { DemoBanner } from '@/components/common/DemoBanner';
import { EmptyState } from '@/components/common/EmptyState';
import { Input } from '@/components/common/Input';
import { Select } from '@/components/common/Select';
import { Skeleton } from '@/components/common/Skeleton';
import { sqlService } from '@/services/sqlService';
import { formatDateTime } from '@/utils/formatters';

export function SqlListPage() {
  const topics = ['All', ...sqlService.getTopics()];
  const [problems, setProblems] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [topic, setTopic] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    sqlService
      .getProblems({ topic, difficulty, search })
      .then((res) => {
        if (!active) return;
        setProblems(res.problems);
        setSubmissions(res.submissions);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [topic, difficulty, search]);

  const solvedIds = new Set(
    submissions.filter((s) => s.status === 'Accepted').map((s) => s.problemId)
  );

  return (
    <div className="space-y-6">
      <DemoBanner
        title="Simulated SQL Sandbox"
        description="Queries are checked against predefined schema rules and expected result sets in the frontend. Arbitrary SQL is never executed against application data."
      />

      <Card padding="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="Search SQL Challenges"
            placeholder="JOIN, salary, HAVING..."
            leftIcon={<Search className="h-4 w-4" />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select label="SQL Topic" value={topic} onChange={(e) => setTopic(e.target.value)} options={topics} />
          <Select
            label="Difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            options={['All', 'Easy', 'Medium', 'Hard']}
          />
        </div>
      </Card>

      <Card>
        <CardHeader
          title="SQL Practice Challenges"
          subtitle={`${solvedIds.size} solved locally`}
          action={<Database className="h-5 w-5 text-sky-600" />}
        />
        {loading ? (
          <Skeleton className="h-60 w-full" />
        ) : problems.length === 0 ? (
          <EmptyState
            title="No SQL problems found"
            actionLabel="Reset Filters"
            onAction={() => {
              setTopic('All');
              setDifficulty('All');
              setSearch('');
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 pr-4 font-medium">Challenge</th>
                  <th className="py-2.5 pr-4 font-medium">Topic</th>
                  <th className="py-2.5 pr-4 font-medium">Difficulty</th>
                  <th className="py-2.5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {problems.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 pr-4">
                      {solvedIds.has(p.id) ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <span className="h-4 w-4 rounded-full border border-slate-300 dark:border-slate-600 inline-block" />
                      )}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">{p.title}</td>
                    <td className="py-3 pr-4">
                      <Badge tone="info">{p.topic}</Badge>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge tone={p.difficulty === 'Hard' ? 'error' : p.difficulty === 'Medium' ? 'warning' : 'success'}>
                        {p.difficulty}
                      </Badge>
                    </td>
                    <td className="py-3 text-right">
                      <Link to={`/student/sql/${p.id}`}>
                        <Button variant="primary" size="sm">
                          Open Sandbox
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <CardHeader
          title="SQL Submission History"
          subtitle="Saved locally in browser storage"
          action={<History className="h-4 w-4 text-slate-400" />}
        />
        {submissions.length === 0 ? (
          <p className="text-sm text-slate-500">No SQL submissions yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 pr-4 font-medium">Challenge</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-4 font-medium">Matched Rows</th>
                  <th className="py-2 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {submissions.slice(0, 8).map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-white">{s.problemTitle}</td>
                    <td className="py-2.5 pr-4">
                      <Badge tone={s.status === 'Accepted' ? 'success' : 'error'}>{s.status}</Badge>
                    </td>
                    <td className="py-2.5 pr-4">{s.rowsMatched}</td>
                    <td className="py-2.5 text-slate-500">{formatDateTime(s.submittedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
