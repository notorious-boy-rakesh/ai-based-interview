import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, CheckCircle2, Maximize2, Minimize2, Play, RotateCcw, Send, XCircle } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { EditorialReveal } from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CodeEditorSurface } from '@/components/ui/CodeEditorSurface';
import { Panel } from '@/components/ui/Panel';
import { Select } from '@/components/ui/Select';
import { ErrorState, SimulationNotice, WorkspaceSkeleton } from '@/components/ui/States';
import { Tabs } from '@/components/ui/Tabs';
import { codingService } from '@/services/codingService';
import { CodingExecutionResult, CodingProblem, CodingSubmission } from '@/types/domain';
import { formatDateTime } from '@/utils/formatters';

export function CodingWorkspacePage() {
  const { problemId = 'two-sum' } = useParams();
  const { bumpMetrics } = useAuth();
  const { showToast } = useToast();
  const languages = codingService.getLanguages();

  const [problem, setProblem] = useState<CodingProblem | null>(null);
  const [submissions, setSubmissions] = useState<CodingSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState('');
  const [scenario, setScenario] = useState('auto');
  const [leftTab, setLeftTab] = useState('description');
  const [fullscreen, setFullscreen] = useState(false);

  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [execResult, setExecResult] = useState<CodingExecutionResult | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    codingService
      .getProblemById(problemId)
      .then((res) => {
        if (!active) return;
        setProblem(res.problem);
        setSubmissions(res.submissions);
        setCode(res.problem.starterCode.javascript || '');
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load challenge.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [problemId]);

  if (loading) return <WorkspaceSkeleton />;
  if (error || !problem) return <ErrorState message={error} />;

  const handleLanguageChange = (nextLang: string) => {
    setLanguage(nextLang);
    setCode(problem.starterCode[nextLang] || '');
  };

  const handleRun = async () => {
    setRunning(true);
    try {
      const res = await codingService.runCode({ problemId: problem.id, language, code, scenario });
      setExecResult(res);
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const { evaluation, submission } = await codingService.submitSolution({
        problemId: problem.id,
        language,
        code,
        scenario,
      });
      setExecResult(evaluation);
      setSubmissions((prev) => [submission, ...prev]);
      bumpMetrics();
      showToast({
        title: `Simulated Verdict: ${evaluation.status}`,
        description: `${evaluation.passedCases}/${evaluation.totalCases} test cases passed.`,
        type: evaluation.status === 'Accepted' ? 'success' : 'warning',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={fullscreen ? 'fixed inset-0 z-50 bg-carbon p-4 overflow-y-auto space-y-4' : 'space-y-4'}>
      <EditorialReveal className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {!fullscreen && (
            <Link to="/coding">
              <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Catalogue
              </Button>
            </Link>
          )}
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-display text-xl font-bold text-chalk">{problem.title}</h1>
              <Badge tone={problem.difficulty === 'Hard' ? 'error' : problem.difficulty === 'Medium' ? 'warning' : 'success'}>
                {problem.difficulty}
              </Badge>
            </div>
            <p className="font-mono text-xs text-ash">{problem.topic}</p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          leftIcon={fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          onClick={() => setFullscreen((f) => !f)}
        >
          {fullscreen ? 'Exit Fullscreen' : 'Fullscreen Editor'}
        </Button>
      </EditorialReveal>

      <SimulationNotice
        label="Simulated Runner"
        message="Execution status, timing, and memory figures are deterministic frontend simulations (Judge0-ready abstraction)."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Panel className="lg:col-span-5 space-y-4 h-fit">
          <Tabs
            activeTab={leftTab}
            onChange={setLeftTab}
            layoutId="coding-left-tabs"
            tabs={[
              { id: 'description', label: 'Problem' },
              { id: 'submissions', label: 'History', count: submissions.length },
            ]}
          />

          {leftTab === 'description' ? (
            <div className="space-y-4 text-sm">
              <p className="text-chalk leading-relaxed">{problem.description}</p>
              <div className="space-y-2">
                <p className="font-mono text-[11px] uppercase tracking-wider text-copper">Examples</p>
                {problem.examples.map((ex, i) => (
                  <div key={i} className="rounded border border-bordergrey bg-carbon p-3 font-mono text-xs space-y-1">
                    <p><span className="text-ash">Input:</span> {ex.input}</p>
                    <p><span className="text-acidtext font-semibold">Output:</span> {ex.output}</p>
                    {ex.explanation && <p className="font-sans text-ash pt-1">{ex.explanation}</p>}
                  </div>
                ))}
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-copper mb-1.5">Constraints</p>
                <ul className="list-disc pl-5 font-mono text-xs text-ash space-y-1">
                  {problem.constraints.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {submissions.length === 0 ? (
                <p className="text-xs text-ash">No submissions yet.</p>
              ) : (
                submissions.map((s) => (
                  <div key={s.id} className="rounded border border-bordergrey bg-carbon p-3 flex items-center justify-between text-xs">
                    <div>
                      <Badge tone={s.status === 'Accepted' ? 'success' : 'error'}>{s.status}</Badge>
                      <p className="font-mono text-ash mt-1">
                        {s.language.toUpperCase()} • {s.passedCases}/{s.totalCases} cases
                      </p>
                    </div>
                    <span className="text-ash">{formatDateTime(s.submittedAt)}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </Panel>

        <div className="lg:col-span-7 space-y-4">
          <Panel padding="p-4" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-wrap gap-3">
                <Select
                  label="Language"
                  value={language}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  options={languages.map((l) => ({ value: l.id, label: l.label }))}
                  containerClassName="w-44"
                />
                <Select
                  label="Simulation Mode"
                  value={scenario}
                  onChange={(e) => setScenario(e.target.value)}
                  options={[
                    { value: 'auto', label: 'Auto Structural Check' },
                    { value: 'wrong_answer', label: 'Simulate Wrong Answer' },
                    { value: 'compile_error', label: 'Simulate Compile Error' },
                    { value: 'runtime_error', label: 'Simulate Runtime Error' },
                  ]}
                  containerClassName="w-48"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setCode(problem.starterCode[language] || '');
                    setExecResult(null);
                  }}
                >
                  Reset
                </Button>
                <Button variant="outline" size="sm" leftIcon={<Play className="h-3.5 w-3.5" />} onClick={handleRun} loading={running}>
                  Run Code
                </Button>
                <Button variant="acid" size="sm" leftIcon={<Send className="h-3.5 w-3.5" />} onClick={handleSubmit} loading={submitting}>
                  Submit
                </Button>
              </div>
            </div>

            <CodeEditorSurface
              value={code}
              onChange={setCode}
              language={languages.find((l) => l.id === language)?.monacoId || 'javascript'}
              height="360px"
              ariaLabel="Coding solution editor"
            />
          </Panel>

          <Panel padding="p-4" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-xs uppercase tracking-wider text-copper">
                Execution Output (Simulated)
              </h2>
              {execResult && (
                <Badge tone={execResult.status === 'Accepted' ? 'success' : 'error'}>
                  {execResult.status} (Simulated)
                </Badge>
              )}
            </div>

            {!execResult ? (
              <p className="text-xs text-ash">Run code or submit solution to inspect simulated test-case results.</p>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${execResult.status}-${execResult.passedCases}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-3"
                >
                  <div className="flex flex-wrap gap-5 font-mono text-xs text-ash">
                    <span>Cases: <strong className="text-chalk">{execResult.passedCases}/{execResult.totalCases}</strong></span>
                    <span>Runtime: <strong className="text-chalk">{execResult.runtimeMs} ms</strong></span>
                    <span>Memory: <strong className="text-chalk">{Math.round(execResult.memoryKb / 1024)} MB</strong></span>
                  </div>
                  <div className="rounded bg-carbon border border-bordergrey p-3 font-mono text-xs text-chalk">
                    {execResult.compilerOutput}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {execResult.caseResults.map((tc) => (
                      <div key={tc.id} className="rounded border border-bordergrey bg-carbon p-2.5 font-mono text-[11px] space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-ash">Case #{tc.id}</span>
                          {tc.passed ? <CheckCircle2 className="h-3.5 w-3.5 text-semantic-success" /> : <XCircle className="h-3.5 w-3.5 text-semantic-error" />}
                        </div>
                        <p className="text-ash truncate">In: {tc.input}</p>
                        <p className="text-acidtext truncate">Exp: {tc.expected}</p>
                        <p className="text-chalk truncate">Out: {tc.actual}</p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
