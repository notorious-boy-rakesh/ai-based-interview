import { INITIAL_CODING_SUBMISSIONS } from '@/data/mock/analytics';
import { CODING_LANGUAGES, INITIAL_CODING_PROBLEMS } from '@/data/mock/coding';
import { CodingExecutionResult, CodingProblem, CodingSubmission } from '@/types/domain';
import { storage } from '@/utils/storage';
import { simulateRequest } from './apiClient';

const PROBLEMS_KEY = 'coding_problems';
const SUBMISSIONS_KEY = 'coding_submissions';

function getProblems(): CodingProblem[] {
  const saved = storage.get<CodingProblem[] | null>(PROBLEMS_KEY, null);
  if (Array.isArray(saved) && saved.length > 0) return saved;
  storage.set(PROBLEMS_KEY, INITIAL_CODING_PROBLEMS);
  return INITIAL_CODING_PROBLEMS;
}

function getSubmissions(): CodingSubmission[] {
  const saved = storage.get<CodingSubmission[] | null>(SUBMISSIONS_KEY, null);
  if (Array.isArray(saved)) return saved;
  storage.set(SUBMISSIONS_KEY, INITIAL_CODING_SUBMISSIONS);
  return INITIAL_CODING_SUBMISSIONS;
}

function evaluateSimulated(
  problem: CodingProblem,
  code: string,
  language: string,
  scenario: string
): CodingExecutionResult {
  const trimmed = (code || '').trim();
  const totalCases = problem.testCases.length || 3;

  if (scenario === 'compile_error' || trimmed.length < 15) {
    return {
      status: 'Compilation Error',
      passedCases: 0,
      totalCases,
      runtimeMs: 0,
      memoryKb: 0,
      compilerOutput: `${language}: syntax check failed — incomplete solution body.`,
      isSimulated: true,
      caseResults: problem.testCases.map((tc) => ({
        ...tc,
        actual: 'Compilation aborted',
        passed: false,
      })),
    };
  }

  if (scenario === 'runtime_error' || /1\s*\/\s*0|throw\s+new\s+Error/i.test(trimmed)) {
    return {
      status: 'Runtime Error',
      passedCases: 1,
      totalCases,
      runtimeMs: 26,
      memoryKb: 14100,
      compilerOutput: 'Simulated runtime exception encountered on edge test case #2.',
      isSimulated: true,
      caseResults: problem.testCases.map((tc, i) => ({
        ...tc,
        actual: i === 0 ? tc.expected : 'RuntimeError: unhandled exception',
        passed: i === 0,
      })),
    };
  }

  const hasKeywords = problem.expectedKeywords.every((kw) =>
    trimmed.toLowerCase().includes(kw.toLowerCase())
  );
  const isStub = trimmed.includes('// Sort intervals') || trimmed.includes('// Implement with');

  if (scenario === 'wrong_answer' || !hasKeywords || isStub) {
    return {
      status: 'Wrong Answer',
      passedCases: isStub ? 0 : Math.max(1, totalCases - 1),
      totalCases,
      runtimeMs: 48,
      memoryKb: 15600,
      compilerOutput: 'Simulated runner detected output mismatch on hidden test case.',
      isSimulated: true,
      caseResults: problem.testCases.map((tc, i) => ({
        ...tc,
        actual: !isStub && i < totalCases - 1 ? tc.expected : 'mismatch (simulated)',
        passed: !isStub && i < totalCases - 1,
      })),
    };
  }

  return {
    status: 'Accepted',
    passedCases: totalCases,
    totalCases,
    runtimeMs: 41,
    memoryKb: 16240,
    compilerOutput: `Simulated ${language} evaluation passed all predefined test cases.`,
    isSimulated: true,
    caseResults: problem.testCases.map((tc) => ({
      ...tc,
      actual: tc.expected,
      passed: true,
    })),
  };
}

export const codingService = {
  getLanguages() {
    return CODING_LANGUAGES;
  },

  async getCatalogue(filters: { search?: string; difficulty?: string; topic?: string } = {}) {
    return simulateRequest(() => {
      let problems = getProblems();
      if (filters.difficulty && filters.difficulty !== 'All') {
        problems = problems.filter((p) => p.difficulty === filters.difficulty);
      }
      if (filters.topic && filters.topic !== 'All') {
        problems = problems.filter((p) => p.topic === filters.topic);
      }
      if (filters.search?.trim()) {
        const term = filters.search.trim().toLowerCase();
        problems = problems.filter(
          (p) => p.title.toLowerCase().includes(term) || p.topic.toLowerCase().includes(term)
        );
      }
      return { problems, submissions: getSubmissions() };
    });
  },

  async getProblemById(problemId: string) {
    return simulateRequest(() => {
      const problem = getProblems().find((p) => p.id === problemId);
      if (!problem) throw new Error('Coding challenge not found.');
      const submissions = getSubmissions().filter((s) => s.problemId === problemId);
      return { problem, submissions };
    });
  },

  async runCode(payload: { problemId: string; language: string; code: string; scenario?: string }) {
    return simulateRequest(() => {
      const problem = getProblems().find((p) => p.id === payload.problemId);
      if (!problem) throw new Error('Problem not found.');
      return evaluateSimulated(problem, payload.code, payload.language, payload.scenario || 'auto');
    }, { delayMs: 280 });
  },

  async submitSolution(payload: { problemId: string; language: string; code: string; scenario?: string }) {
    return simulateRequest(() => {
      const problem = getProblems().find((p) => p.id === payload.problemId);
      if (!problem) throw new Error('Problem not found.');
      const evaluation = evaluateSimulated(problem, payload.code, payload.language, payload.scenario || 'auto');
      const submission: CodingSubmission = {
        id: `code-sub-${Date.now()}`,
        problemId: problem.id,
        problemTitle: problem.title,
        language: payload.language,
        status: evaluation.status,
        passedCases: evaluation.passedCases,
        totalCases: evaluation.totalCases,
        runtimeMs: evaluation.runtimeMs,
        isSimulated: true,
        submittedAt: new Date().toISOString(),
      };
      storage.set(SUBMISSIONS_KEY, [submission, ...getSubmissions()]);
      return { evaluation, submission };
    }, { delayMs: 320 });
  },
};
