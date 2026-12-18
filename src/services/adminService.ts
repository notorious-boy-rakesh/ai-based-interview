import { INITIAL_APTITUDE_QUESTIONS } from '@/data/mock/aptitude';
import { INITIAL_CODING_PROBLEMS } from '@/data/mock/coding';
import { INITIAL_SQL_PROBLEMS } from '@/data/mock/sql';
import { INITIAL_TECHNICAL_QUESTIONS } from '@/data/mock/technical';
import { INITIAL_COHORT_STUDENTS } from '@/data/mock/users';
import {
  AptitudeQuestion,
  CodingProblem,
  CohortStudentRecord,
  SqlProblem,
  TechnicalQuestion,
} from '@/types/domain';
import { storage } from '@/utils/storage';
import { simulateRequest } from './apiClient';

function readList<T>(key: string, fallback: T[]): T[] {
  const data = storage.get<T[] | null>(key, null);
  if (Array.isArray(data) && data.length > 0) return data;
  storage.set(key, fallback);
  return fallback;
}

export const adminService = {
  async getDashboardData() {
    return simulateRequest(() => {
      const students = readList<CohortStudentRecord>('admin_students', INITIAL_COHORT_STUDENTS);
      const aptitude = readList<AptitudeQuestion>('aptitude_questions', INITIAL_APTITUDE_QUESTIONS);
      const technical = readList<TechnicalQuestion>('technical_questions', INITIAL_TECHNICAL_QUESTIONS);
      const coding = readList<CodingProblem>('coding_problems', INITIAL_CODING_PROBLEMS);
      const sql = readList<SqlProblem>('sql_problems', INITIAL_SQL_PROBLEMS);

      return {
        students,
        aptitude,
        technical,
        coding,
        sql,
      };
    });
  },

  async toggleStudentStatus(studentId: string) {
    return simulateRequest(() => {
      const list = readList<CohortStudentRecord>('admin_students', INITIAL_COHORT_STUDENTS);
      const next = list.map((s) =>
        s.id === studentId
          ? { ...s, status: s.status === 'Active' ? ('Needs Attention' as const) : ('Active' as const) }
          : s
      );
      storage.set('admin_students', next);
      return next;
    });
  },

  async addAptitudeQuestion(q: Omit<AptitudeQuestion, 'id'>) {
    return simulateRequest(() => {
      const list = readList<AptitudeQuestion>('aptitude_questions', INITIAL_APTITUDE_QUESTIONS);
      const next = [{ ...q, id: `apt-${Date.now()}` }, ...list];
      storage.set('aptitude_questions', next);
      return next;
    });
  },

  async deleteAptitudeQuestion(id: string) {
    return simulateRequest(() => {
      const next = readList<AptitudeQuestion>('aptitude_questions', INITIAL_APTITUDE_QUESTIONS).filter(
        (q) => q.id !== id
      );
      storage.set('aptitude_questions', next);
      return next;
    });
  },

  async addTechnicalQuestion(q: Omit<TechnicalQuestion, 'id'>) {
    return simulateRequest(() => {
      const list = readList<TechnicalQuestion>('technical_questions', INITIAL_TECHNICAL_QUESTIONS);
      const next = [{ ...q, id: `tech-${Date.now()}` }, ...list];
      storage.set('technical_questions', next);
      return next;
    });
  },

  async deleteTechnicalQuestion(id: string) {
    return simulateRequest(() => {
      const next = readList<TechnicalQuestion>('technical_questions', INITIAL_TECHNICAL_QUESTIONS).filter(
        (q) => q.id !== id
      );
      storage.set('technical_questions', next);
      return next;
    });
  },

  async addCodingProblem(payload: {
    title: string;
    difficulty: 'Easy' | 'Medium' | 'Hard';
    topic: string;
    description: string;
  }) {
    return simulateRequest(() => {
      const list = readList<CodingProblem>('coding_problems', INITIAL_CODING_PROBLEMS);
      const item: CodingProblem = {
        id: `prob-${Date.now()}`,
        title: payload.title,
        difficulty: payload.difficulty,
        topic: payload.topic,
        acceptanceRate: '50.0%',
        description: payload.description,
        examples: [{ input: 'sample input', output: 'sample output' }],
        constraints: ['1 <= n <= 10^5'],
        testCases: [{ id: 1, input: 'sample', expected: 'output' }],
        starterCode: {
          javascript: `function solve(input) {\n  return input;\n}`,
          python: `def solve(input):\n    return input`,
          java: `class Solution {}`,
          cpp: `// solution`,
          c: `// solution`,
        },
        expectedKeywords: ['return'],
      };
      const next = [item, ...list];
      storage.set('coding_problems', next);
      return next;
    });
  },

  async deleteCodingProblem(id: string) {
    return simulateRequest(() => {
      const next = readList<CodingProblem>('coding_problems', INITIAL_CODING_PROBLEMS).filter((p) => p.id !== id);
      storage.set('coding_problems', next);
      return next;
    });
  },

  async addSqlProblem(payload: {
    title: string;
    difficulty: 'Easy' | 'Medium' | 'Hard';
    topic: string;
    description: string;
    tableName: string;
  }) {
    return simulateRequest(() => {
      const list = readList<SqlProblem>('sql_problems', INITIAL_SQL_PROBLEMS);
      const item: SqlProblem = {
        id: `sql-${Date.now()}`,
        title: payload.title,
        difficulty: payload.difficulty,
        topic: payload.topic,
        description: payload.description,
        schema: [
          {
            tableName: payload.tableName,
            columns: [
              { name: 'id', type: 'INT PK' },
              { name: 'label', type: 'VARCHAR(80)' },
            ],
            sampleRows: [{ id: 1, label: 'Sample Row' }],
          },
        ],
        starterQuery: `SELECT *\nFROM ${payload.tableName};`,
        expectedColumns: ['id', 'label'],
        expectedRows: [{ id: 1, label: 'Sample Row' }],
        requiredClauses: ['SELECT', 'FROM'],
      };
      const next = [item, ...list];
      storage.set('sql_problems', next);
      return next;
    });
  },

  async deleteSqlProblem(id: string) {
    return simulateRequest(() => {
      const next = readList<SqlProblem>('sql_problems', INITIAL_SQL_PROBLEMS).filter((p) => p.id !== id);
      storage.set('sql_problems', next);
      return next;
    });
  },
};
