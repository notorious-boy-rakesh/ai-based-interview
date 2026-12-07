import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BrainCircuit, Clock, History, Play } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardHeader } from '@/components/common/Card';
import { Select } from '@/components/common/Select';
import { Skeleton } from '@/components/common/Skeleton';
import { ErrorState } from '@/components/common/ErrorState';
import { aptitudeService } from '@/services/aptitudeService';
import { formatDateTime, formatTimer } from '@/utils/formatters';

export function AptitudeHomePage() {
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [category, setCategory] = useState('All');
  const [topic, setTopic] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [questionLimit, setQuestionLimit] = useState('5');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await aptitudeService.getOverview();
      setOverview(res);
    } catch (err) {
      setError(err.message || 'Unable to load aptitude overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) return <Skeleton className="h-96 w-full rounded-xl" />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const selectedCategoryObj = overview.categories.find((c) => c.id === category);
  const availableTopics = selectedCategoryObj
    ? ['All', ...selectedCategoryObj.topics]
    : ['All', ...overview.categories.flatMap((c) => c.topics)];

  const startSession = (mode) => {
    const params = new URLSearchParams({
      category,
      topic,
      difficulty,
      limit: questionLimit,
    });
    const path = mode === 'assessment' ? '/student/aptitude/assessment' : '/student/aptitude/practice';
    navigate(`${path}?${params.toString()}`);
  };

  return (
    <div className="space-y-6">
      {/* Category Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {overview.categories.map((cat) => {
          const selected = category === cat.id;
          return (
            <Card
              key={cat.id}
              hover
              className={`cursor-pointer transition-all ${
                selected ? 'ring-2 ring-brand-500 border-brand-500' : ''
              }`}
              onClick={() => {
                setCategory(cat.id);
                setTopic('All');
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="h-9 w-9 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center">
                  <BrainCircuit className="h-5 w-5" />
                </div>
                {selected && <Badge tone="brand">Selected</Badge>}
              </div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">{cat.title}</h3>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">{cat.description}</p>
            </Card>
          );
        })}
      </div>

      {/* Session Configuration */}
      <Card>
        <CardHeader
          title="Configure Aptitude Session"
          subtitle={`Choose practice mode (untimed) or timed placement assessment (${overview.totalQuestions} questions in demo bank).`}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Select
            label="Category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setTopic('All');
            }}
            options={['All', ...overview.categories.map((c) => c.id)]}
          />
          <Select
            label="Topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            options={availableTopics}
          />
          <Select
            label="Difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            options={['All', 'Easy', 'Medium', 'Hard']}
          />
          <Select
            label="Number of Questions"
            value={questionLimit}
            onChange={(e) => setQuestionLimit(e.target.value)}
            options={[
              { value: '3', label: '3 Questions (Quick)' },
              { value: '5', label: '5 Questions (Standard)' },
              { value: '10', label: '10 Questions (Extended)' },
            ]}
          />
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button
            variant="primary"
            leftIcon={<Clock className="h-4 w-4" />}
            onClick={() => startSession('assessment')}
          >
            Start Timed Assessment
          </Button>
          <Button
            variant="outline"
            leftIcon={<Play className="h-4 w-4" />}
            onClick={() => startSession('practice')}
          >
            Start Untimed Practice
          </Button>
        </div>
      </Card>

      {/* Previous Attempts */}
      <Card>
        <CardHeader
          title="Previous Aptitude Attempts"
          subtitle="Stored locally in your browser workspace"
          action={<History className="h-4 w-4 text-slate-400" />}
        />
        {overview.attempts.length === 0 ? (
          <p className="text-sm text-slate-500">No attempts recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Category</th>
                  <th className="py-2.5 pr-4 font-medium">Mode</th>
                  <th className="py-2.5 pr-4 font-medium">Accuracy</th>
                  <th className="py-2.5 pr-4 font-medium">Duration</th>
                  <th className="py-2.5 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {overview.attempts.slice(0, 8).map((att) => (
                  <tr key={att.id}>
                    <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">{att.category}</td>
                    <td className="py-3 pr-4">
                      <Badge tone={att.mode === 'Timed Assessment' ? 'violet' : 'neutral'}>{att.mode}</Badge>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge tone={att.score >= 75 ? 'success' : att.score >= 50 ? 'warning' : 'error'}>
                        {att.score}% ({att.correctCount}/{att.totalQuestions})
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300 font-mono">
                      {formatTimer(att.timeTakenSeconds)}
                    </td>
                    <td className="py-3 text-slate-500 dark:text-slate-400">{formatDateTime(att.submittedAt)}</td>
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
