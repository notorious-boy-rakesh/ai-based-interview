import {
  INITIAL_ADMIN_AUDIT_LOG,
  INITIAL_ADMIN_NOTES,
  INITIAL_ADMIN_RESPONSES,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_ASSESSMENTS,
  INITIAL_BATCHES,
  INITIAL_COMMUNICATION_MESSAGES,
  INITIAL_GROUPS,
  INITIAL_INTERVIEW_TEMPLATES,
  INITIAL_PLATFORM_SETTINGS,
  INITIAL_QUESTION_COLLECTIONS,
  INITIAL_QUESTION_ISSUES,
  INITIAL_RESUME_FEEDBACK,
  INITIAL_RESUME_VERSIONS,
  INITIAL_STUDENT_ACTIVITIES,
  INITIAL_SUPPORT_TICKETS,
} from '@/data/mock/ecosystem';
import { INITIAL_COHORT_STUDENTS } from '@/data/mock/users';
import {
  ActivityClassification,
  ActivityType,
  AdminAuditEntry,
  AdminNote,
  AdminResponse,
  AnnouncementItem,
  AssessmentBlueprint,
  AuthSession,
  CohortStudentRecord,
  CommunicationMessage,
  InterviewTemplateConfig,
  PlatformSettings,
  QuestionCollection,
  QuestionIssueReport,
  ResumeFeedback,
  ResumeVersionRecord,
  StudentActivity,
  StudentBatch,
  StudentGroup,
  SupportTicket,
} from '@/types/domain';
import { AdminPermission, hasAdminPermission } from '@/utils/permissions';
import { storage } from '@/utils/storage';
import { sanitizeText } from '@/utils/validators';

export const STORE_KEYS = {
  session: 'auth_session',
  registeredUsers: 'registered_users',
  students: 'admin_students',
  activities: 'student_activities',
  responses: 'admin_responses',
  notes: 'admin_notes',
  messages: 'communication_messages',
  resumeVersions: 'resume_versions',
  resumeFeedback: 'resume_feedback',
  auditLog: 'admin_audit_log',
  settings: 'platform_settings',
  batches: 'student_batches',
  groups: 'student_groups',
  assessments: 'assessment_blueprints',
  collections: 'question_collections',
  questionIssues: 'question_issue_reports',
  interviewTemplates: 'interview_templates',
  tickets: 'support_tickets',
  announcements: 'platform_announcements',
} as const;

export function readSeededList<T>(key: string, fallback: T[]): T[] {
  const existing = storage.get<T[] | null>(key, null);
  if (Array.isArray(existing)) return existing;
  storage.set(key, fallback);
  return fallback;
}

export function getActiveSession(): AuthSession | null {
  const session = storage.get<AuthSession | null>(STORE_KEYS.session, null);
  if (!session || !session.user) return null;
  if (session.expiresAt && new Date(session.expiresAt).getTime() <= Date.now()) {
    storage.remove(STORE_KEYS.session);
    return null;
  }
  return session;
}

export function requireSession(): AuthSession {
  const session = getActiveSession();
  if (!session) {
    throw new Error('Authentication required. Please sign in to continue.');
  }
  return session;
}

export function requireAdminSession(): AuthSession {
  const session = requireSession();
  if (session.user.role !== 'admin') {
    throw new Error('Unauthorized: Administrator access required.');
  }
  return session;
}

export function requireAdminPermission(permission: AdminPermission): AuthSession {
  const session = requireAdminSession();
  if (!hasAdminPermission(session.user, permission)) {
    recordAdminAudit({
      action: `Blocked Unauthorized Action (${permission})`,
      targetType: 'admin_user',
      targetId: session.user.id,
      details: `${session.user.fullName} (${session.user.adminRole || 'Admin'}) attempted action requiring ${permission}.`,
      outcome: 'Blocked',
    });
    throw new Error(`Permission denied: requires '${permission}' capability.`);
  }
  return session;
}

export function getEffectiveStudentIdentity(): { id: string; fullName: string; email: string } {
  const session = getActiveSession();
  if (session?.user) {
    return {
      id: session.user.id,
      fullName: session.user.fullName,
      email: session.user.email,
    };
  }
  return {
    id: 'usr-stu-01',
    fullName: 'Aarav Sharma',
    email: 'student@prep-system.demo',
  };
}

