import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_ACCOUNTS } from '@/data/mockUsers';
import { adminService } from '@/services/adminService';
import { analyticsService } from '@/services/analyticsService';
import { aptitudeService } from '@/services/aptitudeService';
import { authService } from '@/services/authService';
import { codingService } from '@/services/codingService';
import { interviewService } from '@/services/interviewService';
import { sqlService } from '@/services/sqlService';
import { storage } from '@/utils/storage';

describe('Mock Service Layer & Business Logic', () => {
  beforeEach(() => {
    storage.clearAll();
  });

  it('authenticates demo student and rejects invalid credentials', async () => {
    await expect(
      authService.login({ email: 'student@skillnex.demo', password: 'WrongPassword' })
    ).rejects.toThrow(/Invalid email or password/);

    const session = await authService.login({
      email: DEMO_ACCOUNTS.student.email,
      password: DEMO_ACCOUNTS.student.password,
    });
    expect(session.user.role).toBe('student');
    expect(authService.getSession()?.user.email).toBe(DEMO_ACCOUNTS.student.email);
  });

  it('prevents duplicate email registration and persists new student accounts', async () => {
    await expect(
      authService.register({
        fullName: 'Duplicate User',
        email: DEMO_ACCOUNTS.student.email,
        password: 'Password@123',
        collegeName: 'Test College',
        department: 'CSE',
        graduationYear: '2026',
      })
    ).rejects.toThrow(/already exists/);

    const created = await authService.register({
      fullName: 'Neha Rao',
      email: 'neha.rao@college.edu',
      password: 'Password@123',
      collegeName: 'IIT Madras',
      department: 'CSE',
      graduationYear: '2026',
    });
    expect(created.email).toBe('neha.rao@college.edu');
  });

  it('calculates aptitude assessment score and persists attempt', async () => {
    const questions = await aptitudeService.getSessionQuestions({ limit: 3 });
    const answers = {
      [questions[0].id]: questions[0].correctIndex,
      [questions[1].id]: questions[1].correctIndex,
      [questions[2].id]: (questions[2].correctIndex + 1) % 4,
    };

    const result = await aptitudeService.submitAttempt({
      category: 'Quantitative Aptitude',
      mode: 'Timed Assessment',
      difficulty: 'Medium',
      questions,
      answers,
      timeTakenSeconds: 95,
    });

    expect(result.correctCount).toBe(2);
    expect(result.score).toBe(67);
    const attempts = await aptitudeService.getAttempts();
    expect(attempts[0].id).toBe(result.id);
  });

  it('simulates coding and SQL evaluation deterministically', async () => {
    const codeRes = await codingService.runCode({
      problemId: 'two-sum',
      language: 'javascript',
      code: 'function twoSum(nums, target) { for (let i=0; i<nums.length; i++) return [0,1]; }',
      scenario: 'auto',
    });
    expect(codeRes.status).toBe('Accepted');
    expect(codeRes.isSimulated).toBe(true);

    const compileErr = await codingService.runCode({
      problemId: 'two-sum',
      language: 'javascript',
      code: 'short',
    });
    expect(compileErr.status).toBe('Compilation Error');

    const sqlBlocked = await sqlService.runQuery({
      problemId: 'sql-1',
      query: 'DROP TABLE students;',
    });
    expect(sqlBlocked.status).toBe('Blocked Statement');
    expect(sqlBlocked.matched).toBe(false);
  });

  it('generates mock interview report and updates analytics recommendations', async () => {
    const setup = {
      type: 'Technical',
      subject: 'Data Structures & Algorithms',
      difficulty: 'Intermediate',
      questionCount: 3,
      durationMinutes: 15,
    };
    const questions = await interviewService.createSessionQuestions(setup);
    const answersMap = Object.fromEntries(
      questions.map((q) => [
        q.id,
        'Hash tables resolve collisions via chaining or open addressing, keeping lookup near O(1) at low load factor.',
      ])
    );

    const report = await interviewService.finalizeInterview({ setup, questions, answersMap });
    expect(report.overallScore).toBeGreaterThan(40);
    expect(report.dimensions.technicalAccuracy).toBeGreaterThan(0);

    const analytics = await analyticsService.getStudentDashboardAndAnalytics();
    expect(analytics.summary.readinessScore).toBeGreaterThan(0);
    expect(analytics.recommendations.length).toBeGreaterThan(0);
  });

  it('supports admin CRUD operations in local storage', async () => {
    const initial = await adminService.getAptitudeQuestions();
    const added = await adminService.addAptitudeQuestion({
      category: 'Logical Reasoning',
      topic: 'Series',
      difficulty: 'Easy',
      question: 'What comes next after 2, 4, 8, 16?',
      options: ['24', '30', '32', '36'],
      correctIndex: 2,
      explanation: 'Powers of 2.',
    });
    expect(added.length).toBe(initial.length + 1);
    const afterDelete = await adminService.deleteAptitudeQuestion(added[0].id);
    expect(afterDelete.length).toBe(initial.length);
  });
});
