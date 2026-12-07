import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, MessageSquare, Send, Sparkles } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DemoBanner } from '@/components/common/DemoBanner';
import { Skeleton } from '@/components/common/Skeleton';
import { useToast } from '@/context/ToastContext';
import { interviewService } from '@/services/interviewService';
import { useAppStore } from '@/store/useAppStore';
import { formatTimer } from '@/utils/formatters';

const DEFAULT_SETUP = {
  type: 'Technical',
  subject: 'Data Structures & Algorithms',
  difficulty: 'Intermediate',
  questionCount: 4,
  durationMinutes: 15,
};

export function InterviewSessionPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const bumpMetrics = useAppStore((s) => s.bumpMetrics);

  const setup = location.state?.setup || DEFAULT_SETUP;

  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answersMap, setAnswersMap] = useState({});
  const [feedbackMap, setFeedbackMap] = useState({});
  const [evaluating, setEvaluating] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState((setup.durationMinutes || 15) * 60);

  const endedRef = useRef(false);

  useEffect(() => {
    let active = true;
    interviewService
      .createSessionQuestions(setup)
      .then((list) => {
        if (!active) return;
        setQuestions(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [setup]);

  const handleFinishInterview = useCallback(async () => {
    if (endedRef.current || questions.length === 0) return;
    endedRef.current = true;
    setFinalizing(true);
    try {
      const report = await interviewService.finalizeInterview({
        setup,
        questions,
        answersMap,
      });
      bumpMetrics();
      showToast({
        title: 'Mock Interview Completed',
        description: `Overall simulated score: ${report.overallScore}%`,
        type: 'success',
      });
      navigate('/student/interview/report', { state: { report }, replace: true });
    } catch (err) {
      endedRef.current = false;
      showToast({ title: 'Error Completing Interview', description: err.message, type: 'error' });
    } finally {
      setFinalizing(false);
      setConfirmEndOpen(false);
    }
  }, [answersMap, bumpMetrics, navigate, questions, setup, showToast]);

  useEffect(() => {
    if (loading || questions.length === 0) return undefined;
    const interval = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleFinishInterview();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [loading, questions.length, handleFinishInterview]);

  if (loading) return <Skeleton className="h-[460px] w-full rounded-xl" />;

  const currentQuestion = questions[currentIndex];
  const currentAnswer = answersMap[currentQuestion.id] || '';
  const currentFeedback = feedbackMap[currentQuestion.id];

  const handleSubmitAnswer = async () => {
    if (!currentAnswer.trim()) {
      showToast({
        title: 'Answer Required',
        description: 'Write your response before submitting for simulated feedback.',
        type: 'warning',
      });
      return;
    }
    setEvaluating(true);
    try {
      const evalRes = await interviewService.evaluateAnswer(currentQuestion, currentAnswer);
      setFeedbackMap((prev) => ({ ...prev, [currentQuestion.id]: evalRes }));
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-5">
      <DemoBanner
        title="Simulated Interview Evaluation"
        description="Interviewer feedback and scores are generated locally from keyword coverage, structure, and completeness — not live AI evaluation."
      />

      {/* Session Header */}
      <Card padding="p-4" className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge tone="violet">{setup.type} Interview</Badge>
          <Badge tone="neutral">{setup.subject}</Badge>
          <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            Question {currentIndex + 1} of {questions.length}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-1.5 font-mono text-sm font-semibold">
            <Clock className="h-4 w-4 text-brand-600" />
            <span>{formatTimer(remainingSeconds)}</span>
          </div>
          <Button variant="danger" size="sm" onClick={() => setConfirmEndOpen(true)}>
            End Interview
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Question & Answer Workspace */}
        <Card className="lg:col-span-2 space-y-5">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-full bg-brand-600 text-white flex items-center justify-center shrink-0">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                  SkillNex Simulated Interviewer
                </span>
                <Badge tone="neutral">{currentQuestion.difficulty}</Badge>
              </div>
              <h2 className="mt-1.5 text-base sm:text-lg font-semibold text-slate-900 dark:text-white leading-relaxed">
                {currentQuestion.question}
              </h2>
            </div>
          </div>

          <div>
            <label
              htmlFor="interview-answer"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2"
            >
              Your Response
            </label>
            <textarea
              id="interview-answer"
              rows={7}
              value={currentAnswer}
              onChange={(e) =>
                setAnswersMap((prev) => ({
                  ...prev,
                  [currentQuestion.id]: e.target.value,
                }))
              }
              placeholder="Structure your answer clearly: core concept, mechanism, time/space complexity or STAR example, and edge cases..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 text-sm text-slate-900 dark:text-slate-100 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
            />
            <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
              <span>{currentAnswer.trim().split(/\s+/).filter(Boolean).length} words</span>
              <span>Aim for 35–90 concise words</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            >
              Previous
            </Button>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Send className="h-3.5 w-3.5" />}
                onClick={handleSubmitAnswer}
                loading={evaluating}
              >
                Submit Answer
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
                  onClick={() => setConfirmEndOpen(true)}
                >
                  Generate Final Report
                </Button>
              )}
            </div>
          </div>
        </Card>

        {/* Simulated Instant Feedback Panel */}
        <Card className="space-y-4 h-fit">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-violet-600" /> Simulated Interviewer Feedback
          </h3>
          {!currentFeedback ? (
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Submit your response to preview simulated dimension scores, constructive feedback, and a follow-up prompt.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">Question Score</span>
                <Badge tone={currentFeedback.score >= 75 ? 'success' : 'warning'}>
                  {currentFeedback.score}% (Simulated)
                </Badge>
              </div>

              <div className="space-y-2 text-xs">
                {[
                  ['Technical Accuracy', currentFeedback.dimensions.technicalAccuracy],
                  ['Relevance', currentFeedback.dimensions.relevance],
                  ['Communication', currentFeedback.dimensions.communication],
                  ['Completeness', currentFeedback.dimensions.completeness],
                  ['Confidence (Text)', currentFeedback.dimensions.confidence],
                ].map(([label, val]) => (
                  <div key={label}>
                    <div className="flex justify-between mb-0.5">
                      <span className="text-slate-600 dark:text-slate-300">{label}</span>
                      <span className="font-semibold">{val}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full bg-brand-600" style={{ width: `${val}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="surface-subtle p-3 text-xs text-slate-700 dark:text-slate-200">
                <p className="font-semibold mb-1">Feedback:</p>
                <p>{currentFeedback.feedback}</p>
              </div>

              <div className="rounded-lg border border-violet-200 dark:border-violet-800 bg-violet-50/70 dark:bg-violet-950/30 p-3 text-xs">
                <p className="font-semibold text-violet-800 dark:text-violet-300">Sample Follow-up Question:</p>
                <p className="text-violet-900 dark:text-violet-200 mt-1">{currentFeedback.followUp}</p>
              </div>
            </div>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={confirmEndOpen}
        onClose={() => setConfirmEndOpen(false)}
        onConfirm={handleFinishInterview}
        loading={finalizing}
        variant="primary"
        title="Finish Mock Interview?"
        description="SkillNex will evaluate all answered questions and generate your simulated 5-dimension Mock Interview Report."
        confirmLabel="Finish & View Report"
      />
    </div>
  );
}
