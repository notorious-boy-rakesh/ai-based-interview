import { INITIAL_CODING_PROBLEMS } from '@/data/mock/coding';
import { INITIAL_SQL_PROBLEMS } from '@/data/mock/sql';
import {
  AccountStatus,
  ActivityClassification,
  AdminNote,
  AptitudeQuestion,
  CodingProblem,
  CohortStudentRecord,
  PlatformSettings,
  SqlProblem,
  StudentActivity,
  TechnicalQuestion,
} from '@/types/domain';
import { storage } from '@/utils/storage';
import { sanitizeText } from '@/utils/validators';
import { simulateRequest } from './apiClient';
import { getAllAptitudeAttempts } from './aptitudeService';
import { getAllCodingSubmissions } from './codingService';
import { communicationService } from './communicationService';
import { getAllInterviewReports } from './interviewService';
import {
  getActivitiesList,
  getAdminAuditLog,
  getAdminNotesList,
  getAdminResponsesList,
  getCohortStudents,
  getCommunicationMessages,
  getPlatformSettings,
  getResumeFeedbackList,
  getResumeVersions,
  readSeededList,
  recordAdminAudit,
  requireAdminSession,
  savePlatformSettings,
  STORE_KEYS,
} from './platformStore';
import { getQuestionBankList, questionBankService } from './questionBankService';
import { getAllSqlSubmissions } from './sqlService';
import { getStudentTechnicalProgress } from './technicalService';

export interface AdminOverviewData {
  kpis: {
    totalStudents: number;
    activeStudents: number;
    inactiveOrAttentionStudents: number;
    newRegistrationsCount: number;
    completedAssessments: number;
    pendingReviewCount: number;
    totalResumes: number;
    newlySubmittedOrUpdatedResumes: number;
    interviewParticipation: number;
    averageAssessmentScore: number;
  };
  students: CohortStudentRecord[];
  recentActivities: StudentActivity[];
  pendingActions: StudentActivity[];
  engagementTrends: Array<{ label: string; overall: number; aptitude: number; technical: number; coding: number }>;
  moduleAverages: Array<{ module: string; score: number; target: number }>;
}

