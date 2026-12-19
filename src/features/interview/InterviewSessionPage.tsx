import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Clock, Loader2, Send } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Panel } from '@/components/ui/Panel';
import { SimulationNotice, WorkspaceSkeleton } from '@/components/ui/States';
import { useCountdown } from '@/hooks/useCountdown';
import { interviewService } from '@/services/interviewService';
import { InterviewQuestionItem, InterviewSetupConfig, InterviewTurn } from '@/types/domain';
import { formatTimer } from '@/utils/formatters';

const DEFAULT_SETUP: InterviewSetupConfig = {
  type: 'Technical',
  topic: 'Data Structures & Algorithms',
  difficulty: 'Intermediate',
  questionCount: 3,
  durationMinutes: 15,
};

export function InterviewSessionPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { bumpMetrics } = useAuth();
  const { showToast } = useToast();

  const setup: InterviewSetupConfig =
    (location.state as { setup?: InterviewSetupConfig } | null)?.setup || DEFAULT_SETUP;

  const [questions, setQuestions] = useState<InterviewQuestionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [qIndex, setQIndex] = useState(0);
  const [draft, setDraft] = useState('');
  const [answersMap, setAnswersMap] = useState<Record<string, string>>({});
  const [turns, setTurns] = useState<InterviewTurn[]>([]);
  const [typing, setTyping] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [finalizing, setFinalizing] = useState(false);

  const endedRef = useRef(false);

  useEffect(() => {
    let active = true;
    interviewService
      .startSession(setup)
      .then((list) => {
        if (!active) return;
        setQuestions(list);
        if (list[0]) {
          setTurns([
            {
              id: `turn-init`,
              sender: 'interviewer',
              text: list[0].question,
              timestamp: new Date().toLocaleTimeString(),
            },
          ]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [setup]);

  const handleComplete = useCallback(async () => {
    if (endedRef.current || questions.length === 0) return;
    endedRef.current = true;
    setFinalizing(true);
    try {
      const report = await interviewService.finalizeSession({
        setup,
        questions,
        answers: answersMap,
      });
      bumpMetrics();
      showToast({
        title: 'Interview Completed',
        description: `Simulated Overall Score: ${report.overallScore}%`,
        type: 'success',
      });
      navigate('/interview/report', { state: { report }, replace: true });
    } catch (err) {
      endedRef.current = false;
      showToast({
        title: 'Error Completing Interview',
        description: err instanceof Error ? err.message : 'Retry.',
        type: 'error',
      });
    } finally {
      setFinalizing(false);
      setConfirmEnd(false);
    }
  }, [answersMap, bumpMetrics, navigate, questions, setup, showToast]);

  const { remaining } = useCountdown({
    initialSeconds: (setup.durationMinutes || 15) * 60,
    active: !loading && questions.length > 0,
    onExpire: handleComplete,
  });

  if (loading) return <WorkspaceSkeleton />;

  const currentQuestion = questions[qIndex];
  const isCompletedAll = qIndex >= questions.length;

  const handleSendAnswer = async () => {
    if (!currentQuestion || !draft.trim()) {
      showToast({ title: 'Enter a response first', type: 'warning' });
      return;
    }

    const answerText = draft.trim();
    const candidateTurn: InterviewTurn = {
      id: `turn-c-${Date.now()}`,
      sender: 'candidate',
      text: answerText,
      timestamp: new Date().toLocaleTimeString(),
    };
    setTurns((prev) => [...prev, candidateTurn]);
    setAnswersMap((prev) => ({ ...prev, [currentQuestion.id]: answerText }));
    setDraft('');
    setTyping(true);

    try {
      const evalRes = await interviewService.evaluateTurn(currentQuestion, answerText);
      const nextIdx = qIndex + 1;
      const nextQuestion = questions[nextIdx];

      const feedbackTurn: InterviewTurn = {
        id: `turn-f-${Date.now()}`,
        sender: 'feedback',
        text: evalRes.feedback,
        score: evalRes.score,
        followUp: evalRes.followUp,
        timestamp: new Date().toLocaleTimeString(),
      };

      const additions: InterviewTurn[] = [feedbackTurn];
      if (nextQuestion) {
        additions.push({
          id: `turn-q-${Date.now() + 1}`,
          sender: 'interviewer',
          text: nextQuestion.question,
          timestamp: new Date().toLocaleTimeString(),
        });
      }

      setTurns((prev) => [...prev, ...additions]);
      setQIndex(nextIdx);
    } finally {
      setTyping(false);
    }
  };

  return (
    <div className="space-y-5">
      <SimulationNotice
        label="Simulated Conversation"
        message="Interviewer prompts and turn-by-turn evaluations use local heuristics — not live Gemini API streaming."
      />

      <Panel padding="p-4" className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge tone="acid">{setup.type}</Badge>
          <Badge tone="copper">{setup.topic}</Badge>
          <span className="font-mono text-xs text-ash">
            Progress: {Math.min(qIndex + 1, questions.length)} / {questions.length}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded border border-bordergrey bg-carbon px-3 py-1.5 font-mono text-xs text-chalk">
            <Clock className="h-3.5 w-3.5 text-acidtext" /> {formatTimer(remaining)}
          </span>
          <Button variant="danger" size="sm" onClick={() => setConfirmEnd(true)}>
            End Interview
          </Button>
        </div>
      </Panel>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          {/* Conversation History */}
          <Panel className="space-y-4 min-h-[380px] max-h-[520px] overflow-y-auto">
            <AnimatePresence initial={false}>
              {turns.map((t) => (
                <motion.div
                  key={t.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className={`rounded p-4 border text-sm space-y-1.5 ${
                    t.sender === 'interviewer'
                      ? 'border-bordergrey bg-carbon mr-6'
                      : t.sender === 'candidate'
                      ? 'border-acidtext/45 dark:border-acid/40 bg-acid/25 dark:bg-acid/5 ml-6'
                      : 'border-copper/40 bg-copper/10 mr-6'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider">
                    <span className={t.sender === 'candidate' ? 'text-acidtext' : t.sender === 'feedback' ? 'text-copper' : 'text-ash'}>
                      {t.sender === 'interviewer'
                        ? 'Interviewer Prompt'
                        : t.sender === 'candidate'
                        ? 'Candidate Response'
                        : 'Simulated Turn Feedback'}
                    </span>
                    {t.score !== undefined && <Badge tone="acid">Score {t.score}%</Badge>}
                  </div>
                  <p className="text-chalk leading-relaxed">{t.text}</p>
                  {t.followUp && (
                    <p className="text-xs text-copper pt-1">
                      <span className="font-mono uppercase text-[10px] mr-1">Follow-up to consider:</span>
                      {t.followUp}
                    </p>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {typing && (
              <div className="inline-flex items-center gap-2 rounded border border-bordergrey bg-carbon px-3.5 py-2 font-mono text-xs text-ash">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-acidtext" />
                <span>Evaluating response...</span>
              </div>
            )}
          </Panel>

          {/* Response Input */}
          <Panel padding="p-4" className="space-y-3">
            {isCompletedAll ? (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-chalk">
                  All {questions.length} interview prompts have been answered. Generate your feedback report now.
                </p>
                <Button variant="acid" size="lg" loading={finalizing} onClick={handleComplete}>
                  Generate Feedback Report
                </Button>
              </div>
            ) : (
              <>
                <label htmlFor="candidate-response" className="block font-mono text-[11px] uppercase tracking-wider text-ash">
                  Your Response
                </label>
                <textarea
                  id="candidate-response"
                  rows={4}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Articulate your reasoning clearly, covering core mechanism, complexity/trade-offs, and an example..."
                  className="w-full rounded bg-carbon border border-bordergrey p-3 text-sm text-chalk placeholder:text-ash/50 focus:border-acid"
                />
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-ash">
                    {draft.trim().split(/\s+/).filter(Boolean).length} words
                  </span>
                  <Button variant="acid" leftIcon={<Send className="h-4 w-4" />} onClick={handleSendAnswer} loading={typing}>
                    Submit Answer
                  </Button>
                </div>
              </>
            )}
          </Panel>
        </div>

        {/* Right Session Tracker & Rubric Sidebar */}
        <div className="lg:col-span-4 space-y-4">
          <Panel surface="elevated" className="space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-wider text-copper">
              Question Progress
            </p>
            <div className="space-y-2">
              {questions.map((q, idx) => {
                const answered = Boolean(answersMap[q.id]);
                const active = idx === qIndex && !isCompletedAll;
                return (
                  <div
                    key={q.id}
                    className={`rounded border p-2.5 text-xs flex items-center justify-between gap-2 ${
                      active
                        ? 'border-acidtext bg-acid/25 dark:bg-acid/10 text-chalk'
                        : 'border-bordergrey bg-carbon text-ash'
                    }`}
                  >
                    <span className="truncate font-medium">Q{idx + 1}. {q.question}</span>
                    <Badge tone={answered ? 'success' : active ? 'acid' : 'neutral'}>
                      {answered ? 'Done' : active ? 'Active' : 'Queue'}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel surface="charcoal" className="space-y-2.5 text-xs text-ash">
            <p className="font-mono text-[10px] uppercase tracking-wider text-acidtext">
              Scoring Axes Evaluated
            </p>
            <p><strong className="text-chalk">Technical Accuracy:</strong> Domain mechanisms & terminology</p>
            <p><strong className="text-chalk">Relevance:</strong> Direct alignment with prompt scope</p>
            <p><strong className="text-chalk">Communication:</strong> Concise multi-sentence clarity</p>
            <p><strong className="text-chalk">Confidence:</strong> Structured ownership & trade-offs</p>
          </Panel>
        </div>
      </div>

      <ConfirmDialog
        open={confirmEnd}
        onClose={() => setConfirmEnd(false)}
        onConfirm={handleComplete}
        loading={finalizing}
        title="Finish Mock Interview?"
        description="End the current interview session and compile your simulated feedback report."
        confirmLabel="Finish & View Report"
      />
    </div>
  );
}
