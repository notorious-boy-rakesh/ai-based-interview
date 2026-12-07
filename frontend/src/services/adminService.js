import { INITIAL_APTITUDE_QUESTIONS } from '@/data/aptitudeQuestions';
import { INITIAL_CODING_PROBLEMS } from '@/data/codingProblems';
import { INITIAL_COHORT_STUDENTS } from '@/data/mockUsers';
import { INITIAL_SQL_PROBLEMS } from '@/data/sqlProblems';
import { INITIAL_TECHNICAL_QUESTIONS } from '@/data/technicalQuestions';
import { storage } from '@/utils/storage';
import { simulateApiCall } from './apiClient';

function getList(key, fallback) {
  const data = storage.get(key, null);
  if (Array.isArray(data) && data.length > 0) return data;
  storage.set(key, fallback);
  return fallback;
}

export const adminService = {
  async getOverview() {
    return simulateApiCall(() => {
      const students = getList('admin_students', INITIAL_COHORT_STUDENTS);
      const aptitude = getList('aptitude_questions', INITIAL_APTITUDE_QUESTIONS);
      const technical = getList('technical_questions', INITIAL_TECHNICAL_QUESTIONS);
      const coding = getList('coding_problems', INITIAL_CODING_PROBLEMS);
      const sql = getList('sql_problems', INITIAL_SQL_PROBLEMS);

      const avgReadiness = students.length
        ? Math.round(students.reduce((s, st) => s + (st.readinessScore || 0), 0) / students.length)
        : 0;

      return {
        stats: {
          totalStudents: students.length,
          avgReadiness,
          aptitudeCount: aptitude.length,
          technicalCount: technical.length,
          codingCount: coding.length,
          sqlCount: sql.length,
        },
        students,
      };
    }, { delayMs: 130 });
  },

  async getStudents({ search = '', department = 'All', status = 'All' } = {}) {
    return simulateApiCall(() => {
      let list = getList('admin_students', INITIAL_COHORT_STUDENTS);
      if (department !== 'All') list = list.filter((s) => s.department === department);
      if (status !== 'All') list = list.filter((s) => s.status === status);
      if (search.trim()) {
        const term = search.trim().toLowerCase();
        list = list.filter(
          (s) =>
            s.fullName.toLowerCase().includes(term) ||
            s.email.toLowerCase().includes(term) ||
            s.collegeName.toLowerCase().includes(term)
        );
      }
      return list;
    }, { delayMs: 100 });
  },

  // Aptitude CRUD
  async getAptitudeQuestions() {
    return simulateApiCall(() => getList('aptitude_questions', INITIAL_APTITUDE_QUESTIONS), { delayMs: 100 });
  },
  async addAptitudeQuestion(item) {
    return simulateApiCall(() => {
      const list = getList('aptitude_questions', INITIAL_APTITUDE_QUESTIONS);
      const next = [{ ...item, id: `apt-q-${Date.now()}` }, ...list];
      storage.set('aptitude_questions', next);
      return next;
    }, { delayMs: 150 });
  },
  async deleteAptitudeQuestion(id) {
    return simulateApiCall(() => {
      const list = getList('aptitude_questions', INITIAL_APTITUDE_QUESTIONS).filter((q) => q.id !== id);
      storage.set('aptitude_questions', list);
      return list;
    }, { delayMs: 120 });
  },

  // Technical CRUD
  async getTechnicalQuestions() {
    return simulateApiCall(() => getList('technical_questions', INITIAL_TECHNICAL_QUESTIONS), { delayMs: 100 });
  },
  async addTechnicalQuestion(item) {
    return simulateApiCall(() => {
      const list = getList('technical_questions', INITIAL_TECHNICAL_QUESTIONS);
      const topicId = item.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const next = [{ ...item, topicId, id: `tech-${Date.now()}` }, ...list];
      storage.set('technical_questions', next);
      return next;
    }, { delayMs: 150 });
  },
  async deleteTechnicalQuestion(id) {
    return simulateApiCall(() => {
      const list = getList('technical_questions', INITIAL_TECHNICAL_QUESTIONS).filter((q) => q.id !== id);
      storage.set('technical_questions', list);
      return list;
    }, { delayMs: 120 });
  },

  // Coding CRUD
  async getCodingProblems() {
    return simulateApiCall(() => getList('coding_problems', INITIAL_CODING_PROBLEMS), { delayMs: 100 });
  },
  async addCodingProblem(item) {
    return simulateApiCall(() => {
      const list = getList('coding_problems', INITIAL_CODING_PROBLEMS);
      const newProblem = {
        id: `prob-${Date.now()}`,
        title: item.title,
        difficulty: item.difficulty,
        topic: item.topic,
        acceptanceRate: '50.0%',
        description: item.description,
        examples: [{ input: item.sampleInput, output: item.sampleOutput, explanation: 'Demo test case.' }],
        constraints: item.constraints.split('\n').filter(Boolean),
        testCases: [{ id: 1, input: item.sampleInput, expected: item.sampleOutput }],
        starterCode: {
          javascript: `function solve(input) {\n  // Write your solution here\n  return null;\n}`,
          python: `def solve(input):\n    # Write your solution here\n    return None`,
          java: `class Solution {\n    // Write your solution here\n}`,
          cpp: `// Write your C++ solution here`,
          c: `// Write your C solution here`,
        },
        expectedKeywords: ['return'],
      };
      const next = [newProblem, ...list];
      storage.set('coding_problems', next);
      return next;
    }, { delayMs: 150 });
  },
  async deleteCodingProblem(id) {
    return simulateApiCall(() => {
      const list = getList('coding_problems', INITIAL_CODING_PROBLEMS).filter((p) => p.id !== id);
      storage.set('coding_problems', list);
      return list;
    }, { delayMs: 120 });
  },

  // SQL CRUD
  async getSqlProblems() {
    return simulateApiCall(() => getList('sql_problems', INITIAL_SQL_PROBLEMS), { delayMs: 100 });
  },
  async addSqlProblem(item) {
    return simulateApiCall(() => {
      const list = getList('sql_problems', INITIAL_SQL_PROBLEMS);
      const cols = item.columns.split(',').map((c) => ({ name: c.trim(), type: 'VARCHAR(64)' }));
      const newProblem = {
        id: `sql-${Date.now()}`,
        title: item.title,
        difficulty: item.difficulty,
        topic: item.topic,
        description: item.description,
        schema: [
          {
            tableName: item.tableName,
            columns: cols,
            sampleRows: [Object.fromEntries(cols.map((c) => [c.name, 'sample_value']))],
          },
        ],
        starterQuery: `SELECT *\nFROM ${item.tableName};`,
        expectedColumns: cols.map((c) => c.name),
        expectedRows: [Object.fromEntries(cols.map((c) => [c.name, 'sample_value']))],
        requiredClauses: ['SELECT', 'FROM'],
      };
      const next = [newProblem, ...list];
      storage.set('sql_problems', next);
      return next;
    }, { delayMs: 150 });
  },
  async deleteSqlProblem(id) {
    return simulateApiCall(() => {
      const list = getList('sql_problems', INITIAL_SQL_PROBLEMS).filter((p) => p.id !== id);
      storage.set('sql_problems', list);
      return list;
    }, { delayMs: 120 });
  },
};