export const adminService = {
  async getOverview(dateRange: '7d' | '30d' | 'all' = 'all'): Promise<AdminOverviewData> {
    return simulateRequest(() => {
      requireAdminSession();
      const students = getCohortStudents();
      const activities = getActivitiesList();
      const attempts = getAllAptitudeAttempts();
      const codingSubs = getAllCodingSubmissions();
      const sqlSubs = getAllSqlSubmissions();
      const interviews = getAllInterviewReports();
      const resumes = getResumeVersions();

      const now = Date.now();
      const windowMs =
        dateRange === '7d' ? 7 * 86400000 : dateRange === '30d' ? 30 * 86400000 : Infinity;

      const inWindow = (iso: string) =>
        windowMs === Infinity || now - new Date(iso).getTime() <= windowMs;

      const scopedActivities = activities.filter((a) => inWindow(a.createdAt));
      const scopedAttempts = attempts.filter((a) => inWindow(a.submittedAt));
      const scopedResumes = resumes.filter((r) => inWindow(r.uploadedAt));
      const scopedInterviews = interviews.filter((i) => inWindow(i.createdAt));

      const activeStudents = students.filter((s) => s.status === 'Active').length;
      const inactiveOrAttentionStudents = students.length - activeStudents;
      const newRegistrationsCount = students.filter((s) =>
        s.joinedAt ? now - new Date(s.joinedAt).getTime() <= 14 * 86400000 : false
      ).length;

      const completedAssessments =
        scopedAttempts.length + codingSubs.length + sqlSubs.length + scopedInterviews.length;

      const pendingActions = scopedActivities.filter(
        (a) =>
          a.classification === 'Review Required' ||
          a.classification === 'Action Required' ||
          a.classification === 'Attention Required'
      );

      const newlySubmittedOrUpdatedResumes = scopedResumes.filter(
        (r) => r.reviewStatus === 'Newly Submitted' || r.reviewStatus === 'Under Review'
      ).length;

      const averageAssessmentScore = scopedAttempts.length
        ? Math.round(scopedAttempts.reduce((sum, a) => sum + a.score, 0) / scopedAttempts.length)
        : students.length
        ? Math.round(students.reduce((sum, s) => sum + s.aptitudeScore, 0) / students.length)
        : 0;

      const avgProgress = students.length
        ? Math.round(students.reduce((sum, s) => sum + s.overallProgress, 0) / students.length)
        : 0;

      const avgCoding = students.length
        ? Math.min(100, Math.round((students.reduce((s, x) => s + x.codingSolved, 0) / (students.length * 5)) * 100))
        : 0;

      const avgSql = students.length
        ? Math.min(100, Math.round((students.reduce((s, x) => s + x.sqlSolved, 0) / (students.length * 4)) * 100))
        : 0;

      const avgResume = resumes.length
        ? Math.round(resumes.reduce((s, r) => s + r.report.overallScore, 0) / resumes.length)
        : 0;

      const avgInterview = interviews.length
        ? Math.round(interviews.reduce((s, i) => s + i.overallScore, 0) / interviews.length)
        : 0;

      return {
        kpis: {
          totalStudents: students.length,
          activeStudents,
          inactiveOrAttentionStudents,
          newRegistrationsCount,
          completedAssessments,
          pendingReviewCount: pendingActions.length,
          totalResumes: scopedResumes.length,
          newlySubmittedOrUpdatedResumes,
          interviewParticipation: scopedInterviews.length,
          averageAssessmentScore,
        },
        students,
        recentActivities: scopedActivities.slice(0, 12),
        pendingActions: pendingActions.slice(0, 10),
        engagementTrends: [
          { label: 'W1', overall: Math.max(40, avgProgress - 14), aptitude: Math.max(42, averageAssessmentScore - 12), technical: 60, coding: Math.max(35, avgCoding - 15) },
          { label: 'W2', overall: Math.max(45, avgProgress - 9), aptitude: Math.max(48, averageAssessmentScore - 8), technical: 66, coding: Math.max(40, avgCoding - 10) },
          { label: 'W3', overall: Math.max(50, avgProgress - 4), aptitude: Math.max(52, averageAssessmentScore - 3), technical: 72, coding: Math.max(45, avgCoding - 4) },
          { label: 'Current', overall: avgProgress, aptitude: averageAssessmentScore, technical: 76, coding: avgCoding },
        ],
        moduleAverages: [
          { module: 'Aptitude', score: averageAssessmentScore, target: 80 },
          { module: 'Coding', score: avgCoding, target: 80 },
          { module: 'SQL', score: avgSql, target: 80 },
          { module: 'Resume', score: avgResume, target: 80 },
          { module: 'Interview', score: avgInterview, target: 80 },
        ],
      };
    });
  },

  async getDashboardData() {
    return simulateRequest(() => {
      requireAdminSession();
      const students = getCohortStudents();
      const bank = getQuestionBankList();
      const aptitude: AptitudeQuestion[] = bank
        .filter((q) => q.domain === 'aptitude')
        .map((q) => ({
          id: q.id,
          category: q.category as AptitudeQuestion['category'],
          topic: q.topic,
          difficulty: q.difficulty as AptitudeQuestion['difficulty'],
          question: q.question,
          options: q.options,
          correctIndex: q.correctIndices[0] ?? 0,
          explanation: q.explanation,
          status: q.status,
        }));
      const technical: TechnicalQuestion[] = bank
        .filter((q) => q.domain === 'technical')
        .map((q) => ({
          id: q.id,
          topicId: q.topicId || 'data-structures',
          topic: q.category,
          difficulty: q.difficulty as TechnicalQuestion['difficulty'],
          question: q.question,
          options: q.options,
          correctIndex: q.correctIndices[0] ?? 0,
          explanation: q.explanation,
          status: q.status,
        }));
      const coding = readSeededList<CodingProblem>('coding_problems', INITIAL_CODING_PROBLEMS);
      const sql = readSeededList<SqlProblem>('sql_problems', INITIAL_SQL_PROBLEMS);

      return { students, aptitude, technical, coding, sql };
    });
  },

  async getStudentDetail(studentId: string) {
    return simulateRequest(() => {
      requireAdminSession();
      const student = getCohortStudents().find((s) => s.id === studentId);
      if (!student) throw new Error('Student record not found.');

      const activities = getActivitiesList().filter((a) => a.studentId === studentId);
      const aptitudeAttempts = getAllAptitudeAttempts().filter((a) => a.studentId === studentId);
      const technicalProgress = getStudentTechnicalProgress(studentId);
      const codingSubmissions = getAllCodingSubmissions().filter((c) => c.studentId === studentId);
      const sqlSubmissions = getAllSqlSubmissions().filter((s) => s.studentId === studentId);
      const interviewReports = getAllInterviewReports().filter((i) => i.studentId === studentId);
      const resumeVersions = getResumeVersions()
        .filter((r) => r.studentId === studentId)
        .sort((a, b) => b.version - a.version);
      const resumeFeedback = getResumeFeedbackList().filter((f) => f.studentId === studentId);
      const adminResponses = getAdminResponsesList().filter((r) => r.studentId === studentId);
      const communications = getCommunicationMessages().filter(
        (m) =>
          m.recipientId === studentId ||
          m.senderId === studentId ||
          m.recipientId === 'all_students'
      );
      const notes = getAdminNotesList().filter((n) => n.studentId === studentId);

      return {
        student,
        activities,
        aptitudeAttempts,
        technicalProgress,
        codingSubmissions,
        sqlSubmissions,
        interviewReports,
        resumeVersions,
        resumeFeedback,
        adminResponses,
        communications,
        notes,
      };
    });
  },

  async updateStudentStatus(studentId: string, nextStatus: AccountStatus) {
    return simulateRequest(() => {
      requireAdminSession();
      const list = getCohortStudents();
      const target = list.find((s) => s.id === studentId);
      if (!target) throw new Error('Student not found.');
      const next = list.map((s) => (s.id === studentId ? { ...s, status: nextStatus } : s));
      storage.set(STORE_KEYS.students, next);

      recordAdminAudit({
        action: `Changed Student Status (${nextStatus})`,
        targetType: 'student',
        targetId: studentId,
        details: `${target.fullName} updated from ${target.status} to ${nextStatus}.`,
      });
      return next;
    });
  },

  async toggleStudentStatus(studentId: string) {
    const list = getCohortStudents();
    const found = list.find((s) => s.id === studentId);
    const nextStatus: AccountStatus = found?.status === 'Active' ? 'Needs Attention' : 'Active';
    return this.updateStudentStatus(studentId, nextStatus);
  },

  async addStudentNote(studentId: string, note: string): Promise<AdminNote[]> {
    return simulateRequest(() => {
      const session = requireAdminSession();
      const cleaned = sanitizeText(note);
      if (cleaned.length < 3) throw new Error('Note text cannot be empty.');
      const existing = getAdminNotesList();
      const entry: AdminNote = {
        id: `note-${Date.now()}`,
        studentId,
        adminId: session.user.id,
        adminName: session.user.fullName,
        note: cleaned,
        createdAt: new Date().toISOString(),
      };
      const next = [entry, ...existing];
      storage.set(STORE_KEYS.notes, next);
      recordAdminAudit({
        action: 'Added Administrative Note',
        targetType: 'student',
        targetId: studentId,
        details: cleaned.slice(0, 80),
      });
      return next.filter((n) => n.studentId === studentId);
    });
  },

  async getActivities(filters: {
    module?: string;
    classification?: string;
    studentId?: string;
    search?: string;
  } = {}) {
    return simulateRequest(() => {
      requireAdminSession();
      let list = getActivitiesList();
      if (filters.module && filters.module !== 'All') {
        list = list.filter((a) => a.module === filters.module);
      }
      if (filters.classification && filters.classification !== 'All') {
        list = list.filter((a) => a.classification === filters.classification);
      }
      if (filters.studentId && filters.studentId !== 'All') {
        list = list.filter((a) => a.studentId === filters.studentId);
      }
      if (filters.search?.trim()) {
        const term = filters.search.trim().toLowerCase();
        list = list.filter(
          (a) =>
            a.studentName.toLowerCase().includes(term) ||
            a.description.toLowerCase().includes(term) ||
            a.module.toLowerCase().includes(term)
        );
      }
      return list;
    });
  },

  async respondToStudentActivity(payload: {
    studentId: string;
    activityId?: string;
    resourceType?: StudentActivity['resourceType'];
    resourceId?: string;
    title: string;
    message: string;
    classification: ActivityClassification;
  }) {
    return communicationService.dispatchAdminMessage({
      recipientId: payload.studentId,
      type: payload.resourceType === 'resume' ? 'resume_review' : 'feedback',
      title: payload.title,
      message: payload.message,
      resourceType: payload.resourceType,
      resourceId: payload.resourceId,
      activityId: payload.activityId,
      classification: payload.classification,
      actionRequired: payload.classification === 'Action Required',
    });
  },

  async getCohortSubmissions() {
    return simulateRequest(() => {
      requireAdminSession();
      return {
        codingSubmissions: getAllCodingSubmissions(),
        sqlSubmissions: getAllSqlSubmissions(),
        aptitudeAttempts: getAllAptitudeAttempts(),
        interviewReports: getAllInterviewReports(),
      };
    });
  },

  async getAuditTrail() {
    return simulateRequest(() => {
      requireAdminSession();
      return getAdminAuditLog();
    });
  },

  async getSettings() {
    return simulateRequest(() => {
      requireAdminSession();
      return getPlatformSettings();
    });
  },

  async updateSettings(updates: Partial<PlatformSettings>) {
    return simulateRequest(() => savePlatformSettings(updates));
  },

  // Question & Problem Management (synced with centralized Bank)
  async addAptitudeQuestion(q: Omit<AptitudeQuestion, 'id'>) {
    await questionBankService.createQuestion({
      domain: 'aptitude',
      title: q.title || q.question.slice(0, 64),
      question: q.question,
      category: q.category,
      topic: q.topic,
      difficulty: q.difficulty,
      questionType: q.questionType || 'single',
      options: q.options,
      correctIndices: q.correctIndices?.length ? q.correctIndices : [q.correctIndex],
      explanation: q.explanation,
      marks: q.marks ?? 1,
      negativeMarks: q.negativeMarks ?? 0,
      tags: q.tags ?? [q.category, q.topic],
      status: q.status ?? 'Published',
    });
    return (await this.getDashboardData()).aptitude;
  },

  async deleteAptitudeQuestion(id: string) {
    await questionBankService.deleteQuestion(id);
    return (await this.getDashboardData()).aptitude;
  },

  async addTechnicalQuestion(q: Omit<TechnicalQuestion, 'id'>) {
    await questionBankService.createQuestion({
      domain: 'technical',
      title: q.title || q.question.slice(0, 64),
      question: q.question,
      category: q.topic,
      topicId: q.topicId,
      topic: q.topic,
      difficulty: q.difficulty,
      questionType: q.questionType || 'single',
      options: q.options,
      correctIndices: q.correctIndices?.length ? q.correctIndices : [q.correctIndex],
      explanation: q.explanation,
      marks: q.marks ?? 1,
      negativeMarks: q.negativeMarks ?? 0,
      tags: q.tags ?? [q.topic],
      status: q.status ?? 'Published',
    });
    return (await this.getDashboardData()).technical;
  },

  async deleteTechnicalQuestion(id: string) {
    await questionBankService.deleteQuestion(id);
    return (await this.getDashboardData()).technical;
  },

  async addCodingProblem(payload: {
    title: string;
    difficulty: 'Easy' | 'Medium' | 'Hard';
    topic: string;
    description: string;
  }) {
    return simulateRequest(() => {
      requireAdminSession();
      const list = readSeededList<CodingProblem>('coding_problems', INITIAL_CODING_PROBLEMS);
      const item: CodingProblem = {
        id: `prob-${Date.now()}`,
        title: sanitizeText(payload.title),
        difficulty: payload.difficulty,
        topic: sanitizeText(payload.topic),
        acceptanceRate: '50.0%',
        description: sanitizeText(payload.description),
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
      recordAdminAudit({
        action: 'Created Coding Challenge',
        targetType: 'assessment',
        targetId: item.id,
        details: item.title,
      });
      return next;
    });
  },

  async deleteCodingProblem(id: string) {
    return simulateRequest(() => {
      requireAdminSession();
      const next = readSeededList<CodingProblem>('coding_problems', INITIAL_CODING_PROBLEMS).filter(
        (p) => p.id !== id
      );
      storage.set('coding_problems', next);
      recordAdminAudit({
        action: 'Deleted Coding Challenge',
        targetType: 'assessment',
        targetId: id,
        details: `Removed coding challenge ${id}`,
      });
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
      requireAdminSession();
      const list = readSeededList<SqlProblem>('sql_problems', INITIAL_SQL_PROBLEMS);
      const item: SqlProblem = {
        id: `sql-${Date.now()}`,
        title: sanitizeText(payload.title),
        difficulty: payload.difficulty,
        topic: sanitizeText(payload.topic),
        description: sanitizeText(payload.description),
        schema: [
          {
            tableName: sanitizeText(payload.tableName) || 'records',
            columns: [
              { name: 'id', type: 'INT PK' },
              { name: 'label', type: 'VARCHAR(80)' },
            ],
            sampleRows: [{ id: 1, label: 'Sample Row' }],
          },
        ],
        starterQuery: `SELECT *\nFROM ${sanitizeText(payload.tableName) || 'records'};`,
        expectedColumns: ['id', 'label'],
        expectedRows: [{ id: 1, label: 'Sample Row' }],
        requiredClauses: ['SELECT', 'FROM'],
      };
      const next = [item, ...list];
      storage.set('sql_problems', next);
      recordAdminAudit({
        action: 'Created SQL Challenge',
        targetType: 'assessment',
        targetId: item.id,
        details: item.title,
      });
      return next;
    });
  },

  async deleteSqlProblem(id: string) {
    return simulateRequest(() => {
      requireAdminSession();
      const next = readSeededList<SqlProblem>('sql_problems', INITIAL_SQL_PROBLEMS).filter(
        (p) => p.id !== id
      );
      storage.set('sql_problems', next);
      recordAdminAudit({
        action: 'Deleted SQL Challenge',
        targetType: 'assessment',
        targetId: id,
        details: `Removed SQL challenge ${id}`,
      });
      return next;
    });
  },
};
