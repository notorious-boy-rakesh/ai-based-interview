import { INITIAL_SQL_SUBMISSIONS } from '@/data/mock/analytics';
import { INITIAL_SQL_PROBLEMS, SQL_TOPICS } from '@/data/mock/sql';
import { SqlExecutionResult, SqlProblem, SqlSubmission } from '@/types/domain';
import { storage } from '@/utils/storage';
import { simulateRequest } from './apiClient';

const SQL_PROBLEMS_KEY = 'sql_problems';
const SQL_SUBMISSIONS_KEY = 'sql_submissions';

function getProblems(): SqlProblem[] {
  const saved = storage.get<SqlProblem[] | null>(SQL_PROBLEMS_KEY, null);
  if (Array.isArray(saved) && saved.length > 0) return saved;
  storage.set(SQL_PROBLEMS_KEY, INITIAL_SQL_PROBLEMS);
  return INITIAL_SQL_PROBLEMS;
}

function getSubmissions(): SqlSubmission[] {
  const saved = storage.get<SqlSubmission[] | null>(SQL_SUBMISSIONS_KEY, null);
  if (Array.isArray(saved)) return saved;
  storage.set(SQL_SUBMISSIONS_KEY, INITIAL_SQL_SUBMISSIONS);
  return INITIAL_SQL_SUBMISSIONS;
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
    return simulateRequest(() => ({
      problems: getProblems(),
      submissions: getSubmissions(),
    }));
  },

  async runQuery(problemId: string, query: string) {
    return simulateRequest(() => {
      const problem = getProblems().find((p) => p.id === problemId);
      if (!problem) throw new Error('SQL problem not found.');
      const result = evaluateSimulatedSql(problem, query);

      const submission: SqlSubmission = {
        id: `sql-sub-${Date.now()}`,
        problemId: problem.id,
        problemTitle: problem.title,
        query,
        status: result.status,
        rowsMatched: result.matched ? result.rows.length : 0,
        isSimulated: true,
        submittedAt: new Date().toISOString(),
      };
      const updatedHistory = [submission, ...getSubmissions()].slice(0, 15);
      storage.set(SQL_SUBMISSIONS_KEY, updatedHistory);

      return { result, submissions: updatedHistory };
    }, { delayMs: 240 });
  },
};
