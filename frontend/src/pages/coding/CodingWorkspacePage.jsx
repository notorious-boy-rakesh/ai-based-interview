import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Maximize2, Minimize2, Play, RotateCcw, Send, XCircle } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { CodeEditorWrapper } from '@/components/common/CodeEditorWrapper';
import { DemoBanner } from '@/components/common/DemoBanner';
import { ErrorState } from '@/components/common/ErrorState';
import { Select } from '@/components/common/Select';
import { Skeleton } from '@/components/common/Skeleton';
import { Tabs } from '@/components/common/Tabs';
import { useToast } from '@/context/ToastContext';
import { codingService } from '@/services/codingService';
import { useAppStore } from '@/store/useAppStore';
import { formatDateTime } from '@/utils/formatters';

export function CodingWorkspacePage() {
  const { problemId } = useParams();
  const { showToast } = useToast();
  const bumpMetrics = useAppStore((s) => s.bumpMetrics);
  const languages = codingService.getLanguages();

  const [problem, setProblem] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState('');
  const [scenario, setScenario] = useState('auto');
  const [leftTab, setLeftTab] = useState('description');
  const [fullScreen, setFullScreen] = useState(false);

  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [execResult, setExecResult] = useState(null);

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
        setCode(res.problem.starterCode?.javascript || '');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Problem not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [problemId]);

  const handleLanguageChange = (nextLang) => {
    setLanguage(nextLang);
    if (problem?.starterCode?.[nextLang]) {
      setCode(problem.starterCode[nextLang]);
    }
  };

  const handleResetCode = () => {
    if (problem?.starterCode?.[language]) {
      setCode(problem.starterCode[language]);
      setExecResult(null);
      showToast({ title: 'Editor Reset', description: 'Restored starter template.', type: 'info' });
    }
  };

  const handleRunCode = async () => {
    setRunning(true);
    try {
      const res = await codingService.runCode({ problemId, language, code, scenario });
      setExecResult(res);
    } catch (err) {
      showToast({ title: 'Run Error', description: err.message, type: 'error' });
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await codingService.submitSolution({ problemId, language, code, scenario });
      setExecResult(res);
      setSubmissions((prev) => [res.submission, ...prev]);
      bumpMetrics();
      showToast({
        title: `Simulated Submission: ${res.status}`,
        description: `${res.passedCases}/${res.totalCases} test cases passed.`,
        type: res.status === 'Accepted' ? 'success' : 'warning',
      });
    } catch (err) {
      showToast({ title: 'Submission Error', description: err.message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Skeleton className="h-[520px] w-full rounded-xl" />;
  if (error) return <ErrorState message={error} />;

  return (
    <div className={fullScreen ? 'fixed inset-0 z-50 bg-slate-50 dark:bg-slate-950 p-4 overflow-y-auto space-y-4' : 'space-y-4'}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {!fullScreen && (
            <Link to="/student/coding">
              <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Problems
              </Button>
            </Link>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">{problem.title}</h2>
              <Badge tone={problem.difficulty === 'Hard' ? 'error' : problem.difficulty === 'Medium' ? 'warning' : 'success'}>
                {problem.difficulty}
              </Badge>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{problem.topic}</p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          leftIcon={fullScreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          onClick={() => setFullScreen((p) => !p)}
        >
          {fullScreen ? 'Exit Full Screen' : 'Full Screen'}
        </Button>
      </div>

      <DemoBanner
        title="Simulated Runner (Judge0 Ready)"
        description="Code is evaluated deterministically on the frontend without running arbitrary code on a server. Use the Simulation Scenario control to preview different judge verdicts."
      />

      {/* Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Description & History */}
        <Card className="lg:col-span-5 space-y-4 h-fit">
          <Tabs
            activeTab={leftTab}
            onChange={setLeftTab}
            tabs={[
              { id: 'description', label: 'Description' },
              { id: 'submissions', label: 'Submissions', count: submissions.length },
            ]}
          />

          {leftTab === 'description' ? (
            <div className="space-y-4 text-sm">
              <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{problem.description}</p>

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Examples</h3>
                {problem.examples.map((ex, i) => (
                  <div key={i} className="surface-subtle p-3 font-mono text-xs space-y-1">
                    <p><span className="font-semibold">Input:</span> {ex.input}</p>
                    <p><span className="font-semibold">Output:</span> {ex.output}</p>
                    {ex.explanation && (
                      <p className="font-sans text-slate-500 dark:text-slate-400 pt-1">{ex.explanation}</p>
                    )}
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Constraints</h3>
                <ul className="list-disc pl-5 text-xs text-slate-600 dark:text-slate-300 space-y-1 font-mono">
                  {problem.constraints.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {submissions.length === 0 ? (
                <p className="text-sm text-slate-500">No submissions for this problem yet.</p>
              ) : (
                submissions.map((s) => (
                  <div key={s.id} className="surface-subtle p-3 flex items-center justify-between text-xs">
                    <div>
                      <Badge tone={s.status === 'Accepted' ? 'success' : 'error'}>{s.status}</Badge>
                      <p className="text-slate-500 mt-1">
                        {s.language.toUpperCase()} • {s.passedCases}/{s.totalCases} cases
                      </p>
                    </div>
                    <span className="text-slate-400">{formatDateTime(s.submittedAt)}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </Card>

        {/* Right: Code Editor + Controls */}
        <div className="lg:col-span-7 space-y-4">
          <Card padding="p-4" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-wrap gap-3 flex-1 min-w-[220px]">
                <Select
                  label="Language"
                  value={language}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  options={languages.map((l) => ({ value: l.id, label: l.label }))}
                  containerClassName="w-48"
                />
                <Select
                  label="Simulation Scenario"
                  value={scenario}
                  onChange={(e) => setScenario(e.target.value)}
                  options={[
                    { value: 'auto', label: 'Auto Structural Check' },
                    { value: 'wrong_answer', label: 'Simulate Wrong Answer' },
                    { value: 'compile_error', label: 'Simulate Compilation Error' },
                    { value: 'runtime_error', label: 'Simulate Runtime Error' },
                  ]}
                  containerClassName="w-52"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" leftIcon={<RotateCcw className="h-3.5 w-3.5" />} onClick={handleResetCode}>
                  Reset Code
                </Button>
                <Button variant="outline" size="sm" leftIcon={<Play className="h-3.5 w-3.5" />} onClick={handleRunCode} loading={running}>
                  Run Code
                </Button>
                <Button variant="primary" size="sm" leftIcon={<Send className="h-3.5 w-3.5" />} onClick={handleSubmit} loading={submitting}>
                  Submit Solution
                </Button>
              </div>
            </div>

            <CodeEditorWrapper
              value={code}
              onChange={setCode}
              language={languages.find((l) => l.id === language)?.monacoId || 'javascript'}
              height="360px"
              ariaLabel="Coding workspace editor"
            />
          </Card>

          {/* Bottom Output Panel */}
          <Card padding="p-4" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Input / Output & Simulated Execution Summary
              </h3>
              {execResult && (
                <Badge tone={execResult.status === 'Accepted' ? 'success' : 'error'}>
                  {execResult.status} (Simulated)
                </Badge>
              )}
            </div>

            {!execResult ? (
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Click <span className="font-semibold">Run Code</span> to evaluate sample test cases or{' '}
                <span className="font-semibold">Submit Solution</span> to record a simulated verdict.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-300">
                  <span>
                    Test Cases Passed: <strong>{execResult.passedCases} / {execResult.totalCases}</strong>
                  </span>
                  <span>Runtime: <strong>{execResult.runtimeMs} ms</strong></span>
                  <span>Memory: <strong>{Math.round(execResult.memoryKb / 1024)} MB</strong></span>
                </div>
                <div className="rounded-lg bg-slate-900 text-slate-100 p-3 font-mono text-xs">
                  {execResult.compilerOutput}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {execResult.caseResults.map((tc) => (
                    <div key={tc.id} className="surface-subtle p-2.5 text-xs space-y-1">
                      <div className="flex items-center justify-between font-semibold">
                        <span>Case #{tc.id}</span>
                        {tc.passed ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-red-500" />
                        )}
                      </div>
                      <p className="font-mono text-[11px] text-slate-500 truncate">In: {tc.input}</p>
                      <p className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 truncate">Exp: {tc.expected}</p>
                      <p className="font-mono text-[11px] truncate">Out: {tc.actual}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
