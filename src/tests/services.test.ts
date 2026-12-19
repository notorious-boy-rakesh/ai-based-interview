import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_ACCOUNTS } from '@/data/mock/users';
import { adminOpsService } from '@/services/adminOpsService';
import { adminService } from '@/services/adminService';
import { analyticsService } from '@/services/analyticsService';
import { aptitudeService } from '@/services/aptitudeService';
import { assessmentService } from '@/services/assessmentService';
import { authService } from '@/services/authService';
import { codingService } from '@/services/codingService';
import { communicationService } from '@/services/communicationService';
import { interviewService } from '@/services/interviewService';
import { questionBankService } from '@/services/questionBankService';
import { resumeService } from '@/services/resumeService';
import { sqlService } from '@/services/sqlService';
import { storage } from '@/utils/storage';

describe('Platform Services, RBAC, Question Bank & Sync Logic', () => {
  beforeEach(() => {
    storage.clearAll();
  });

  it('authenticates student demo credentials, rejects wrong passwords, and enforces RBAC on admin APIs', async () => {
    await expect(
      authService.login({ email: DEMO_ACCOUNTS.student.email, password: 'WrongPassword' })
    ).rejects.toThrow(/Invalid email or password/);

    const session = await authService.login({
      email: DEMO_ACCOUNTS.student.email,
      password: DEMO_ACCOUNTS.student.password,
    });
    expect(session.user.role).toBe('student');
    expect(authService.getSession()?.user.email).toBe(DEMO_ACCOUNTS.student.email);

    // Students must never be authorized to invoke admin mutations
    await expect(adminService.getOverview('all')).rejects.toThrow(/Unauthorized/);
    await expect(questionBankService.getAllForAdmin()).rejects.toThrow(/Unauthorized/);
  });

  it('rejects duplicate registration, creates isolated student records, and syncs profile changes to admin', async () => {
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

    await authService.login({ email: user.email, password: 'Password@123' });
    await authService.updateProfile({ targetRole: 'Distributed Systems Engineer' });

    await authService.login({
      email: DEMO_ACCOUNTS.admin.email,
      password: DEMO_ACCOUNTS.admin.password,
    });
    const overview = await adminService.getOverview('all');
    const synced = overview.students.find((s) => s.id === user.id);
    expect(synced?.targetRole).toBe('Distributed Systems Engineer');
  });

  it('hides correct answers before student submission, excludes Draft/Archived questions, and preserves historical snapshots', async () => {
    await authService.login({
      email: DEMO_ACCOUNTS.admin.email,
      password: DEMO_ACCOUNTS.admin.password,
    });

    const draftQ = await questionBankService.createQuestion({
      domain: 'aptitude',
      title: 'Hidden Draft Item',
      question: 'This draft question must never appear to students before publishing.',
      category: 'Logical Reasoning',
      topic: 'Deduction',
      difficulty: 'Easy',
      questionType: 'single',
      options: ['Alpha', 'Beta', 'Gamma', 'Delta'],
      correctIndices: [2],
      explanation: 'Hidden until graded.',
      marks: 1,
      negativeMarks: 0,
      tags: ['draft-test'],
      status: 'Draft',
    });

    await authService.login({
      email: DEMO_ACCOUNTS.student.email,
      password: DEMO_ACCOUNTS.student.password,
    });

    const servedQuestions = await aptitudeService.getTestQuestions({
      category: 'Logical Reasoning',
      limit: 20,
    });
    expect(servedQuestions.some((q) => q.id === draftQ.id)).toBe(false);
    // Security check: answer keys & explanation stripped before submission
    expect('correctIndex' in servedQuestions[0]).toBe(false);
    expect('correctIndices' in servedQuestions[0]).toBe(false);
    expect(servedQuestions[0].explanation).toBe('');

    const attempt = await aptitudeService.submitAttempt({
      category: 'Logical Reasoning',
      difficulty: 'Easy',
      questions: servedQuestions.slice(0, 2),
      answers: {
        [servedQuestions[0].id]: 1,
      },
      timeTakenSeconds: 90,
    });
    expect(attempt.review?.length).toBe(2);
    const savedPromptSnapshot = attempt.review?.[0].question;

    // Admin updates the underlying bank question — past snapshot remains intact
    await authService.login({
      email: DEMO_ACCOUNTS.admin.email,
      password: DEMO_ACCOUNTS.admin.password,
    });
    await questionBankService.updateQuestion(servedQuestions[0].id, {
      question: 'Edited wording v2 should not rewrite historical attempt review text.',
    });

    const detail = await adminService.getStudentDetail(DEMO_ACCOUNTS.student.id);
    const historicalAttempt = detail.aptitudeAttempts.find((a) => a.id === attempt.id);
    expect(historicalAttempt?.review?.[0].question).toBe(savedPromptSnapshot);
  });

  it('preserves resume versions non-destructively and notifies student when admin sends resume feedback', async () => {
    await authService.login({
      email: DEMO_ACCOUNTS.student.email,
      password: DEMO_ACCOUNTS.student.password,
    });

    const fileV2 = new File(['%PDF-1.4 resume content v2'], 'Aarav_Resume_v2.pdf', {
      type: 'application/pdf',
    });
    await resumeService.analyzeResume(fileV2, 'Backend Engineer');

    const studentVersions = resumeService.getStudentVersions(DEMO_ACCOUNTS.student.id);
    expect(studentVersions.length).toBe(2);
    expect(studentVersions[0].version).toBe(2);
    expect(studentVersions[0].isActive).toBe(true);
    expect(studentVersions[1].isActive).toBe(false);

    // Admin reviews v2 and dispatches feedback
    await authService.login({
      email: DEMO_ACCOUNTS.admin.email,
      password: DEMO_ACCOUNTS.admin.password,
    });
    await resumeService.submitAdminResumeFeedback({
      resumeId: studentVersions[0].id,
      overallFeedback: 'Great improvement on v2 project metrics and testing outcomes.',
      strengths: ['Quantified latency impact'],
      improvements: ['Mention Redis cache eviction policy'],
      suggestions: ['Finalize for panel interviews'],
      status: 'Feedback Sent',
    });

    await authService.login({
      email: DEMO_ACCOUNTS.student.email,
      password: DEMO_ACCOUNTS.student.password,
    });
    const inbox = await communicationService.getStudentInbox();
    expect(
      inbox.messages.some((m) =>
        m.message.includes('Great improvement on v2 project metrics')
      )
    ).toBe(true);
  });

  it('simulates coding and SQL execution cleanly and generates interview analytics', async () => {
    await authService.login({
      email: DEMO_ACCOUNTS.student.email,
      password: DEMO_ACCOUNTS.student.password,
    });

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

    const snapshot = await analyticsService.getSnapshot();
    expect(snapshot.summary.overallProgress).toBeGreaterThan(0);
    expect(snapshot.recommendations.length).toBeGreaterThan(0);
  });

  it('supports admin CRUD and bulk question import validation when authenticated as admin', async () => {
    await authService.login({
      email: DEMO_ACCOUNTS.admin.email,
      password: DEMO_ACCOUNTS.admin.password,
    });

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

    const importResult = await questionBankService.bulkImportJson(
      JSON.stringify([
        { question: 'Bad row without options', category: 'Aptitude', difficulty: 'Easy', options: ['Only 1'] },
      ])
    );
    expect(importResult.imported).toBe(0);
    expect(importResult.rejected.length).toBe(1);
  });

  it('enforces student suspension/soft-deletion, scoped admin permissions, hidden coding cases, assessments, and tickets', async () => {
    await authService.login({
      email: DEMO_ACCOUNTS.admin.email,
      password: DEMO_ACCOUNTS.admin.password,
    });

    // 1. Create -> Suspend (blocks login) -> Reactivate -> Soft Delete
    const createdStu = await adminOpsService.createStudentAccount({
      fullName: 'Vikram Aditya',
      email: 'vikram.a@university.edu',
      department: 'Computer Science',
      graduationYear: '2026',
      batchId: 'batch-2026-cse',
    });
    await adminOpsService.setStudentAccountStatus(createdStu.id, 'Suspended', 'Compliance check');

    await expect(
      authService.login({ email: 'vikram.a@university.edu', password: 'Student@123' })
    ).rejects.toThrow(/suspended/i);

    await adminOpsService.setStudentAccountStatus(createdStu.id, 'Active');
    const stuSess = await authService.login({ email: 'vikram.a@university.edu', password: 'Student@123' });
    expect(stuSess.user.studentCode).toBeTruthy();

    // 2. Re-login Super Admin -> provision scoped Resume Reviewer admin -> verify permission isolation
    await authService.login({
      email: DEMO_ACCOUNTS.admin.email,
      password: DEMO_ACCOUNTS.admin.password,
    });
    const reviewer = await adminOpsService.createAdminAccount({
      fullName: 'Ritu Reviewer',
      email: 'ritu.reviewer@prep-system.demo',
      adminRole: 'Resume Reviewer',
    });
    expect(reviewer.permissions).not.toContain('manage_students');

    // Create batch-targeted assessment & protected coding challenge with hidden test cases
    const asm = await assessmentService.createAssessment({
      title: 'Targeted CSE Timed Drill',
      description: 'Assigned specifically to 2026 CSE Core.',
      moduleType: 'aptitude',
      category: 'Quantitative Aptitude',
      durationMinutes: 10,
      questionCount: 4,
      maxMarks: 8,
      negativeMarkingPerWrong: 0,
      difficultyMix: { easy: 2, medium: 2, hard: 0 },
      assignedScope: 'batch',
      assignedIds: ['batch-2026-cse'],
      availableFrom: '2026-01-01T00:00:00Z',
      deadline: '2027-12-31T23:59:00Z',
      status: 'Published',
    });

    const codingProb = await codingService.upsertProblemForAdmin({
      title: 'Hidden Case Challenge',
      difficulty: 'Medium',
      topic: 'Arrays & Hashing',
      description: 'Solve array pair check with hidden evaluation cases.',
      examples: [{ input: '[1,2]', output: '3' }],
      constraints: ['1 <= n <= 10^4'],
      testCases: [{ id: 1, input: '[1,2]', expected: '3' }],
      hiddenTestCases: [{ id: 99, input: '[100,200]', expected: '300' }],
      allowedLanguages: ['javascript', 'python'],
      timeLimitMs: 1200,
      memoryLimitMb: 128,
      marks: 15,
      status: 'Published',
      expectedKeywords: ['return'],
    });

    // Scoped reviewer cannot soft-delete student
    await authService.login({ email: 'ritu.reviewer@prep-system.demo', password: 'Admin@123' });
    await expect(adminOpsService.softDeleteStudent(createdStu.id)).rejects.toThrow(/Permission denied/);

    // Student sees batch assessment, does NOT see hiddenTestCases, and opens a support ticket
    await authService.login({ email: 'vikram.a@university.edu', password: 'Student@123' });
    const studentAssigned = await assessmentService.getAssignedForStudent();
    expect(studentAssigned.some((a) => a.id === asm.id)).toBe(true);

    const studentProblem = await codingService.getProblemById(codingProb.id);
    expect(studentProblem.problem.hiddenTestCases).toBeUndefined();
    expect(studentProblem.problem.expectedKeywords).toEqual([]);

    const ticket = await adminOpsService.createSupportTicket({
      subject: 'Need clarity on CSE Timed Drill',
      category: 'Assessment',
      priority: 'High',
      message: 'Is negative marking enabled for this timed drill?',
    });
    expect(ticket.status).toBe('Open');

    // Super Admin resolves ticket, then soft-deletes temporary test student
    await authService.login({
      email: DEMO_ACCOUNTS.admin.email,
      password: DEMO_ACCOUNTS.admin.password,
    });
    const resolved = await adminOpsService.replyToTicket(ticket.id, 'No negative marking on this drill.', 'Resolved');
    expect(resolved.status).toBe('Resolved');

    await adminOpsService.softDeleteStudent(createdStu.id);
    await expect(
      authService.login({ email: 'vikram.a@university.edu', password: 'Student@123' })
    ).rejects.toThrow(/archived/i);
  });
});
