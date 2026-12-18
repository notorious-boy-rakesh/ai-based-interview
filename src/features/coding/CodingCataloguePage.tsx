import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Code2, Search } from 'lucide-react';
import { AnimatedCounter, EditorialReveal } from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Panel, SectionHeading } from '@/components/ui/Panel';
import { Select } from '@/components/ui/Select';
import { EmptyState, SimulationNotice, WorkspaceSkeleton } from '@/components/ui/States';
import { codingService } from '@/services/codingService';
import { CodingProblem, CodingSubmission } from '@/types/domain';
import { formatDateTime } from '@/utils/formatters';

export function CodingCataloguePage() {
  const [problems, setProblems] = useState<CodingProblem[]>([]);
  const [submissions, setSubmissions] = useState<CodingSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('All');
  const [topic, setTopic] = useState('All');

  useEffect(() => {
    let active = true;
    setLoading(true);
    codingService
      .getCatalogue({ search, difficulty, topic })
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

  const acceptedIds = new Set(submissions.filter((s) => s.status === 'Accepted').map((s) => s.problemId));
  const topics = ['All', ...Array.from(new Set(problems.map((p) => p.topic)))];

  return (
    <div className="space-y-6">
      <EditorialReveal>
        <SectionHeading
          eyebrow="Module 04 / Coding"
          title="Coding Challenge Catalogue"
          subtitle="Filter algorithmic problems by topic and difficulty, then launch the Monaco coding workspace."
        />
      </EditorialReveal>

      <SimulationNotice
        label="Simulated Execution"
        message="This frontend-only phase uses a deterministic execution service abstraction rather than Judge0."
      />

      <Panel padding="p-4" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Input
          label="Search Challenges"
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
        <Select label="Topic" value={topic} onChange={(e) => setTopic(e.target.value)} options={topics} />
      </Panel>

      <Panel>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-semibold text-chalk flex items-center gap-2">
            <Code2 className="h-4 w-4 text-acidtext" /> Problem Set
          </h2>
          <Badge tone="acid"><AnimatedCounter value={acceptedIds.size} /> Solved</Badge>
        </div>

        {loading ? (
          <WorkspaceSkeleton />
        ) : problems.length === 0 ? (
          <EmptyState
            title="No problems match your filters"
            actionLabel="Reset Filters"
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
                <tr className="border-b border-bordergrey font-mono text-[11px] uppercase text-ash">
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Challenge</th>
                  <th className="py-2.5 pr-4">Topic</th>
                  <th className="py-2.5 pr-4">Difficulty</th>
                  <th className="py-2.5 pr-4">Acceptance</th>
                  <th className="py-2.5 text-right">Workspace</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bordergrey">
                {problems.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 pr-4">
                      {acceptedIds.has(p.id) ? (
                        <CheckCircle2 className="h-4 w-4 text-semantic-success" aria-label="Solved" />
                      ) : (
                        <span className="h-3.5 w-3.5 rounded-full border border-bordergrey inline-block" />
                      )}
                    </td>
                    <td className="py-3 pr-4 font-medium text-chalk">{p.title}</td>
                    <td className="py-3 pr-4 text-ash">{p.topic}</td>
                    <td className="py-3 pr-4">
                      <Badge tone={p.difficulty === 'Hard' ? 'error' : p.difficulty === 'Medium' ? 'warning' : 'success'}>
                        {p.difficulty}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 font-mono text-ash">{p.acceptanceRate}</td>
                    <td className="py-3 text-right">
                      <Link to={`/coding/${p.id}`}>
                        <Button variant="acid" size="sm">Open Editor</Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel>
        <h2 className="font-display text-base font-semibold text-chalk mb-3">Previous Attempts (Simulated)</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-bordergrey font-mono uppercase text-ash">
                <th className="py-2 pr-4">Challenge</th>
                <th className="py-2 pr-4">Language</th>
                <th className="py-2 pr-4">Verdict</th>
                <th className="py-2 pr-4">Cases</th>
                <th className="py-2">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bordergrey">
              {submissions.slice(0, 6).map((s) => (
                <tr key={s.id}>
                  <td className="py-2.5 pr-4 text-chalk">{s.problemTitle}</td>
                  <td className="py-2.5 pr-4 font-mono uppercase text-ash">{s.language}</td>
                  <td className="py-2.5 pr-4">
                    <Badge tone={s.status === 'Accepted' ? 'success' : 'error'}>{s.status}</Badge>
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-ash">{s.passedCases}/{s.totalCases}</td>
                  <td className="py-2.5 text-ash">{formatDateTime(s.submittedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
