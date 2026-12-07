import { INITIAL_SQL_PROBLEMS, SQL_TOPICS } from '@/data/sqlProblems';
import { INITIAL_SQL_SUBMISSIONS } from '@/data/mockAnalytics';
import { storage } from '@/utils/storage';
import { simulateApiCall } from './apiClient';

const SQL_PROBLEMS_KEY = 'sql_problems';
const SQL_SUBMISSIONS_KEY = 'sql_submissions';

function getProblemsStore() {
  const saved = storage.get(SQL_PROBLEMS_KEY, null);
  if (Array.isArray(saved) && saved.length > 0) return saved;
  storage.set(SQL_PROBLEMS_KEY, INITIAL_SQL_PROBLEMS);
  return INITIAL_SQL_PROBLEMS;
}

function getSubmissionsStore() {
  const saved = storage.get(SQL_SUBMISSIONS_KEY, null);
  if (Array.isArray(saved)) return saved;
  storage.set(SQL_SUBMISSIONS_KEY, INITIAL_SQL_SUBMISSIONS);
  return INITIAL_SQL_SUBMISSIONS;
}

/**
 * Simulated SQL Evaluator (Frontend-Only Phase)
 * Validates SQL syntax shape & required clauses against predefined scenarios.
 * Never executes arbitrary SQL against application state.
 */
function evaluateSimulatedSql(problem, query) {
  const normalized = (query || '').trim().toUpperCase();
  if (!normalized || normalized.length < 10) {
    return {
      status: 'Syntax Error',
      message: 'Query is empty or too short. Provide a valid SELECT statement.',
      columns: [],
      rows: [],
      matched: false,
    };
  }

  if (/\b(DROP|DELETE|TRUNCATE|ALTER|UPDATE|INSERT)\b/.test(normalized)) {
    return {
      status: 'Blocked Statement',
      message: 'Only read-only SELECT queries are permitted in the SkillNex SQL sandbox.',
      columns: [],
      rows: [],
      matched: false,
    };
  }

  const missingClauses = (problem.requiredClauses || ['SELECT', 'FROM']).filter(
    (clause) => !normalized.includes(clause.toUpperCase())
  );

  if (missingClauses.length > 0) {
    const partialRows = problem.expectedRows.slice(0, 1);
    return {
      status: 'Wrong Output',
      message: `Simulated check: missing expected SQL clause(s): ${missingClauses.join(', ')}.`,
      columns: problem.expectedColumns,
      rows: partialRows,
      matched: false,
    };
  }

  return {
    status: 'Accepted',
    message: 'Simulated SQL evaluation matched expected columns and row output.',
    columns: problem.expectedColumns,
    rows: problem.expectedRows,
    matched: true,
  };
}

export const sqlService = {
  getTopics() {
    return SQL_TOPICS;
  },

  async getProblems({ topic = 'All', difficulty = 'All', search = '' } = {}) {
    return simulateApiCall(() => {
      let list = getProblemsStore();
      if (topic !== 'All') list = list.filter((p) => p.topic === topic);
      if (difficulty !== 'All') list = list.filter((p) => p.difficulty === difficulty);
      if (search.trim()) {
        const term = search.trim().toLowerCase();
        list = list.filter(
          (p) => p.title.toLowerCase().includes(term) || p.topic.toLowerCase().includes(term)
        );
      }
      return { problems: list, submissions: getSubmissionsStore() };
    }, { delayMs: 120 });
  },

  async getProblemById(problemId) {
    return simulateApiCall(() => {
      const problem = getProblemsStore().find((p) => p.id === problemId);
      if (!problem) throw new Error('SQL problem not found.');
      const submissions = getSubmissionsStore().filter((s) => s.problemId === problemId);
      return { problem, submissions };
    }, { delayMs: 120 });
  },

  async runQuery({ problemId, query }) {
    return simulateApiCall(() => {
      const problem = getProblemsStore().find((p) => p.id === problemId);
      if (!problem) throw new Error('SQL problem not found.');
      return {
        ...evaluateSimulatedSql(problem, query),
        isSimulated: true,
        executedAt: new Date().toISOString(),
      };
    }, { delayMs: 300 });
  },

  async submitQuery({ problemId, query }) {
    return simulateApiCall(() => {
      const problem = getProblemsStore().find((p) => p.id === problemId);
      if (!problem) throw new Error('SQL problem not found.');
      const result = evaluateSimulatedSql(problem, query);

      const submission = {
        id: `sql-sub-${Date.now()}`,
        problemId: problem.id,
        problemTitle: problem.title,
        status: result.status,
        rowsMatched: result.matched ? problem.expectedRows.length : 0,
        isSimulated: true,
        submittedAt: new Date().toISOString(),
      };

      const existing = getSubmissionsStore();
      storage.set(SQL_SUBMISSIONS_KEY, [submission, ...existing]);

      return { ...result, submission, isSimulated: true };
    }, { delayMs: 360 });
  },
};
