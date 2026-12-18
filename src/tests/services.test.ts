import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_ACCOUNTS } from '@/data/mock/users';
import { adminService } from '@/services/adminService';
import { analyticsService } from '@/services/analyticsService';
import { aptitudeService } from '@/services/aptitudeService';
import { authService } from '@/services/authService';
import { codingService } from '@/services/codingService';
import { interviewService } from '@/services/interviewService';
import { sqlService } from '@/services/sqlService';
import { storage } from '@/utils/storage';

describe('Mock Services & Evaluation Logic', () => {
  beforeEach(() => {
    storage.clearAll();
  });

  it('authenticates student demo credentials and rejects wrong passwords', async () => {
    await expect(
      authService.login({ email: DEMO_ACCOUNTS.student.email, password: 'WrongPassword' })
    ).rejects.toThrow(/Invalid email or password/);

    const session = await authService.login({
      email: DEMO_ACCOUNTS.student.email,
      password: DEMO_ACCOUNTS.student.password,
    });
    expect(session.user.role).toBe('student');
    expect(authService.getSession()?.user.email).toBe(DEMO_ACCOUNTS.student.email);
  });

  it('rejects duplicate registration and stores new student profiles', async () => {
    await expect(
      authService.register({
        fullName: 'Duplicate',
        email: DEMO_ACCOUNTS.student.email,
        password: 'Password@123',
      })
    ).rejects.toThrow(/already exists/);

    const user = await authService.register({
      fullName: 'Kavya Nair',
      email: 'kavya.nair@university.edu',
      password: 'Password@123',
    });
    expect(user.email).toBe('kavya.nair@university.edu');
  });

  it('scores aptitude assessments accurately and persists attempts', async () => {
    const questions = await aptitudeService.getTestQuestions({ limit: 3 });
    const answers = {
      [questions[0].id]: questions[0].correctIndex,
      [questions[1].id]: questions[1].correctIndex,
      [questions[2].id]: (questions[2].correctIndex + 1) % 4,
    };

    const attempt = await aptitudeService.submitAttempt({
      category: 'Quantitative Aptitude',
      difficulty: 'Medium',
      questions,
      answers,
      timeTakenSeconds: 105,
    });

    expect(attempt.correctCount).toBe(2);
    expect(attempt.score).toBe(67);
  });

  it('simulates coding and SQL execution cleanly', async () => {
    const accepted = await codingService.runCode({
      problemId: 'two-sum',
      language: 'javascript',
      code: 'function twoSum(nums, target) { for (let i = 0; i < nums.length; i++) return [0, 1]; }',
      scenario: 'auto',
    });
    expect(accepted.status).toBe('Accepted');
    expect(accepted.isSimulated).toBe(true);

    const blockedSql = await sqlService.runQuery('sql-1', 'DROP TABLE students;');
    expect(blockedSql.result.status).toBe('Blocked Statement');
    expect(blockedSql.result.matched).toBe(false);
  });

  it('generates mock interview feedback and refreshes analytics', async () => {
    const setup = {
      type: 'Technical' as const,
      topic: 'Data Structures & Algorithms',
      difficulty: 'Intermediate' as const,
      questionCount: 2,
      durationMinutes: 15,
    };
    const qs = await interviewService.startSession(setup);
    const answers = Object.fromEntries(
      qs.map((q) => [
        q.id,
        'Hash tables use chaining or open addressing to resolve collisions and keep O(1) lookup at low load factor.',
      ])
    );

    const report = await interviewService.finalizeSession({ setup, questions: qs, answers });
    expect(report.overallScore).toBeGreaterThan(45);
    expect(report.dimensions.technicalKnowledge).toBeGreaterThan(0);

    const snapshot = await analyticsService.getSnapshot();
    expect(snapshot.summary.overallProgress).toBeGreaterThan(0);
    expect(snapshot.recommendations.length).toBeGreaterThan(0);
  });

  it('supports admin CRUD operations in local storage', async () => {
    const before = await adminService.getDashboardData();
    const afterAdd = await adminService.addAptitudeQuestion({
      category: 'Logical Reasoning',
      topic: 'Series',
      difficulty: 'Easy',
      question: 'Next term in 2, 4, 8, 16?',
      options: ['24', '30', '32', '36'],
      correctIndex: 2,
      explanation: 'Powers of 2.',
    });
    expect(afterAdd.length).toBe(before.aptitude.length + 1);
    const afterDelete = await adminService.deleteAptitudeQuestion(afterAdd[0].id);
    expect(afterDelete.length).toBe(before.aptitude.length);
  });
});