export function getCohortStudents(includeDeleted = false): CohortStudentRecord[] {
  const list = readSeededList<CohortStudentRecord>(STORE_KEYS.students, INITIAL_COHORT_STUDENTS);
  const base = list.length > 0 ? list : INITIAL_COHORT_STUDENTS;
  return includeDeleted ? base : base.filter((s) => !s.isDeleted);
}

export function upsertCohortStudent(
  studentId: string,
  updater: (current: CohortStudentRecord | null) => CohortStudentRecord
): CohortStudentRecord[] {
  const list = getCohortStudents(true);
  const idx = list.findIndex((s) => s.id === studentId);
  let next: CohortStudentRecord[];
  if (idx >= 0) {
    next = list.map((s, i) => (i === idx ? updater(s) : s));
  } else {
    next = [updater(null), ...list];
  }
  storage.set(STORE_KEYS.students, next);
  return next;
}

export function logStudentActivity(input: {
  studentId: string;
  studentName: string;
  activityType: ActivityType;
  module: string;
  description: string;
  resourceId?: string;
  resourceType?: StudentActivity['resourceType'];
  status: string;
  classification: ActivityClassification;
  metadata?: Record<string, string | number | boolean>;
}): StudentActivity {
  const list = readSeededList<StudentActivity>(STORE_KEYS.activities, INITIAL_STUDENT_ACTIVITIES);
  const now = Date.now();
  const duplicate = list.find(
    (a) =>
      a.studentId === input.studentId &&
      a.activityType === input.activityType &&
      a.resourceId &&
      a.resourceId === input.resourceId &&
      Math.abs(now - new Date(a.createdAt).getTime()) < 1500
  );
  if (duplicate) return duplicate;

  const entry: StudentActivity = {
    id: `act-${now}-${Math.random().toString(36).slice(2, 6)}`,
    studentId: input.studentId,
    studentName: sanitizeText(input.studentName),
    activityType: input.activityType,
    module: input.module,
    description: sanitizeText(input.description),
    resourceId: input.resourceId,
    resourceType: input.resourceType,
    status: input.status,
    classification: input.classification,
    metadata: input.metadata,
    createdAt: new Date(now).toISOString(),
  };

  storage.set(STORE_KEYS.activities, [entry, ...list].slice(0, 300));

  upsertCohortStudent(input.studentId, (existing) =>
    existing
      ? { ...existing, lastActive: entry.createdAt }
      : {
          id: input.studentId,
          fullName: input.studentName,
          email: 'student@prep-system.demo',
          department: 'Computer Science',
          graduationYear: '2026',
          overallProgress: 0,
          aptitudeScore: 0,
          codingSolved: 0,
          sqlSolved: 0,
          interviewsCompleted: 0,
          status: 'Active',
          lastActive: entry.createdAt,
        }
  );

  return entry;
}

export function getActivitiesList(): StudentActivity[] {
  return readSeededList<StudentActivity>(STORE_KEYS.activities, INITIAL_STUDENT_ACTIVITIES);
}

export function getResumeVersions(): ResumeVersionRecord[] {
  return readSeededList<ResumeVersionRecord>(STORE_KEYS.resumeVersions, INITIAL_RESUME_VERSIONS);
}

export function getResumeFeedbackList(): ResumeFeedback[] {
  return readSeededList<ResumeFeedback>(STORE_KEYS.resumeFeedback, INITIAL_RESUME_FEEDBACK);
}

export function getAdminResponsesList(): AdminResponse[] {
  return readSeededList<AdminResponse>(STORE_KEYS.responses, INITIAL_ADMIN_RESPONSES);
}

export function getAdminNotesList(): AdminNote[] {
  return readSeededList<AdminNote>(STORE_KEYS.notes, INITIAL_ADMIN_NOTES);
}

export function getCommunicationMessages(): CommunicationMessage[] {
  return readSeededList<CommunicationMessage>(STORE_KEYS.messages, INITIAL_COMMUNICATION_MESSAGES);
}

