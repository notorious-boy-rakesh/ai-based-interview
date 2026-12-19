import { INITIAL_CODING_SUBMISSIONS } from '@/data/mock/analytics';
import { CODING_LANGUAGES, INITIAL_CODING_PROBLEMS } from '@/data/mock/coding';
import {
  CodingExecutionResult,
  CodingProblem,
  CodingSubmission,
  QuestionPublicationStatus,
} from '@/types/domain';
import { storage } from '@/utils/storage';
import { sanitizeText } from '@/utils/validators';
import { simulateRequest } from './apiClient';
import {
  getEffectiveStudentIdentity,
  logStudentActivity,
  recordAdminAudit,
  requireAdminPermission,
  requireAdminSession,
  upsertCohortStudent,
} from './platformStore';

const PROBLEMS_KEY = 'coding_problems';
const SUBMISSIONS_KEY = 'coding_submissions';

function getProblems(): CodingProblem[] {
  const saved = storage.get<CodingProblem[] | null>(PROBLEMS_KEY, null);
  if (Array.isArray(saved) && saved.length > 0) return saved;
  storage.set(PROBLEMS_KEY, INITIAL_CODING_PROBLEMS);
  return INITIAL_CODING_PROBLEMS;
}

function sanitizeCodingProblemForStudent(problem: CodingProblem): CodingProblem {
  return {
    ...problem,
    hiddenTestCases: undefined,
    expectedKeywords: [],
  };
}

export function getAllCodingSubmissions(): CodingSubmission[] {
  const saved = storage.get<CodingSubmission[] | null>(SUBMISSIONS_KEY, null);
  const seeded = INITIAL_CODING_SUBMISSIONS.map((s) => ({
    ...s,
    studentId: s.studentId || 'usr-stu-01',
    studentName: s.studentName || 'Aarav Sharma',
  }));
  if (Array.isArray(saved)) {
    return saved.map((s) => ({
      ...s,
      studentId: s.studentId || 'usr-stu-01',
      studentName: s.studentName || 'Aarav Sharma',
    }));
  }
  storage.set(SUBMISSIONS_KEY, seeded);
  return seeded;
}

function getStudentSubmissions(studentId: string): CodingSubmission[] {
  return getAllCodingSubmissions().filter((s) => s.studentId === studentId);
}

