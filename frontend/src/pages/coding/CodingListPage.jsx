import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Code2, History, Search } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardHeader } from '@/components/common/Card';
import { DemoBanner } from '@/components/common/DemoBanner';
import { EmptyState } from '@/components/common/EmptyState';
import { Input } from '@/components/common/Input';
import { Select } from '@/components/common/Select';
import { Skeleton } from '@/components/common/Skeleton';
import { codingService } from '@/services/codingService';
import { formatDateTime } from '@/utils/formatters';

export function CodingListPage() {
  const [problems, setProblems] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('All');
  const [topic, setTopic] = useState('All');

  useEffect(() => {
    let active = true;
    setLoading(true);
    codingService
      .getProblems({ search, difficulty, topic })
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
  }, [search, difficulty, topic]);

  const solvedIds = new Set(
    submissions.filter((s) => s.status === 'Accepted').map((s) => s.problemId)
  );
  const topics = ['All', ...new Set(problems.map((p) => p.topic))];

  return (
    <div className="space-y-6">
      <DemoBanner
        title="Simulated Code Execution Environment"
        description="This frontend phase uses deterministic test-case simulation (no Judge0 backend). Accepted, Wrong Answer, Compilation Error, and Runtime Error states are simulated cleanly for UI demonstration."
      />

      <Card padding="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="Search Problems"
            placeholder="Two Sum, Kadane, LRU..."
            leftIcon={<Search className="h-4 w-4" />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select
            label="Difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            options={['All', 'Easy', 'Medium', 'Hard']}
          />
          <Select
            label="Topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            options={topics}
          />
        </div>
      </Card>

      <Card>
        <CardHeader
          title="DSA Problem Set"
          subtitle={`${solvedIds.size} solved in local workspace`}
          action={<Code2 className="h-5 w-5 text-brand-600" />}
        />
        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : problems.length === 0 ? (
          <EmptyState
            title="No coding problems match your filter"
            actionLabel="Clear Filters"
            onAction={() => {
              setSearch('');
              setDifficulty('All');
              setTopic('All');
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 pr-4 font-medium">Title</th>
                  <th className="py-2.5 pr-4 font-medium">Topic</th>
                  <th className="py-2.5 pr-4 font-medium">Difficulty</th>
                  <th className="py-2.5 pr-4 font-medium">Acceptance</th>
                  <th className="py-2.5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {problems.map((p) => {
                  const isSolved = solvedIds.has(p.id);
                  return (
                    <tr key={p.id}>
                      <td className="py-3 pr-4">
                        {isSolved ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-label="Solved" />
                        ) : (
                          <span className="h-4 w-4 rounded-full border border-slate-300 dark:border-slate-600 inline-block" />
                        )}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">{p.title}</td>
                      <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">{p.topic}</td>
                      <td className="py-3 pr-4">
                        <Badge tone={p.difficulty === 'Hard' ? 'error' : p.difficulty === 'Medium' ? 'warning' : 'success'}>
                          {p.difficulty}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 text-slate-500">{p.acceptanceRate}</td>
                      <td className="py-3 text-right">
                        <Link to={`/student/coding/${p.id}`}>
                          <Button variant="primary" size="sm">
                            Solve
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Submission History */}
      <Card>
        <CardHeader
          title="Recent Coding Submissions (Simulated)"
          subtitle="Persisted locally across browser refreshes"
          action={<History className="h-4 w-4 text-slate-400" />}
        />
        {submissions.length === 0 ? (
          <p className="text-sm text-slate-500">No submissions recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 pr-4 font-medium">Problem</th>
                  <th className="py-2 pr-4 font-medium">Language</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-4 font-medium">Cases</th>
                  <th className="py-2 font-medium">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {submissions.slice(0, 8).map((sub) => (
                  <tr key={sub.id}>
                    <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-white">{sub.problemTitle}</td>
                    <td className="py-2.5 pr-4 uppercase text-xs font-mono">{sub.language}</td>
                    <td className="py-2.5 pr-4">
                      <Badge tone={sub.status === 'Accepted' ? 'success' : 'error'}>{sub.status}</Badge>
                    </td>
                    <td className="py-2.5 pr-4">
                      {sub.passedCases}/{sub.totalCases}
                    </td>
                    <td className="py-2.5 text-slate-500">{formatDateTime(sub.submittedAt)}</td>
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