export function getBatchesList(): StudentBatch[] {
  return readSeededList<StudentBatch>(STORE_KEYS.batches, INITIAL_BATCHES);
}

export function getGroupsList(): StudentGroup[] {
  return readSeededList<StudentGroup>(STORE_KEYS.groups, INITIAL_GROUPS);
}

export function getAssessmentsList(): AssessmentBlueprint[] {
  return readSeededList<AssessmentBlueprint>(STORE_KEYS.assessments, INITIAL_ASSESSMENTS);
}

export function getQuestionCollectionsList(): QuestionCollection[] {
  return readSeededList<QuestionCollection>(STORE_KEYS.collections, INITIAL_QUESTION_COLLECTIONS);
}

export function getQuestionIssuesList(): QuestionIssueReport[] {
  return readSeededList<QuestionIssueReport>(STORE_KEYS.questionIssues, INITIAL_QUESTION_ISSUES);
}

export function getInterviewTemplatesList(): InterviewTemplateConfig[] {
  return readSeededList<InterviewTemplateConfig>(
    STORE_KEYS.interviewTemplates,
    INITIAL_INTERVIEW_TEMPLATES
  );
}

export function getSupportTicketsList(): SupportTicket[] {
  return readSeededList<SupportTicket>(STORE_KEYS.tickets, INITIAL_SUPPORT_TICKETS);
}

export function getAnnouncementsList(): AnnouncementItem[] {
  return readSeededList<AnnouncementItem>(STORE_KEYS.announcements, INITIAL_ANNOUNCEMENTS);
}

export function getAdminAuditLog(): AdminAuditEntry[] {
  return readSeededList<AdminAuditEntry>(STORE_KEYS.auditLog, INITIAL_ADMIN_AUDIT_LOG);
}

export function recordAdminAudit(input: {
  action: string;
  targetType: AdminAuditEntry['targetType'];
  targetId?: string;
  details: string;
  previousValue?: string;
  updatedValue?: string;
  outcome?: 'Success' | 'Blocked';
}): AdminAuditEntry {
  const session = getActiveSession();
  const adminId = session?.user?.id || 'usr-adm-01';
  const adminName = session?.user?.fullName || 'Priya Nair';
  const list = getAdminAuditLog();
  const entry: AdminAuditEntry = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    adminId,
    adminName,
    action: sanitizeText(input.action),
    targetType: input.targetType,
    targetId: input.targetId,
    details: sanitizeText(input.details),
    previousValue: input.previousValue,
    updatedValue: input.updatedValue,
    outcome: input.outcome || 'Success',
    createdAt: new Date().toISOString(),
  };
  storage.set(STORE_KEYS.auditLog, [entry, ...list].slice(0, 300));
  return entry;
}

export function getPlatformSettings(): PlatformSettings {
  const saved = storage.get<PlatformSettings | null>(STORE_KEYS.settings, null);
  if (saved) return { ...INITIAL_PLATFORM_SETTINGS, ...saved };
  storage.set(STORE_KEYS.settings, INITIAL_PLATFORM_SETTINGS);
  return INITIAL_PLATFORM_SETTINGS;
}

export function savePlatformSettings(updates: Partial<PlatformSettings>): PlatformSettings {
  requireAdminPermission('manage_admins_settings');
  const current = getPlatformSettings();
  const next: PlatformSettings = {
    ...current,
    ...updates,
    platformTitle: sanitizeText(updates.platformTitle ?? current.platformTitle) || current.platformTitle,
    maintenanceBanner: sanitizeText(updates.maintenanceBanner ?? current.maintenanceBanner),
    updatedAt: new Date().toISOString(),
  };
  storage.set(STORE_KEYS.settings, next);
  recordAdminAudit({
    action: 'Updated Platform Configuration',
    targetType: 'settings',
    previousValue: `pass=${current.defaultPassThreshold}%, maintenance=${Boolean(current.maintenanceMode)}`,
    updatedValue: `pass=${next.defaultPassThreshold}%, maintenance=${Boolean(next.maintenanceMode)}`,
    details: `Self-reg=${String(next.allowSelfRegistration)}, MaxResume=${next.maxResumeSizeMb ?? 5}MB`,
  });
  return next;
}
