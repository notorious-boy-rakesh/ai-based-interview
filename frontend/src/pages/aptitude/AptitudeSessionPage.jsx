import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Bookmark, CheckCircle2, Clock, Flag } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/common/Skeleton';
import { useToast } from '@/context/ToastContext';
import { aptitudeService } from '@/services/aptitudeService';
import { useAppStore } from '@/store/useAppStore';
import { formatTimer } from '@/utils/formatters';

export function AptitudeSessionPage({ mode = 'practice' }) {
  const isTimed = mode === 'assessment';
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const bumpMetrics = useAppStore((s) => s.bumpMetrics);

  const category = searchParams.get('category') || 'All';
  const topic = searchParams.get('topic') || 'All';
  const difficulty = searchParams.get('difficulty') || 'All';
  const limit = Number(searchParams.get('limit') || 5);

  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [markedForReview, setMarkedForReview] = useState({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(limit * 60);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submittedRef = useRef(false);

  useEffect(() => {
    let active = true;
    aptitudeService
      .getSessionQuestions({ category, topic, difficulty, limit })
      .then((list) => {
        if (!active) return;
        setQuestions(list);
        setRemainingSeconds(Math.max(60, list.length * 60));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category, topic, difficulty, limit]);

  const handleSubmit = useCallback(
    async (autoSubmitted = false) => {
      if (submittedRef.current || questions.length === 0) return;
      submittedRef.current = true;
      setSubmitting(true);
      try {
        const result = await aptitudeService.submitAttempt({
          category: category === 'All' ? 'Mixed Aptitude' : category,
          mode: isTimed ? 'Timed Assessment' : 'Practice',
          difficulty,
          questions,
          answers,
          timeTakenSeconds: elapsedSeconds,
          autoSubmitted,
        });
        bumpMetrics();
        showToast({
          title: autoSubmitted ? 'Time Expired — Auto-Submitted' : 'Assessment Submitted',
          description: `Scored ${result.score}% (${result.correctCount}/${result.totalQuestions}).`,
          type: autoSubmitted ? 'warning' : 'success',
        });
        navigate('/student/aptitude/result', { state: { result }, replace: true });
      } catch (err) {
        submittedRef.current = false;
        showToast({ title: 'Submission Failed', description: err.message, type: 'error' });
      } finally {
        setSubmitting(false);
        setConfirmOpen(false);
      }
    },
    [answers, bumpMetrics, category, difficulty, elapsedSeconds, isTimed, navigate, questions, showToast]
  );

  // Timer management with cleanup
  useEffect(() => {
    if (loading || questions.length === 0) return undefined;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      if (isTimed) {
        setRemainingSeconds((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            handleSubmit(true);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [loading, questions.length, isTimed, handleSubmit]);

  if (loading) return <Skeleton className="h-96 w-full rounded-xl" />;

  if (questions.length === 0) {
    return (
      <EmptyState
        title="No matching aptitude questions found"
        description="Try selecting 'All' for topic or difficulty to load available questions."
        actionLabel="Back to Aptitude Home"
        onAction={() => navigate('/student/aptitude')}
      />
    );
  }

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const progressPct = Math.round((answeredCount / questions.length) * 100);

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <Card padding="p-4" className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Badge tone={isTimed ? 'violet' : 'brand'}>
            {isTimed ? 'Timed Assessment' : 'Practice Mode'}
          </Badge>
          <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Question {currentIndex + 1} of {questions.length}
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
            <span>Progress: {answeredCount}/{questions.length}</span>
            <div className="h-2 w-24 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-brand-600 transition-all" style={{ width: `${progressPct}%` }} />
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-sm font-semibold ${
              isTimed && remainingSeconds <= 30
                ? 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
            }`}
            aria-label={isTimed ? 'Remaining time' : 'Elapsed time'}
          >
            <Clock className="h-4 w-4" />
            <span>{isTimed ? formatTimer(remainingSeconds) : formatTimer(elapsedSeconds)}</span>
          </div>

          <Button variant="primary" size="sm" onClick={() => setConfirmOpen(true)}>
            Submit Test
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Question */}
        <Card className="lg:col-span-2 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge tone="neutral">{currentQuestion.category}</Badge>
                <Badge tone="info">{currentQuestion.topic}</Badge>
                <Badge tone={currentQuestion.difficulty === 'Hard' ? 'error' : currentQuestion.difficulty === 'Medium' ? 'warning' : 'success'}>
                  {currentQuestion.difficulty}
                </Badge>
              </div>
              <button
                type="button"
                onClick={() =>
                  setMarkedForReview((prev) => ({
                    ...prev,
                    [currentQuestion.id]: !prev[currentQuestion.id],
                  }))
                }
                className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md border transition-colors ${
                  markedForReview[currentQuestion.id]
                    ? 'bg-amber-50 border-amber-300 text-amber-700 dark:bg-amber-950/50 dark:border-amber-700 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                {markedForReview[currentQuestion.id] ? 'Marked for Review' : 'Mark for Review'}
              </button>
            </div>

            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white whitespace-pre-line leading-relaxed">
              {currentQuestion.question}
            </h2>

            <div className="space-y-2.5 pt-2">
              {currentQuestion.options.map((opt, idx) => {
                const selected = answers[currentQuestion.id] === idx;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => ({
                        ...prev,
                        [currentQuestion.id]: idx,
                      }))
                    }
                    className={`w-full text-left rounded-xl border p-3.5 text-sm transition-all flex items-center gap-3 ${
                      selected
                        ? 'border-brand-600 bg-brand-50/70 dark:bg-brand-950/40 text-brand-900 dark:text-brand-100 ring-2 ring-brand-500/20'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <span
                      className={`h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center shrink-0 ${
                        selected
                          ? 'bg-brand-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            >
              Previous
            </Button>

            {currentIndex < questions.length - 1 ? (
              <Button
                variant="primary"
                size="sm"
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
              >
                Next Question
              </Button>
            ) : (
              <Button
                variant="success"
                size="sm"
                leftIcon={<CheckCircle2 className="h-4 w-4" />}
                onClick={() => setConfirmOpen(true)}
              >
                Finish & Submit
              </Button>
            )}
          </div>
        </Card>

        {/* Question Palette */}
        <Card className="space-y-4 h-fit">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Bookmark className="h-4 w-4 text-brand-600" /> Question Palette
          </h3>
          <div className="grid grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const isAnswered = answers[q.id] !== undefined;
              const isReview = markedForReview[q.id];
              const isCurrent = idx === currentIndex;
              let colorClass = 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
              if (isReview) colorClass = 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-400';
              else if (isAnswered) colorClass = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-400';

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Go to question ${idx + 1}`}
                  className={`h-9 rounded-lg border text-xs font-semibold transition-all ${colorClass} ${
                    isCurrent ? 'ring-2 ring-brand-600 border-brand-600' : 'border-transparent'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-emerald-200 dark:bg-emerald-900 inline-block" /> Answered ({answeredCount})
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-amber-200 dark:bg-amber-900 inline-block" /> Marked for Review ({Object.values(markedForReview).filter(Boolean).length})
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-slate-200 dark:bg-slate-700 inline-block" /> Unanswered ({questions.length - answeredCount})
            </div>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => handleSubmit(false)}
        loading={submitting}
        variant="primary"
        title="Submit Aptitude Assessment?"
        description={`You have answered ${answeredCount} out of ${questions.length} questions. Once submitted, your score and detailed explanations will be generated.`}
        confirmLabel="Submit Now"
      />
    </div>
  );
}
