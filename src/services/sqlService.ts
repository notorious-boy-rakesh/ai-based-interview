import { INITIAL_SQL_SUBMISSIONS } from '@/data/mock/analytics';
import { INITIAL_SQL_PROBLEMS, SQL_TOPICS } from '@/data/mock/sql';
import {
  QuestionPublicationStatus,
  SqlExecutionResult,
  SqlProblem,
  SqlSubmission,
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

const SQL_PROBLEMS_KEY = 'sql_problems';
const SQL_SUBMISSIONS_KEY = 'sql_submissions';

function getProblems(): SqlProblem[] {
  const saved = storage.get<SqlProblem[] | null>(SQL_PROBLEMS_KEY, null);
  if (Array.isArray(saved) && saved.length > 0) return saved;
  storage.set(SQL_PROBLEMS_KEY, INITIAL_SQL_PROBLEMS);
  return INITIAL_SQL_PROBLEMS;
}

export function getAllSqlSubmissions(): SqlSubmission[] {
  const saved = storage.get<SqlSubmission[] | null>(SQL_SUBMISSIONS_KEY, null);
  const seeded = INITIAL_SQL_SUBMISSIONS.map((s) => ({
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
  storage.set(SQL_SUBMISSIONS_KEY, seeded);
  return seeded;
}

function evaluateSimulatedSql(problem: SqlProblem, query: string): SqlExecutionResult {
  const upper = (query || '').trim().toUpperCase();
  if (!upper || upper.length < 10) {
    return {
      status: 'Syntax Error',
      message: 'Query is empty or incomplete. Enter a valid SELECT query.',
      columns: [],
      rows: [],
      matched: false,
      isSimulated: true,
    };
  }

  if (/\b(DROP|DELETE|TRUNCATE|ALTER|UPDATE|INSERT)\b/.test(upper)) {
    return {
      status: 'Blocked Statement',
      message: 'Write/DDL statements are blocked. Only read-only SELECT queries are simulated.',
      columns: [],
      rows: [],
      matched: false,
      isSimulated: true,
    };
  }

  const missing = problem.requiredClauses.filter((c) => !upper.includes(c.toUpperCase()));
  if (missing.length > 0) {
    return {
      status: 'Wrong Output',
      message: `Simulated check: missing required SQL clause(s): ${missing.join(', ')}.`,
      columns: problem.expectedColumns,
      rows: problem.expectedRows.slice(0, 1),
      matched: false,
      isSimulated: true,
    };
  }

  return {
    status: 'Accepted',
    message: 'Simulated SQL evaluation matched expected projection and rows.',
    columns: problem.expectedColumns,
    rows: problem.expectedRows,
    matched: true,
    isSimulated: true,
  };
}

export const sqlService = {
  getTopics() {
    return SQL_TOPICS;
  },

  async getWorkspaceData() {
    return simulateRequest(() => {
      const student = getEffectiveStudentIdentity();
      return {
        problems: getProblems().filter((p) => !p.status || p.status === 'Published'),
        submissions: getAllSqlSubmissions().filter((s) => s.studentId === student.id),
      };
    });
  },

  async runQuery(problemId: string, query: string) {
    return simulateRequest(() => {
      const student = getEffectiveStudentIdentity();
      const problem = getProblems().find((p) => p.id === problemId);
      if (!problem) throw new Error('SQL problem not found.');
      const result = evaluateSimulatedSql(problem, query);

      const submission: SqlSubmission = {
        id: `sql-sub-${Date.now()}`,
        studentId: student.id,
        studentName: student.fullName,
        problemId: problem.id,
        problemTitle: problem.title,
        query,
        status: result.status,
        rowsMatched: result.matched ? result.rows.length : 0,
        isSimulated: true,
        submittedAt: new Date().toISOString(),
      };
      const all = getAllSqlSubmissions();
      const updatedAll = [submission, ...all].slice(0, 120);
      storage.set(SQL_SUBMISSIONS_KEY, updatedAll);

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
          codingSolved: 0,
          sqlSolved: acceptedCount,
          interviewsCompleted: 0,
          status: 'Active',
          lastActive: submission.submittedAt,
        }),
        sqlSolved: acceptedCount,
        lastActive: submission.submittedAt,
      }));

      logStudentActivity({
        studentId: student.id,
        studentName: student.fullName,
        activityType: 'sql_submitted',
        module: 'SQL',
        description: `Executed SQL for ${problem.title} — ${result.status}`,
        resourceId: submission.id,
        resourceType: 'sql',
        status: result.status,
        classification: result.matched ? 'Completed' : 'Review Required',
        metadata: { problemId: problem.id, matched: result.matched },
      });

      return { result, submissions: studentSubs };
    }, { delayMs: 240 });
  },

  async getAllForAdmin() {
    return simulateRequest(() => {
      requireAdminSession();
      return getProblems();
    });
  },

  async upsertProblemForAdmin(
    payload: Omit<SqlProblem, 'id'> & { id?: string }
  ): Promise<SqlProblem> {
    return simulateRequest(() => {
      requireAdminPermission('manage_coding_sql');
      const title = sanitizeText(payload.title);
      if (title.length < 3 || sanitizeText(payload.description).length < 10) {
        throw new Error('SQL problem title and description are required.');
      }
      const list = getProblems();
      const existing = payload.id ? list.find((p) => p.id === payload.id) : undefined;
      const item: SqlProblem = {
        ...payload,
        id: existing?.id || `sql-${Date.now()}`,
        title,
        description: sanitizeText(payload.description),
        topic: sanitizeText(payload.topic) || 'SELECT',
        marks: Number(payload.marks) || 5,
        status: payload.status || 'Published',
      };
      const next = existing ? list.map((p) => (p.id === item.id ? item : p)) : [item, ...list];
      storage.set(SQL_PROBLEMS_KEY, next);
      recordAdminAudit({
        action: existing ? 'Updated SQL Challenge' : 'Created SQL Challenge',
        targetType: 'assessment',
        targetId: item.id,
        details: `${item.title} (${item.status})`,
      });
      return item;
    });
  },

  async setProblemStatus(id: string, status: QuestionPublicationStatus) {
    return simulateRequest(() => {
      requireAdminPermission('manage_coding_sql');
      const next = getProblems().map((p) => (p.id === id ? { ...p, status } : p));
      storage.set(SQL_PROBLEMS_KEY, next);
      return next;
    });
  },
};