function evaluateSimulated(
  problem: CodingProblem,
  code: string,
  language: string,
  scenario: string,
  includeHidden = false
): CodingExecutionResult {
  const trimmed = (code || '').trim();
  const visibleCases = problem.testCases || [];
  const hiddenCases = includeHidden ? problem.hiddenTestCases || [] : [];
  const allCases = [...visibleCases, ...hiddenCases];
  const totalCases = allCases.length || 3;

  if (problem.allowedLanguages && !problem.allowedLanguages.includes(language)) {
    return {
      status: 'Compilation Error',
      passedCases: 0,
      totalCases,
      runtimeMs: 0,
      memoryKb: 0,
      compilerOutput: `Language '${language}' is restricted by administrator for this challenge.`,
      isSimulated: true,
      caseResults: visibleCases.map((tc) => ({
        ...tc,
        actual: 'Disallowed language',
        passed: false,
      })),
    };
  }

  if (scenario === 'compile_error' || trimmed.length < 15) {
    return {
      status: 'Compilation Error',
      passedCases: 0,
      totalCases,
      runtimeMs: 0,
      memoryKb: 0,
      compilerOutput: `${language}: syntax check failed — incomplete solution body.`,
      isSimulated: true,
      caseResults: visibleCases.map((tc) => ({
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
      caseResults: visibleCases.map((tc, i) => ({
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
      caseResults: visibleCases.map((tc, i) => ({
        ...tc,
        actual: !isStub && i < visibleCases.length - 1 ? tc.expected : 'mismatch (simulated)',
        passed: !isStub && i < visibleCases.length - 1,
      })),
    };
  }

  return {
    status: 'Accepted',
    passedCases: totalCases,
    totalCases,
    runtimeMs: Math.min(problem.timeLimitMs || 1500, 41),
    memoryKb: 16240,
    compilerOutput: `Simulated ${language} evaluation passed all ${totalCases} test cases (limit ${problem.timeLimitMs || 1500}ms / ${problem.memoryLimitMb || 256}MB).`,
    isSimulated: true,
    caseResults: visibleCases.map((tc) => ({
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
      const student = getEffectiveStudentIdentity();
      let problems = getProblems()
        .filter((p) => !p.status || p.status === 'Published')
        .map(sanitizeCodingProblemForStudent);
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
      return { problems, submissions: getStudentSubmissions(student.id) };
    });
  },

  async getProblemById(problemId: string) {
    return simulateRequest(() => {
      const student = getEffectiveStudentIdentity();
      const problem = getProblems().find((p) => p.id === problemId && (!p.status || p.status === 'Published'));
      if (!problem) throw new Error('Coding challenge not found.');
      const submissions = getStudentSubmissions(student.id).filter(
        (s) => s.problemId === problemId
      );
      return { problem: sanitizeCodingProblemForStudent(problem), submissions };
    });
  },

  async runCode(payload: { problemId: string; language: string; code: string; scenario?: string }) {
    return simulateRequest(() => {
      const problem = getProblems().find((p) => p.id === payload.problemId);
      if (!problem) throw new Error('Problem not found.');
      return evaluateSimulated(problem, payload.code, payload.language, payload.scenario || 'auto', false);
    }, { delayMs: 280 });
  },

  async submitSolution(payload: {
    problemId: string;
    language: string;
    code: string;
    scenario?: string;
  }) {
    return simulateRequest(() => {
      const student = getEffectiveStudentIdentity();
      const problem = getProblems().find((p) => p.id === payload.problemId);
      if (!problem) throw new Error('Problem not found.');
      const evaluation = evaluateSimulated(
        problem,
        payload.code,
        payload.language,
        payload.scenario || 'auto',
        true
      );
      const submission: CodingSubmission = {
        id: `code-sub-${Date.now()}`,
        studentId: student.id,
        studentName: student.fullName,
        problemId: problem.id,
        problemTitle: problem.title,
        language: payload.language,
        codeSnippet: payload.code.slice(0, 2000),
        status: evaluation.status,
        passedCases: evaluation.passedCases,
        totalCases: evaluation.totalCases,
        runtimeMs: evaluation.runtimeMs,
        isSimulated: true,
        submittedAt: new Date().toISOString(),
      };
      const all = getAllCodingSubmissions();
      const updatedAll = [submission, ...all].slice(0, 120);
      storage.set(SUBMISSIONS_KEY, updatedAll);

      const studentSubs = updatedAll.filter((s) => s.studentId === student.id);
      const acceptedCount = new Set(
        studentSubs.filter((s) => s.status === 'Accepted').map((s) => s.problemId)
      ).size;

      upsertCohortStudent(student.id, (existing) => ({
        ...(existing || {
          id: student.id,
          fullName: student.fullName,
          email: student.email,
          department: 'Computer Science',
          graduationYear: '2026',
          overallProgress: 0,
          aptitudeScore: 0,
          codingSolved: acceptedCount,
          sqlSolved: 0,
          interviewsCompleted: 0,
          status: 'Active',
          lastActive: submission.submittedAt,
        }),
        codingSolved: acceptedCount,
        lastActive: submission.submittedAt,
      }));

      logStudentActivity({
        studentId: student.id,
        studentName: student.fullName,
        activityType: 'coding_submitted',
        module: 'Coding',
        description: `Submitted ${problem.title} in ${payload.language} — ${evaluation.status} (${evaluation.passedCases}/${evaluation.totalCases} cases)`,
        resourceId: submission.id,
        resourceType: 'coding',
        status: evaluation.status,
        classification: evaluation.status === 'Accepted' ? 'Completed' : 'Review Required',
        metadata: { problemId: problem.id, language: payload.language },
      });

      return { evaluation, submission };
    }, { delayMs: 320 });
  },

  // Admin Coding Challenge Authority
  async getAllForAdmin() {
    return simulateRequest(() => {
      requireAdminSession();
      return getProblems();
    });
  },

  async upsertProblemForAdmin(
    payload: Omit<CodingProblem, 'id' | 'acceptanceRate' | 'starterCode'> & { id?: string }
  ): Promise<CodingProblem> {
    return simulateRequest(() => {
      requireAdminPermission('manage_coding_sql');
      const title = sanitizeText(payload.title);
      if (title.length < 3 || sanitizeText(payload.description).length < 10) {
        throw new Error('Challenge title and detailed description are required.');
      }

      const list = getProblems();
      const existing = payload.id ? list.find((p) => p.id === payload.id) : undefined;
      const item: CodingProblem = {
        id: existing?.id || `prob-${Date.now()}`,
        title,
        difficulty: payload.difficulty,
        topic: sanitizeText(payload.topic) || 'Algorithms',
        acceptanceRate: existing?.acceptanceRate || '50.0%',
        description: sanitizeText(payload.description),
        examples: payload.examples?.length ? payload.examples : [{ input: 'sample', output: 'expected' }],
        constraints: payload.constraints?.length ? payload.constraints : ['1 <= n <= 10^5'],
        testCases: payload.testCases?.length ? payload.testCases : [{ id: 1, input: 'sample', expected: 'output' }],
        hiddenTestCases: payload.hiddenTestCases || [],
        allowedLanguages: payload.allowedLanguages?.length
          ? payload.allowedLanguages
          : ['javascript', 'python', 'java', 'cpp', 'c'],
        timeLimitMs: Number(payload.timeLimitMs) || 1500,
        memoryLimitMb: Number(payload.memoryLimitMb) || 256,
        marks: Number(payload.marks) || 10,
        status: payload.status || 'Published',
        starterCode: existing?.starterCode || {
          javascript: `function solve(input) {\n  return input;\n}`,
          python: `def solve(input):\n    return input`,
          java: `class Solution {\n  public String solve(String input) { return input; }\n}`,
          cpp: `// C++ solution`,
          c: `// C solution`,
        },
        expectedKeywords: payload.expectedKeywords?.length ? payload.expectedKeywords : ['return'],
      };

      const next = existing ? list.map((p) => (p.id === item.id ? item : p)) : [item, ...list];
      storage.set(PROBLEMS_KEY, next);
      recordAdminAudit({
        action: existing ? 'Updated Coding Challenge' : 'Created Coding Challenge',
        targetType: 'assessment',
        targetId: item.id,
        details: `${item.title} (${item.status}) • Hidden Cases: ${item.hiddenTestCases?.length || 0}`,
      });
      return item;
    });
  },

  async setProblemStatus(id: string, status: QuestionPublicationStatus) {
    return simulateRequest(() => {
      requireAdminPermission('manage_coding_sql');
      const next = getProblems().map((p) => (p.id === id ? { ...p, status } : p));
      storage.set(PROBLEMS_KEY, next);
      recordAdminAudit({
        action: `Coding Challenge ${status}`,
        targetType: 'assessment',
        targetId: id,
        details: `Set challenge status to ${status}`,
      });
      return next;
    });
  },
};
