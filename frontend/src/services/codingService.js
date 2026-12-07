import { CODING_LANGUAGES, INITIAL_CODING_PROBLEMS } from '@/data/codingProblems';
import { INITIAL_CODING_SUBMISSIONS } from '@/data/mockAnalytics';
import { storage } from '@/utils/storage';
import { simulateApiCall } from './apiClient';

const PROBLEMS_KEY = 'coding_problems';
const SUBMISSIONS_KEY = 'coding_submissions';

function getProblemsStore() {
  const saved = storage.get(PROBLEMS_KEY, null);
  if (Array.isArray(saved) && saved.length > 0) return saved;
  storage.set(PROBLEMS_KEY, INITIAL_CODING_PROBLEMS);
  return INITIAL_CODING_PROBLEMS;
}

function getSubmissionsStore() {
  const saved = storage.get(SUBMISSIONS_KEY, null);
  if (Array.isArray(saved)) return saved;
  storage.set(SUBMISSIONS_KEY, INITIAL_CODING_SUBMISSIONS);
  return INITIAL_CODING_SUBMISSIONS;
}

/**
 * Deterministic Simulated Code Evaluator (Frontend-Only Phase)
 * Does NOT execute arbitrary code; evaluates structural completeness and predefined
 * simulation scenarios so the UI stays honest and ready for future Judge0 API wiring.
 */
function evaluateSimulatedCode(problem, code, language, scenarioOverride = 'auto') {
  const trimmed = (code || '').trim();
  const totalCases = problem.testCases?.length || 3;

  if (scenarioOverride === 'compile_error' || trimmed.length < 15) {
    return {
      status: 'Compilation Error',
      passedCases: 0,
      totalCases,
      runtimeMs: 0,
      memoryKb: 0,
      compilerOutput: `${language}: syntax check failed — incomplete solution body or missing return statement.`,
      caseResults: (problem.testCases || []).map((tc) => ({
        id: tc.id,
        input: tc.input,
        expected: tc.expected,
        actual: 'Compilation aborted',
        passed: false,
      })),
    };
  }

  if (scenarioOverride === 'runtime_error' || /throw\s+new\s+Error|1\s*\/\s*0|raise\s+Exception/i.test(trimmed)) {
    return {
      status: 'Runtime Error',
      passedCases: 1,
      totalCases,
      runtimeMs: 28,
      memoryKb: 14200,
      compilerOutput: 'Simulated Runtime Exception: unhandled error or division by zero on hidden test case #2.',
      caseResults: (problem.testCases || []).map((tc, idx) => ({
        id: tc.id,
        input: tc.input,
        expected: tc.expected,
        actual: idx === 0 ? tc.expected : 'RuntimeError: terminated unexpectedly',
        passed: idx === 0,
      })),
    };
  }

  const starter = problem.starterCode?.[language] || '';
  const hasKeywords = (problem.expectedKeywords || ['return']).every((kw) =>
    trimmed.toLowerCase().includes(kw.toLowerCase())
  );
  const looksIncomplete =
    scenarioOverride === 'wrong_answer' ||
    !hasKeywords ||
    trimmed.includes('return 0;') ||
    trimmed.includes('// Sort intervals') ||
    trimmed.includes('// Implement using');

  if (looksIncomplete && trimmed !== starter.trim()) {
    return {
      status: 'Wrong Answer',
      passedCases: Math.max(1, totalCases - 1),
      totalCases,
      runtimeMs: 49,
      memoryKb: 15800,
      compilerOutput: 'Simulated test runner detected mismatch on edge test case.',
      caseResults: (problem.testCases || []).map((tc, idx) => ({
        id: tc.id,
        input: tc.input,
        expected: tc.expected,
        actual: idx < totalCases - 1 ? tc.expected : '[] (simulated mismatch)',
        passed: idx < totalCases - 1,
      })),
    };
  }

  // If still default placeholder comment in non-JS/Python starter
  if (trimmed.includes('// Sort intervals') || trimmed.includes('// Implement using')) {
    return {
      status: 'Wrong Answer',
      passedCases: 0,
      totalCases,
      runtimeMs: 32,
      memoryKb: 13900,
      compilerOutput: 'Stub template detected. Implement the algorithm logic before submitting.',
      caseResults: (problem.testCases || []).map((tc) => ({
        id: tc.id,
        input: tc.input,
        expected: tc.expected,
        actual: 'null (stub)',
        passed: false,
      })),
    };
  }

  return {
    status: 'Accepted',
    passedCases: totalCases,
    totalCases,
    runtimeMs: 44,
    memoryKb: 16420,
    compilerOutput: `Simulated ${language} execution completed cleanly across all predefined test cases.`,
    caseResults: (problem.testCases || []).map((tc) => ({
      id: tc.id,
      input: tc.input,
      expected: tc.expected,
      actual: tc.expected,
      passed: true,
    })),
  };
}

export const codingService = {
  getLanguages() {
    return CODING_LANGUAGES;
  },

  async getProblems({ search = '', difficulty = 'All', topic = 'All' } = {}) {
    return simulateApiCall(() => {
      let list = getProblemsStore();
      if (difficulty !== 'All') list = list.filter((p) => p.difficulty === difficulty);
      if (topic !== 'All') list = list.filter((p) => p.topic === topic);
      if (search.trim()) {
        const term = search.trim().toLowerCase();
        list = list.filter(
          (p) =>
            p.title.toLowerCase().includes(term) ||
            p.topic.toLowerCase().includes(term)
        );
      }
      const submissions = getSubmissionsStore();
      return { problems: list, submissions };
    }, { delayMs: 120 });
  },

  async getProblemById(problemId) {
    return simulateApiCall(() => {
      const list = getProblemsStore();
      const problem = list.find((p) => p.id === problemId);
      if (!problem) throw new Error('Coding problem not found.');
      const submissions = getSubmissionsStore().filter((s) => s.problemId === problemId);
      return { problem, submissions };
    }, { delayMs: 120 });
  },

  async runCode({ problemId, language, code, scenario = 'auto' }) {
    return simulateApiCall(() => {
      const problem = getProblemsStore().find((p) => p.id === problemId);
      if (!problem) throw new Error('Problem not found.');
      return {
        ...evaluateSimulatedCode(problem, code, language, scenario),
        isSimulated: true,
        mode: 'Run Sample Cases',
        executedAt: new Date().toISOString(),
      };
    }, { delayMs: 350 });
  },

  async submitSolution({ problemId, language, code, scenario = 'auto' }) {
    return simulateApiCall(() => {
      const problem = getProblemsStore().find((p) => p.id === problemId);
      if (!problem) throw new Error('Problem not found.');
      const evalResult = evaluateSimulatedCode(problem, code, language, scenario);

      const submission = {
        id: `code-sub-${Date.now()}`,
        problemId: problem.id,
        problemTitle: problem.title,
        language,
        status: evalResult.status,
        passedCases: evalResult.passedCases,
        totalCases: evalResult.totalCases,
        runtimeMs: evalResult.runtimeMs,
        isSimulated: true,
        submittedAt: new Date().toISOString(),
      };

      const existing = getSubmissionsStore();
      storage.set(SUBMISSIONS_KEY, [submission, ...existing]);

      return { ...evalResult, submission, isSimulated: true };
    }, { delayMs: 420 });
  },
};
