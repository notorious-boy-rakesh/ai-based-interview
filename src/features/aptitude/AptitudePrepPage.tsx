import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Play } from 'lucide-react';
import {
  AnimatedCounter,
  AnimatedProgressBar,
  EditorialReveal,
  StaggerGroup,
  StaggerItem,
  TiltSurface,
} from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Panel, SectionHeading } from '@/components/ui/Panel';
import { Select } from '@/components/ui/Select';
import { ErrorState, WorkspaceSkeleton } from '@/components/ui/States';
import { aptitudeService } from '@/services/aptitudeService';
import { assessmentService } from '@/services/assessmentService';
import { AptitudeAttempt, AssessmentBlueprint, PublicAptitudeQuestion } from '@/types/domain';
import { formatDateTime, formatTimer } from '@/utils/formatters';

interface OverviewState {
  categories: Array<{
    category: string;
    description: string;
    estimatedMinutes: number;
    subtopics: string[];
  }>;
  questions: PublicAptitudeQuestion[];
  attempts: AptitudeAttempt[];
  assigned: AssessmentBlueprint[];
}

export function AptitudePrepPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<OverviewState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [questionCount, setQuestionCount] = useState('5');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [res, assigned] = await Promise.all([
        aptitudeService.getOverview(),
        assessmentService.getAssignedForStudent(),
      ]);
      setData({ ...res, assigned: assigned.filter((a) => a.moduleType !== 'technical') });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load aptitude preparation.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <WorkspaceSkeleton />;
  if (error || !data) return <ErrorState message={error} onRetry={load} />;

  const estimatedDuration = Number(questionCount) * 1.5;

  const startTest = () => {
    const params = new URLSearchParams({
      category: selectedCategory,
      difficulty,
      limit: questionCount,
    });
    navigate(`/aptitude/test?${params.toString()}`);
  };

  return (
    <div className="space-y-8">
      <EditorialReveal>
        <SectionHeading
          eyebrow="Module 02 / Aptitude"
          title="Aptitude Preparation"
          subtitle="Select a topic category, difficulty, and question count to begin a timed placement assessment."
        />
      </EditorialReveal>

      {data.assigned.length > 0 && (
        <Panel surface="charcoal" className="space-y-3">
          <p className="font-mono text-xs uppercase tracking-wider text-copper">
            Assigned Timed Assessments ({data.assigned.length})
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.assigned.map((asm) => (
              <div key={asm.id} className="rounded border border-bordergrey bg-carbon p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-semibold text-chalk text-sm">{asm.title}</p>
                  <p className="text-ash mt-0.5">
                    {asm.category} • {asm.questionCount} Qs • {asm.durationMinutes} min • Due {formatDateTime(asm.deadline)}
                  </p>
                </div>
                <Button
                  variant="acid"
                  size="sm"
                  onClick={() => {
                    const params = new URLSearchParams({
                      category: asm.category,
                      difficulty: 'All',
                      limit: String(asm.questionCount),
                    });
                    navigate(`/aptitude/test?${params.toString()}`);
                  }}
                >
                  Launch
                </Button>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {/* Topic Category Selection Grid */}
      <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.categories.map((cat, index) => {
          const active = selectedCategory === cat.category;
          const matchingAttempts = data.attempts.filter((a) => a.category === cat.category);
          const avgScore = matchingAttempts.length
            ? Math.round(matchingAttempts.reduce((s, a) => s + a.score, 0) / matchingAttempts.length)
            : 45 + index * 10;

          return (
            <StaggerItem key={cat.category}>
              <TiltSurface intensity={5} className="h-full">
                <Panel
                  interactive
                  onClick={() => setSelectedCategory(cat.category)}
                  className={`h-full cursor-pointer space-y-4 ${active ? 'border-acid bg-elevated' : ''}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-[11px] text-copper uppercase tracking-widest">
                        0{index + 1} / Category
                      </span>
                      <h3 className="font-display text-lg font-semibold text-chalk mt-1">{cat.category}</h3>
                    </div>
                    {active ? <Badge tone="acid">Selected</Badge> : <Badge tone="neutral">~{cat.estimatedMinutes} min</Badge>}
                  </div>

                  <p className="text-xs sm:text-sm text-ash">{cat.description}</p>

                  <div className="flex flex-wrap gap-1.5">
                    {cat.subtopics.map((sub) => (
                      <span
                        key={sub}
                        className="font-mono text-[10px] px-2 py-0.5 rounded-sm bg-carbon border border-bordergrey text-ash"
                      >
                        {sub}
                      </span>
                    ))}
                  </div>

                  <div className="pt-2 space-y-1.5">
                    <div className="flex justify-between font-mono text-[11px] text-ash">
                      <span>Topic Progress</span>
                      <span className="text-acidtext font-semibold"><AnimatedCounter value={avgScore} suffix="%" /></span>
                    </div>
                    <AnimatedProgressBar percent={avgScore} tone={avgScore >= 75 ? 'acid' : 'copper'} />
                  </div>
                </Panel>
              </TiltSurface>
            </StaggerItem>
          );
        })}
      </StaggerGroup>

      {/* Assessment Configuration */}
      <Panel surface="elevated" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-copper">Session Builder</p>
            <h3 className="font-display text-lg font-semibold text-chalk">Configure Aptitude Test</h3>
          </div>
          <div className="inline-flex items-center gap-2 font-mono text-xs text-ash">
            <Clock className="h-4 w-4 text-acidtext" />
            <span>Est. Duration: {Math.ceil(estimatedDuration)} min</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Select
            label="Topic Category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            options={['All', ...data.categories.map((c) => c.category)]}
          />
          <Select
            label="Difficulty Level"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            options={['All', 'Easy', 'Medium', 'Hard']}
          />
          <Select
            label="Number of Questions"
            value={questionCount}
            onChange={(e) => setQuestionCount(e.target.value)}
            options={[
              { value: '3', label: '3 Questions' },
              { value: '5', label: '5 Questions' },
              { value: '10', label: '10 Questions' },
            ]}
          />
        </div>

        <div className="flex justify-end">
          <Button variant="acid" size="lg" leftIcon={<Play className="h-4 w-4" />} onClick={startTest}>
            Start Practice Assessment
          </Button>
        </div>
      </Panel>

      {/* Previous Performance */}
      <Panel>
        <SectionHeading eyebrow="History" title="Previous Performance" className="mb-4" />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-bordergrey font-mono text-[11px] uppercase text-ash">
                <th className="py-2.5 pr-4">Category</th>
                <th className="py-2.5 pr-4">Difficulty</th>
                <th className="py-2.5 pr-4">Score</th>
                <th className="py-2.5 pr-4">Duration</th>
                <th className="py-2.5">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bordergrey">
              {data.attempts.slice(0, 6).map((att) => (
                <tr key={att.id}>
                  <td className="py-3 pr-4 font-medium text-chalk">{att.category}</td>
                  <td className="py-3 pr-4 text-ash">{att.difficulty}</td>
                  <td className="py-3 pr-4">
                    <Badge tone={att.score >= 75 ? 'success' : att.score >= 50 ? 'warning' : 'error'}>
                      {att.score}% ({att.correctCount}/{att.totalQuestions})
                    </Badge>
                  </td>
                  <td className="py-3 pr-4 font-mono text-ash">{formatTimer(att.timeTakenSeconds)}</td>
                  <td className="py-3 text-ash">{formatDateTime(att.submittedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
