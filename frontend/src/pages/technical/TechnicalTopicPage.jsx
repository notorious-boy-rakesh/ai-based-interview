import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, CheckCircle2, Clock, Search, XCircle } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { Input } from '@/components/common/Input';
import { Select } from '@/components/common/Select';
import { Skeleton } from '@/components/common/Skeleton';
import { TECHNICAL_TOPICS } from '@/data/technicalQuestions';
import { useToast } from '@/context/ToastContext';
import { technicalService } from '@/services/technicalService';
import { useAppStore } from '@/store/useAppStore';
import { formatTimer } from '@/utils/formatters';

export function TechnicalTopicPage() {
  const { topic } = useParams();
  const [searchParams] = useSearchParams();
  const isTimedMode = searchParams.get('mode') === 'timed';
  const { showToast } = useToast();
  const bumpMetrics = useAppStore((s) => s.bumpMetrics);

  const [questions, setQuestions] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [progress, setProgress] = useState({});
  const [loading, setLoading] = useState(true);

  const [difficulty, setDifficulty] = useState('All');
  const [search, setSearch] = useState('');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [revealed, setRevealed] = useState({});
  const [timerSeconds, setTimerSeconds] = useState(300);
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const topicInfo = TECHNICAL_TOPICS.find((t) => t.id === topic);

  useEffect(() => {
    let active = true;
    setLoading(true);
    technicalService
      .getQuestions({ topicId: topic || 'all', difficulty, search, bookmarkedOnly })
      .then((res) => {
        if (!active) return;
        setQuestions(res.questions);
        setBookmarks(res.bookmarks);
        setProgress(res.progress);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [topic, difficulty, search, bookmarkedOnly]);

  useEffect(() => {
    if (!isTimedMode || quizSubmitted) return undefined;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setQuizSubmitted(true);
          showToast({
            title: 'Technical Quiz Time Expired',
            description: 'Answers locked and review explanations unlocked.',
            type: 'warning',
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isTimedMode, quizSubmitted, showToast]);

  const handleToggleBookmark = (questionId) => {
    const next = technicalService.toggleBookmark(questionId);
    setBookmarks(next);
  };

  const handleSelectOption = (question, idx) => {
    if (isTimedMode && quizSubmitted) return;
    const isCorrect = idx === question.correctIndex;
    const nextProgress = technicalService.recordAnswer(question.id, idx, isCorrect);
    setProgress(nextProgress);
    setRevealed((prev) => ({ ...prev, [question.id]: true }));
    bumpMetrics();
  };

  const answeredCount = questions.filter((q) => progress[q.id]).length;
  const correctCount = questions.filter((q) => progress[q.id]?.isCorrect).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/student/technical">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Topics
            </Button>
          </Link>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {topicInfo ? topicInfo.name : 'All Technical Topics'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {answeredCount} answered • {correctCount} correct
            </p>
          </div>
        </div>

        {isTimedMode && (
          <div className="flex items-center gap-3">
            <Badge tone={timerSeconds <= 30 ? 'error' : 'violet'}>
              <Clock className="h-3.5 w-3.5" /> {formatTimer(timerSeconds)}
            </Badge>
            {!quizSubmitted && (
              <Button variant="primary" size="sm" onClick={() => setQuizSubmitted(true)}>
                Finish Quiz
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Filters */}
      <Card padding="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <Input
            label="Search Questions"
            placeholder="Search pointers, ACID, deadlock..."
            leftIcon={<Search className="h-4 w-4" />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select
            label="Difficulty Level"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            options={['All', 'Beginner', 'Intermediate', 'Advanced']}
          />
          <Button
            variant={bookmarkedOnly ? 'primary' : 'outline'}
            leftIcon={<Bookmark className="h-4 w-4" />}
            onClick={() => setBookmarkedOnly((p) => !p)}
            className="w-full"
          >
            {bookmarkedOnly ? 'Showing Bookmarked' : 'Filter Bookmarks'}
          </Button>
        </div>
      </Card>

      {/* Question List */}
      {loading ? (
        <Skeleton className="h-72 w-full rounded-xl" />
      ) : questions.length === 0 ? (
        <EmptyState
          title="No technical questions match these filters"
          description="Clear search or difficulty filters to inspect all available questions."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearch('');
            setDifficulty('All');
            setBookmarkedOnly(false);
          }}
        />
      ) : (
        <div className="space-y-4">
          {questions.map((q, index) => {
            const answerState = progress[q.id];
            const isBookmarked = bookmarks.includes(q.id);
            const showExplanation = !isTimedMode ? Boolean(revealed[q.id] || answerState) : quizSubmitted;

            return (
              <Card key={q.id} className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="neutral">{q.topic}</Badge>
                      <Badge
                        tone={
                          q.difficulty === 'Advanced'
                            ? 'error'
                            : q.difficulty === 'Intermediate'
                            ? 'warning'
                            : 'success'
                        }
                      >
                        {q.difficulty}
                      </Badge>
                    </div>
                    <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                      {index + 1}. {q.question}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleBookmark(q.id)}
                    aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark question'}
                    className={`rounded-lg p-2 border transition-colors ${
                      isBookmarked
                        ? 'bg-amber-50 border-amber-300 text-amber-600 dark:bg-amber-950/50 dark:border-amber-700'
                        : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    <Bookmark className="h-4 w-4" fill={isBookmarked ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, idx) => {
                    const isSelected = answerState?.selectedIndex === idx;
                    const isCorrectOpt = q.correctIndex === idx;
                    let style =
                      'border-slate-200 dark:border-slate-800 hover:border-brand-400 text-slate-700 dark:text-slate-200';
                    if (showExplanation) {
                      if (isCorrectOpt) {
                        style =
                          'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200';
                      } else if (isSelected && !isCorrectOpt) {
                        style =
                          'border-red-500 bg-red-50/70 dark:bg-red-950/40 text-red-900 dark:text-red-200';
                      }
                    } else if (isSelected) {
                      style = 'border-brand-600 bg-brand-50/70 dark:bg-brand-950/40';
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleSelectOption(q, idx)}
                        className={`text-left rounded-lg border p-3 text-xs sm:text-sm transition-all flex items-start gap-2.5 ${style}`}
                      >
                        <span className="font-semibold shrink-0">{String.fromCharCode(65 + idx)}.</span>
                        <span className="flex-1">{opt}</span>
                        {showExplanation && isCorrectOpt && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                        )}
                        {showExplanation && isSelected && !isCorrectOpt && (
                          <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {showExplanation && (
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                    <span className="font-semibold text-brand-700 dark:text-brand-300">Explanation: </span>
                    {q.explanation}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
