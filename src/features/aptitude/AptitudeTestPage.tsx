import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Flag, RotateCcw, XCircle } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { AnimatedCounter, AnimatedProgressBar, EditorialReveal } from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Panel } from '@/components/ui/Panel';
import { EmptyState, WorkspaceSkeleton } from '@/components/ui/States';
import { useCountdown } from '@/hooks/useCountdown';
import { aptitudeService } from '@/services/aptitudeService';
import { AptitudeAttempt, PublicAptitudeQuestion } from '@/types/domain';
import { formatTimer } from '@/utils/formatters';

export function AptitudeTestPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { bumpMetrics } = useAuth();
  const { showToast } = useToast();

  const category = searchParams.get('category') || 'All';
  const difficulty = searchParams.get('difficulty') || 'All';
  const limit = Number(searchParams.get('limit') || 5);

  const [questions, setQuestions] = useState<PublicAptitudeQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [multiAnswers, setMultiAnswers] = useState<Record<string, number[]>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<AptitudeAttempt | null>(null);

  const submittedRef = useRef(false);
  const elapsedRef = useRef(0);

  useEffect(() => {
    let active = true;
    aptitudeService
      .getTestQuestions({ category, difficulty, limit })
      .then((list) => {
        if (active) setQuestions(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category, difficulty, limit]);

  const handleFinalize = useCallback(
    async (autoSubmitted = false) => {
      if (submittedRef.current || questions.length === 0) return;
      submittedRef.current = true;
      setSubmitting(true);
      try {
        const attempt = await aptitudeService.submitAttempt({
          category: category === 'All' ? 'Mixed Aptitude' : category,
          difficulty,
          questions,
          answers,
          multiAnswers,
          timeTakenSeconds: elapsedRef.current,
          autoSubmitted,
        });
        setResult(attempt);
        bumpMetrics();
        showToast({
          title: autoSubmitted ? 'Timer Expired — Test Auto-Submitted' : 'Aptitude Test Submitted',
          description: `Score: ${attempt.score}% (${attempt.correctCount}/${attempt.totalQuestions})`,
          type: autoSubmitted ? 'warning' : 'success',
        });
      } catch (err) {
        submittedRef.current = false;
        showToast({
          title: 'Submission Failed',
          description: err instanceof Error ? err.message : 'Retry submission.',
          type: 'error',
        });
      } finally {
        setSubmitting(false);
        setConfirmOpen(false);
      }
    },
    [answers, bumpMetrics, category, difficulty, multiAnswers, questions, showToast]
  );

  const { remaining, elapsed } = useCountdown({
    initialSeconds: Math.max(90, (questions.length || limit) * 60),
    active: !loading && questions.length > 0 && !result,
    onExpire: () => handleFinalize(true),
  });

  useEffect(() => {
    elapsedRef.current = elapsed;
  }, [elapsed]);

  if (loading) return <WorkspaceSkeleton />;

  if (questions.length === 0) {
    return (
      <EmptyState
        title="No questions available for this filter"
        description="Reset topic or difficulty to load questions."
        actionLabel="Back to Aptitude"
        onAction={() => navigate('/aptitude')}
      />
    );
  }

  if (result) {
    return (
      <EditorialReveal className="space-y-6">
        <Panel surface="elevated" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Badge tone={result.score >= 75 ? 'success' : result.score >= 50 ? 'warning' : 'error'}>
              Assessment Completed {result.autoSubmitted ? '• Auto-Submitted' : ''}
            </Badge>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-chalk mt-2">
              Score: <AnimatedCounter value={result.score} suffix="%" /> ({result.correctCount}/{result.totalQuestions})
            </h1>
            <p className="font-mono text-xs text-ash mt-1">
              {result.category} • Duration {formatTimer(result.timeTakenSeconds)}
            </p>
          </div>
          <div className="flex gap-3">
            <Link to="/aptitude">
              <Button variant="acid" leftIcon={<RotateCcw className="h-4 w-4" />}>
                Return to Aptitude
              </Button>
            </Link>
            <Link to="/analytics">
              <Button variant="outline">Analytics</Button>
            </Link>
          </div>
        </Panel>

        <Panel className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-chalk">Answer Review & Explanations</h2>
          {(result.review || []).map((item) => (
            <div key={item.questionId} className="rounded border border-bordergrey bg-carbon p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-medium text-chalk">
                  Q{item.number}. {item.question}
                </p>
                {item.isCorrect ? (
                  <Badge tone="success"><CheckCircle2 className="h-3.5 w-3.5" /> Correct</Badge>
                ) : (
                  <Badge tone="error"><XCircle className="h-3.5 w-3.5" /> Incorrect</Badge>
                )}
              </div>
              <p className="text-xs text-ash">
                Selected: <span className="text-chalk">{item.selectedIndex !== null ? item.options[item.selectedIndex] : 'Unanswered'}</span>
                {' • '}
                Correct: <span className="text-acidtext font-semibold">{item.options[item.correctIndex]}</span>
              </p>
              <p className="text-xs text-ash border-l-2 border-moss pl-3">{item.explanation}</p>
            </div>
          ))}
        </Panel>
      </EditorialReveal>
    );
  }

  const current = questions[currentIdx];
  const answeredCount = questions.filter((q) =>
    q.questionType === 'multi' ? (multiAnswers[q.id]?.length || 0) > 0 : answers[q.id] !== undefined
  ).length;
  const pct = Math.round((answeredCount / questions.length) * 100);

  return (
    <div className="space-y-6">
      {/* Distraction-Free Control Strip */}
      <Panel padding="p-4" className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Badge tone="acid">Question {currentIdx + 1} / {questions.length}</Badge>
          <span className="font-mono text-xs text-ash hidden sm:inline">
            Answered {answeredCount} of {questions.length}
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="w-28 hidden md:block">
            <AnimatedProgressBar percent={pct} />
          </div>
          <div
            className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 font-mono text-sm font-semibold ${
              remaining <= 30
                ? 'border-semantic-error text-semantic-error bg-semantic-error/10'
                : 'border-bordergrey text-chalk bg-carbon'
            }`}
            aria-label="Countdown timer"
          >
            <Clock className="h-4 w-4" />
            <span>{formatTimer(remaining)}</span>
          </div>
          <Button variant="acid" size="sm" onClick={() => setConfirmOpen(true)}>
            Submit Test
          </Button>
        </div>
      </Panel>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Panel className="lg:col-span-8 flex flex-col justify-between space-y-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.16 }}
              className="space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-2">
                  <Badge tone="neutral">{current.category}</Badge>
                  <Badge tone="copper">{current.topic}</Badge>
                  <Badge tone={current.difficulty === 'Hard' ? 'error' : current.difficulty === 'Medium' ? 'warning' : 'success'}>
                    {current.difficulty}
                  </Badge>
                </div>
                <button
                  type="button"
                  onClick={() => setFlagged((f) => ({ ...f, [current.id]: !f[current.id] }))}
                  className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                    flagged[current.id]
                      ? 'border-semantic-warning text-semantic-warning bg-semantic-warning/10'
                      : 'border-bordergrey text-ash hover:text-chalk'
                  }`}
                >
                  <Flag className="h-3 w-3" /> {flagged[current.id] ? 'Flagged' : 'Mark for Review'}
                </button>
              </div>

              <h1 className="font-display text-lg sm:text-xl font-semibold text-chalk leading-relaxed">
                {current.question}
              </h1>

              <div className="space-y-2.5 pt-2">
                {current.options.map((opt, idx) => {
                  const isMulti = current.questionType === 'multi';
                  const selected = isMulti
                    ? (multiAnswers[current.id] || []).includes(idx)
                    : answers[current.id] === idx;
                  const toggleOption = () => {
                    if (isMulti) {
                      setMultiAnswers((prev) => {
                        const existing = prev[current.id] || [];
                        const next = existing.includes(idx)
                          ? existing.filter((x) => x !== idx)
                          : [...existing, idx];
                        return { ...prev, [current.id]: next };
                      });
                    } else {
                      setAnswers((prev) => ({ ...prev, [current.id]: idx }));
                    }
                  };
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={toggleOption}
                      className={`w-full text-left rounded border p-3.5 text-sm transition-colors flex items-center gap-3 ${
                        selected
                          ? 'border-acidtext bg-acid/35 dark:bg-acid/10 text-chalk'
                          : 'border-bordergrey bg-carbon text-ash hover:border-moss hover:text-chalk'
                      }`}
                    >
                      <span
                        className={`h-6 w-6 rounded-sm font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                          selected ? 'bg-acid text-onaccent border border-acidtext/25' : 'bg-elevated text-ash'
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-between pt-4 border-t border-bordergrey">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            >
              Previous
            </Button>
            {currentIdx < questions.length - 1 ? (
              <Button
                variant="acid"
                size="sm"
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
              >
                Next Question
              </Button>
            ) : (
              <Button variant="acid" size="sm" onClick={() => setConfirmOpen(true)}>
                Finish & Submit
              </Button>
            )}
          </div>
        </Panel>

        {/* Question Palette */}
        <Panel surface="elevated" className="lg:col-span-4 space-y-4 h-fit">
          <h2 className="font-mono text-xs uppercase tracking-wider text-copper">Question Navigator</h2>
          <div className="grid grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const isAns =
                q.questionType === 'multi'
                  ? (multiAnswers[q.id]?.length || 0) > 0
                  : answers[q.id] !== undefined;
              const isFlag = flagged[q.id];
              const isCur = idx === currentIdx;

              let cls = 'bg-carbon text-ash border-bordergrey';
              if (isFlag) cls = 'bg-semantic-warning/15 text-semantic-warning border-semantic-warning/50';
              else if (isAns) cls = 'bg-acid text-onaccent border-acidtext/40 font-semibold';

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  aria-label={`Question ${idx + 1}`}
                  className={`h-9 rounded-sm border font-mono text-xs font-semibold ${cls} ${
                    isCur ? 'ring-2 ring-acidtext' : ''
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </Panel>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => handleFinalize(false)}
        loading={submitting}
        title="Submit Aptitude Assessment?"
        description={`You have answered ${answeredCount} of ${questions.length} questions. Confirm to calculate your score and inspect explanations.`}
        confirmLabel="Submit Assessment"
      />
    </div>
  );
}
