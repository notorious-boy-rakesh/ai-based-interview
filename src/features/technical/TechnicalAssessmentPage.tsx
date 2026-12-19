import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, CheckCircle2, Clock, Search, XCircle } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { EditorialReveal, StaggerGroup, StaggerItem } from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Panel } from '@/components/ui/Panel';
import { Select } from '@/components/ui/Select';
import { EmptyState, WorkspaceSkeleton } from '@/components/ui/States';
import { TECHNICAL_TOPICS } from '@/data/mock/technical';
import { useCountdown } from '@/hooks/useCountdown';
import { TechnicalAnswerRecord, technicalService } from '@/services/technicalService';
import { PublicTechnicalQuestion } from '@/types/domain';
import { formatTimer } from '@/utils/formatters';

export function TechnicalAssessmentPage() {
  const [searchParams] = useSearchParams();
  const topicId = searchParams.get('topic') || 'all';
  const isTimed = searchParams.get('timed') === 'true';
  const { bumpMetrics } = useAuth();
  const { showToast } = useToast();

  const [questions, setQuestions] = useState<PublicTechnicalQuestion[]>([]);
  const [progress, setProgress] = useState<Record<string, TechnicalAnswerRecord>>({});
  const [loading, setLoading] = useState(true);
  const [difficulty, setDifficulty] = useState('All');
  const [search, setSearch] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    technicalService
      .getQuestions({ topicId, difficulty, search })
      .then((res) => {
        if (!active) return;
        setQuestions(res.questions);
        setProgress(res.progress);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [topicId, difficulty, search]);

  const handleFinishTimed = useCallback(() => {
    setSubmitted(true);
    showToast({
      title: 'Technical Assessment Completed',
      description: 'Answers locked and explanations unlocked.',
      type: 'info',
    });
  }, [showToast]);

  const { remaining } = useCountdown({
    initialSeconds: 300,
    active: isTimed && !submitted && !loading && questions.length > 0,
    onExpire: handleFinishTimed,
  });

  const handleSelect = (q: PublicTechnicalQuestion, optionIdx: number) => {
    if (isTimed && submitted) return;
    if (q.questionType === 'multi') {
      const existing = progress[q.id]?.selectedIndices || [];
      const nextIndices = existing.includes(optionIdx)
        ? existing.filter((i) => i !== optionIdx)
        : [...existing, optionIdx];
      if (nextIndices.length === 0) return;
      const next = technicalService.submitAnswer(q.id, nextIndices);
      setProgress(next);
      bumpMetrics();
      return;
    }
    const next = technicalService.submitAnswer(q.id, [optionIdx]);
    setProgress(next);
    bumpMetrics();
  };

  const topicTitle = TECHNICAL_TOPICS.find((t) => t.id === topicId)?.name || 'All Technical Domains';
  const answeredCount = questions.filter((q) => Boolean(progress[q.id])).length;
  const correctCount = questions.filter((q) => progress[q.id]?.isCorrect).length;

  return (
    <div className="space-y-6">
      <EditorialReveal className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/technical">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Topics
            </Button>
          </Link>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-chalk">{topicTitle}</h1>
            <p className="font-mono text-xs text-ash">
              {answeredCount} answered • {correctCount} correct
            </p>
          </div>
        </div>

        {isTimed && (
          <div className="flex items-center gap-3">
            <Badge tone={remaining <= 30 ? 'error' : 'acid'}>
              <Clock className="h-3.5 w-3.5" /> {formatTimer(remaining)}
            </Badge>
            {!submitted && (
              <Button variant="acid" size="sm" onClick={handleFinishTimed}>
                Submit Assessment
              </Button>
            )}
          </div>
        )}
      </EditorialReveal>

      <Panel padding="p-4" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          label="Search Questions"
          placeholder="Search B+ Tree, GIL, RAII, TCP..."
          leftIcon={<Search className="h-4 w-4" />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select
          label="Difficulty Filter"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          options={['All', 'Beginner', 'Intermediate', 'Advanced']}
        />
      </Panel>

      {loading ? (
        <WorkspaceSkeleton />
      ) : questions.length === 0 ? (
        <EmptyState
          title="No technical questions match your filter"
          actionLabel="Clear Filters"
          onAction={() => {
            setDifficulty('All');
            setSearch('');
          }}
        />
      ) : (
        <StaggerGroup className="space-y-4">
          {questions.map((q, idx) => {
            const ans = progress[q.id];
            const showExplanation = isTimed ? submitted : Boolean(ans);

            return (
              <StaggerItem key={q.id}>
                <Panel className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="copper">{q.topic}</Badge>
                    <Badge tone={q.difficulty === 'Advanced' ? 'error' : q.difficulty === 'Intermediate' ? 'warning' : 'success'}>
                      {q.difficulty}
                    </Badge>
                  </div>

                  <h2 className="font-display text-base sm:text-lg font-semibold text-chalk">
                    {idx + 1}. {q.question}
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt, optIdx) => {
                      const selected =
                        q.questionType === 'multi'
                          ? Boolean(ans?.selectedIndices?.includes(optIdx))
                          : ans?.selectedIndex === optIdx;
                      const isRight = Boolean(
                        ans && (ans.correctIndices?.includes(optIdx) || ans.correctIndex === optIdx)
                      );
                      let cls = 'border-bordergrey bg-carbon text-ash hover:border-moss hover:text-chalk';
                      if (showExplanation) {
                        if (isRight) cls = 'border-semantic-success bg-semantic-success/10 text-chalk';
                        else if (selected && !isRight) cls = 'border-semantic-error bg-semantic-error/10 text-chalk';
                      } else if (selected) {
                        cls = 'border-acidtext bg-acid/35 dark:bg-acid/10 text-chalk';
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleSelect(q, optIdx)}
                          className={`text-left rounded border p-3 text-xs sm:text-sm transition-colors flex items-start gap-2.5 ${cls}`}
                        >
                          <span className="font-mono text-xs font-bold shrink-0">{String.fromCharCode(65 + optIdx)}.</span>
                          <span className="flex-1">{opt}</span>
                          {showExplanation && isRight && <CheckCircle2 className="h-4 w-4 text-semantic-success shrink-0" />}
                          {showExplanation && selected && !isRight && <XCircle className="h-4 w-4 text-semantic-error shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  <AnimatePresence>
                    {showExplanation && ans?.explanation && (
                      <motion.p
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="text-xs sm:text-sm text-ash border-l-2 border-acidtext pl-3"
                      >
                        <span className="font-mono text-acidtext text-xs uppercase mr-2 font-semibold">Explanation:</span>
                        {ans.explanation}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </Panel>
              </StaggerItem>
            );
          })}
        </StaggerGroup>
      )}
    </div>
  );
}
