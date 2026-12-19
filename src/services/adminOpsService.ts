import { DEMO_ACCOUNTS, DemoAccountCredential } from '@/data/mock/users';
import {
  AccountStatus,
  AnnouncementItem,
  CohortStudentRecord,
  CommunicationMessage,
  StudentBatch,
  StudentGroup,
  SupportTicket,
  TicketPriority,
  TicketStatus,
  UserProfile,
} from '@/types/domain';
import { ADMIN_ROLE_PERMISSIONS, AdminPermission, AdminSubRole } from '@/utils/permissions';
import { storage } from '@/utils/storage';
import { sanitizeText } from '@/utils/validators';
import { simulateRequest } from './apiClient';
import { getAllAptitudeAttempts } from './aptitudeService';
import { getRegisteredAccountPool, saveRegisteredAccountPool } from './authService';
import {
  getActivitiesList,
  getAnnouncementsList,
  getAssessmentsList,
  getBatchesList,
  getCohortStudents,
  getCommunicationMessages,
  getEffectiveStudentIdentity,
  getGroupsList,
  getPlatformSettings,
  getResumeVersions,
  getSupportTicketsList,
  logStudentActivity,
  recordAdminAudit,
  requireAdminPermission,
  requireAdminSession,
  requireSession,
  STORE_KEYS,
} from './platformStore';

export interface EngagementSignal {
  studentId: string;
  studentName: string;
  email: string;
  department: string;
  signals: Array<{
    code:
      | 'stopped_practicing'
      | 'low_participation'
      | 'declining_performance'
      | 'resume_improvement'
      | 'open_ticket';
    label: string;
    evidence: string;
    severity: 'High' | 'Medium';
  }>;
}

export interface ActionCenterItem {
  id: string;
  category:
    | 'New Registration'
    | 'Pending Resume Review'
    | 'Open Support Ticket'
    | 'Low Score Alert'
    | 'Approaching Deadline'
    | 'System Notice';
  title: string;
  detail: string;
  urgency: 'Critical' | 'High' | 'Normal';
  route: string;
  timestamp: string;
}

export const adminOpsService = {
  // === 1. COMPLETE STUDENT CRUD & BULK OPS ===
  async getAllStudents(includeDeleted = false): Promise<CohortStudentRecord[]> {
    return simulateRequest(() => {
      requireAdminSession();
      return getCohortStudents(includeDeleted);
    });
  },

  async createStudentAccount(payload: {
    fullName: string;
    email: string;
    studentCode?: string;
    institution?: string;
    department: string;
    graduationYear: string;
    batchId?: string;
    targetRole?: string;
    initialPassword?: string;
  }): Promise<CohortStudentRecord> {
    return simulateRequest(() => {
      requireAdminPermission('manage_students');
      const email = payload.email.trim().toLowerCase();
      const fullName = sanitizeText(payload.fullName);
      if (fullName.length < 2 || !email.includes('@')) {
        throw new Error('Provide a valid student full name and email address.');
      }

      const pool = getRegisteredAccountPool();
      if (pool.some((u) => u.email.toLowerCase() === email && !u.isDeleted)) {
        throw new Error(`A user with email ${email} already exists.`);
      }

      const now = new Date().toISOString();
      const id = `usr-stu-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const studentCode =
        sanitizeText(payload.studentCode) || `STU-${payload.graduationYear || '2026'}-${String(Math.floor(100 + Math.random() * 899))}`;
      const batches = getBatchesList();
      const batch = batches.find((b) => b.id === payload.batchId);

      const cred: DemoAccountCredential = {
        id,
        studentCode,
        fullName,
        email,
        password: payload.initialPassword?.trim() || 'Student@123',
        role: 'student',
        institution: sanitizeText(payload.institution) || 'Academic Institution',
        department: sanitizeText(payload.department) || 'Computer Science',
        graduationYear: payload.graduationYear || '2026',
        batchId: batch?.id,
        groupIds: [],
        targetRole: sanitizeText(payload.targetRole) || 'Software Development Engineer',
        skills: ['Data Structures', 'SQL'],
        preferences: {
          dailyGoalMinutes: 45,
          focusTrack: 'Core Interview Readiness',
          emailDigest: true,
          reducedEffects: false,
        },
        joinedAt: now,
        status: 'Active',
      };

      const customOnly = storage.get<DemoAccountCredential[]>(STORE_KEYS.registeredUsers, []);
      saveRegisteredAccountPool([...customOnly, cred]);

      const record: CohortStudentRecord = {
        id,
        studentCode,
        fullName,
        email,
        institution: cred.institution,
        department: cred.department,
        graduationYear: cred.graduationYear,
        batchId: batch?.id,
        batchName: batch?.name,
        groupIds: [],
        targetRole: cred.targetRole,
        skills: cred.skills,
        joinedAt: now,
        overallProgress: 0,
        aptitudeScore: 0,
        technicalScore: 0,
        codingSolved: 0,
        sqlSolved: 0,
        interviewsCompleted: 0,
        resumeScore: 0,
        status: 'Active',
        lastActive: now,
      };

      const allStudents = getCohortStudents(true);
      storage.set(STORE_KEYS.students, [record, ...allStudents]);

      if (batch) {
        storage.set(
          STORE_KEYS.batches,
          batches.map((b) =>
            b.id === batch.id ? { ...b, studentIds: [...new Set([...b.studentIds, id])] } : b
          )
        );
      }

      recordAdminAudit({
        action: 'Created Student Account',
        targetType: 'student',
        targetId: id,
        updatedValue: `${studentCode} (${email})`,
        details: `Created student ${fullName} in ${record.department}.`,
      });

      return record;
    });
  },

  async updateStudentAccount(
    studentId: string,
    updates: Partial<Pick<CohortStudentRecord, 'fullName' | 'email' | 'studentCode' | 'institution' | 'department' | 'graduationYear' | 'batchId' | 'targetRole'>>
  ): Promise<CohortStudentRecord> {
    return simulateRequest(() => {
      requireAdminPermission('manage_students');
      const students = getCohortStudents(true);
      const existing = students.find((s) => s.id === studentId);
      if (!existing) throw new Error('Student record not found.');

      const batches = getBatchesList();
      const targetBatch = updates.batchId ? batches.find((b) => b.id === updates.batchId) : undefined;

      const updated: CohortStudentRecord = {
        ...existing,
        fullName: sanitizeText(updates.fullName ?? existing.fullName),
        email: (updates.email ?? existing.email).trim().toLowerCase(),
        studentCode: sanitizeText(updates.studentCode ?? existing.studentCode),
        institution: sanitizeText(updates.institution ?? existing.institution),
        department: sanitizeText(updates.department ?? existing.department),
        graduationYear: updates.graduationYear ?? existing.graduationYear,
        batchId: updates.batchId !== undefined ? updates.batchId || undefined : existing.batchId,
        batchName: targetBatch ? targetBatch.name : updates.batchId === '' ? undefined : existing.batchName,
        targetRole: sanitizeText(updates.targetRole ?? existing.targetRole),
      };

      storage.set(
        STORE_KEYS.students,
        students.map((s) => (s.id === studentId ? updated : s))
      );

      // Sync credential pool safely (without altering passwords)
      const custom = storage.get<DemoAccountCredential[]>(STORE_KEYS.registeredUsers, []);
      if (custom.some((u) => u.id === studentId)) {
        saveRegisteredAccountPool(
          custom.map((u) =>
            u.id === studentId
              ? {
                  ...u,
                  fullName: updated.fullName,
                  email: updated.email,
                  studentCode: updated.studentCode,
                  institution: updated.institution || u.institution,
                  department: updated.department,
                  graduationYear: updated.graduationYear,
                  batchId: updated.batchId,
                  targetRole: updated.targetRole || u.targetRole,
                }
              : u
          )
        );
      }

      recordAdminAudit({
        action: 'Updated Student Profile',
        targetType: 'student',
        targetId: studentId,
        previousValue: `${existing.fullName} | ${existing.department} | ${existing.studentCode || ''}`,
        updatedValue: `${updated.fullName} | ${updated.department} | ${updated.studentCode || ''}`,
        details: `Edited student ${updated.fullName}.`,
      });

      return updated;
    });
  },

  async setStudentAccountStatus(
    studentId: string,
    status: AccountStatus,
    reason?: string
  ): Promise<CohortStudentRecord[]> {
    return simulateRequest(() => {
      requireAdminPermission('manage_students');
      const students = getCohortStudents(true);
      const target = students.find((s) => s.id === studentId);
      if (!target) throw new Error('Student not found.');

      const cleanedReason = sanitizeText(reason || '');
      const next = students.map((s) =>
        s.id === studentId
          ? {
              ...s,
              status,
              suspendedReason: status === 'Suspended' ? cleanedReason || 'Policy review' : undefined,
            }
          : s
      );
      storage.set(STORE_KEYS.students, next);

      recordAdminAudit({
        action: `Changed Student Status (${status})`,
        targetType: 'student',
        targetId: studentId,
        previousValue: target.status,
        updatedValue: status,
        details: `${target.fullName}${cleanedReason ? ` — ${cleanedReason}` : ''}`,
      });

      return next.filter((s) => !s.isDeleted);
    });
  },

  async initiatePasswordResetForStudent(studentId: string): Promise<{ message: string }> {
    return simulateRequest(() => {
      const session = requireAdminPermission('manage_students');
      const students = getCohortStudents(true);
      const target = students.find((s) => s.id === studentId);
      if (!target) throw new Error('Student not found.');

      const now = new Date().toISOString();
      storage.set(
        STORE_KEYS.students,
        students.map((s) => (s.id === studentId ? { ...s, passwordResetRequestedAt: now } : s))
      );

      const notif: CommunicationMessage = {
        id: `msg-pwd-${Date.now()}`,
        senderId: session.user.id,
        senderName: session.user.fullName,
        senderRole: 'admin',
        recipientId: studentId,
        recipientName: target.fullName,
        type: 'system',
        title: 'Security Notice: Password Reset Initiated',
        message:
          'An administrator initiated a simulated credential reset workflow for your account. Review your security settings under Profile.',
        classification: 'Informational Event',
        actionRequired: false,
        readBy: [session.user.id],
        deliveryStatus: 'Delivered',
        createdAt: now,
      };
      storage.set(STORE_KEYS.messages, [notif, ...getCommunicationMessages()]);

      recordAdminAudit({
        action: 'Initiated Student Password Reset',
        targetType: 'student',
        targetId: studentId,
        details: `Simulated secure reset dispatch for ${target.email}.`,
      });

      return { message: `Password reset workflow logged and notice sent to ${target.email}.` };
    });
  },

  async softDeleteStudent(studentId: string): Promise<CohortStudentRecord[]> {
    return simulateRequest(() => {
      requireAdminPermission('manage_students');
      const students = getCohortStudents(true);
      const target = students.find((s) => s.id === studentId);
      if (!target) throw new Error('Student not found.');
      if (target.id === DEMO_ACCOUNTS.student.id) {
        throw new Error('Primary demonstration student cannot be deleted; use Suspend or Deactivate instead.');
      }

      const now = new Date().toISOString();
      const next = students.map((s) =>
        s.id === studentId
          ? { ...s, isDeleted: true, deletedAt: now, status: 'Inactive' as const }
          : s
      );
      storage.set(STORE_KEYS.students, next);

      recordAdminAudit({
        action: 'Soft-Deleted Student Account',
        targetType: 'student',
        targetId: studentId,
        previousValue: target.status,
        updatedValue: 'Soft-Deleted (Historical attempts preserved)',
        details: `Archived student ${target.fullName} (${target.email}).`,
      });

      return next.filter((s) => !s.isDeleted);
    });
  },

  async bulkStudentAction(
    studentIds: string[],
    action: 'activate' | 'deactivate' | 'suspend' | 'assign_batch',
    batchId?: string
  ): Promise<CohortStudentRecord[]> {
    return simulateRequest(() => {
      requireAdminPermission('manage_students');
      if (studentIds.length === 0) throw new Error('Select at least one student.');
      const idSet = new Set(studentIds);
      const batches = getBatchesList();
      const batch = batchId ? batches.find((b) => b.id === batchId) : undefined;

      const students = getCohortStudents(true).map((s) => {
        if (!idSet.has(s.id)) return s;
        if (action === 'activate') return { ...s, status: 'Active' as const, suspendedReason: undefined };
        if (action === 'deactivate') return { ...s, status: 'Inactive' as const };
        if (action === 'suspend') return { ...s, status: 'Suspended' as const, suspendedReason: 'Bulk administrative hold' };
        if (action === 'assign_batch' && batch) return { ...s, batchId: batch.id, batchName: batch.name };
        return s;
      });
      storage.set(STORE_KEYS.students, students);

      if (action === 'assign_batch' && batch) {
        storage.set(
          STORE_KEYS.batches,
          batches.map((b) =>
            b.id === batch.id
              ? { ...b, studentIds: [...new Set([...b.studentIds, ...studentIds])] }
              : b
          )
        );
      }

      recordAdminAudit({
        action: `Bulk Student Operation (${action})`,
        targetType: 'student',
        details: `Applied ${action} to ${studentIds.length} student(s).`,
      });

      return students.filter((s) => !s.isDeleted);
    });
  },

  async importStudentsCsv(csvText: string): Promise<{ imported: number; rejected: Array<{ line: number; reason: string }> }> {
    requireAdminPermission('manage_students');
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) throw new Error('CSV input is empty.');

    let startIdx = 0;
    if (/fullname|name/i.test(lines[0]) && /email/i.test(lines[0])) {
      startIdx = 1;
    }

    let imported = 0;
    const rejected: Array<{ line: number; reason: string }> = [];

    for (let i = startIdx; i < lines.length; i += 1) {
      const parts = lines[i].split(',').map((p) => p.replace(/^"|"$/g, '').trim());
      const [fullName, email, department = 'Computer Science', graduationYear = '2026', studentCode = ''] = parts;
      if (!fullName || !email || !email.includes('@')) {
        rejected.push({ line: i + 1, reason: 'Missing valid fullName or email.' });
        continue;
      }
      try {
        await this.createStudentAccount({ fullName, email, department, graduationYear, studentCode });
        imported += 1;
      } catch (err) {
        rejected.push({ line: i + 1, reason: err instanceof Error ? err.message : 'Rejected row.' });
      }
    }

    return { imported, rejected };
  },

  // === 2. ADMIN USER & PERMISSION MANAGEMENT (Section 10) ===
  async getAdminAccounts(): Promise<UserProfile[]> {
    return simulateRequest(() => {
      requireAdminPermission('manage_admins_settings');
      return getRegisteredAccountPool()
        .filter((u) => u.role === 'admin' && !u.isDeleted)
        .map(({ password: _p, ...profile }) => ({
          ...profile,
          adminRole: profile.adminRole || 'Super Admin',
          permissions: profile.permissions || ADMIN_ROLE_PERMISSIONS[profile.adminRole || 'Super Admin'],
        }));
    });
  },

  async createAdminAccount(payload: {
    fullName: string;
    email: string;
    adminRole: AdminSubRole;
    permissions?: AdminPermission[];
  }): Promise<UserProfile> {
    return simulateRequest(() => {
      requireAdminPermission('manage_admins_settings');
      const email = payload.email.trim().toLowerCase();
      const fullName = sanitizeText(payload.fullName);
      if (fullName.length < 2 || !email.includes('@')) {
        throw new Error('Provide valid name and email.');
      }
      const pool = getRegisteredAccountPool();
      if (pool.some((u) => u.email.toLowerCase() === email && !u.isDeleted)) {
        throw new Error('Account with this email already exists.');
      }

      const now = new Date().toISOString();
      const account: DemoAccountCredential = {
        id: `usr-adm-${Date.now()}`,
        fullName,
        email,
        password: 'Admin@123',
        role: 'admin',
        adminRole: payload.adminRole,
        permissions: payload.permissions?.length ? payload.permissions : ADMIN_ROLE_PERMISSIONS[payload.adminRole],
        institution: 'Academic Placement Cell',
        department: payload.adminRole,
        graduationYear: '2022',
        targetRole: payload.adminRole,
        skills: ['Administration'],
        preferences: {
          dailyGoalMinutes: 30,
          focusTrack: 'Administration',
          emailDigest: true,
          reducedEffects: false,
        },
        joinedAt: now,
        status: 'Active',
      };

      const custom = storage.get<DemoAccountCredential[]>(STORE_KEYS.registeredUsers, []);
      saveRegisteredAccountPool([...custom, account]);

      recordAdminAudit({
        action: 'Created Admin Account',
        targetType: 'admin_user',
        targetId: account.id,
        updatedValue: `${payload.adminRole} (${email})`,
        details: `Provisioned ${fullName} as ${payload.adminRole}.`,
      });

      const { password: _p, ...publicProfile } = account;
      return publicProfile;
    });
  },

  async updateAdminRoleAndStatus(
    adminId: string,
    updates: { adminRole?: AdminSubRole; permissions?: AdminPermission[]; status?: AccountStatus; revoke?: boolean }
  ): Promise<void> {
    return simulateRequest(() => {
      const session = requireAdminPermission('manage_admins_settings');
      if (adminId === DEMO_ACCOUNTS.admin.id && (updates.revoke || updates.status === 'Inactive')) {
        throw new Error('Primary Super Admin demonstration account cannot be deactivated.');
      }
      if (adminId === session.user.id && updates.revoke) {
        throw new Error('Cannot revoke your own active session.');
      }

      const custom = storage.get<DemoAccountCredential[]>(STORE_KEYS.registeredUsers, []);
      const next = custom.map((u) => {
        if (u.id !== adminId) return u;
        const nextRole = updates.adminRole ?? u.adminRole ?? 'Student Manager';
        return {
          ...u,
          adminRole: nextRole,
          permissions: updates.permissions ?? (updates.adminRole ? ADMIN_ROLE_PERMISSIONS[nextRole] : u.permissions),
          status: updates.revoke ? ('Inactive' as const) : updates.status ?? u.status,
          isDeleted: updates.revoke ? true : u.isDeleted,
        };
      });
      saveRegisteredAccountPool(next);

      recordAdminAudit({
        action: updates.revoke ? 'Revoked Admin Access' : 'Modified Admin Permissions',
        targetType: 'admin_user',
        targetId: adminId,
        updatedValue: `${updates.adminRole || ''} ${updates.status || ''}`.trim(),
        details: `Updated admin access control for ${adminId}.`,
      });
    });
  },

  // === 3. BATCH & GROUP MANAGEMENT (Section 4) ===
  async getBatchesAndGroups() {
    return simulateRequest(() => {
      requireAdminSession();
      return {
        batches: getBatchesList(),
        groups: getGroupsList(),
        students: getCohortStudents(),
      };
    });
  },

  async createBatch(payload: { name: string; department: string; graduationYear: string; description: string }) {
    return simulateRequest(() => {
      requireAdminPermission('manage_batches');
      const name = sanitizeText(payload.name);
      if (name.length < 2) throw new Error('Batch name is required.');
      const list = getBatchesList();
      const batch: StudentBatch = {
        id: `batch-${Date.now()}`,
        name,
        department: sanitizeText(payload.department) || 'Computer Science',
        graduationYear: payload.graduationYear || '2026',
        description: sanitizeText(payload.description),
        studentIds: [],
        archived: false,
        createdAt: new Date().toISOString(),
      };
      storage.set(STORE_KEYS.batches, [batch, ...list]);
      recordAdminAudit({
        action: 'Created Batch',
        targetType: 'batch',
        targetId: batch.id,
        details: `${batch.name} (${batch.department})`,
      });
      return batch;
    });
  },

  async toggleArchiveBatch(batchId: string) {
    return simulateRequest(() => {
      requireAdminPermission('manage_batches');
      const next = getBatchesList().map((b) =>
        b.id === batchId ? { ...b, archived: !b.archived } : b
      );
      storage.set(STORE_KEYS.batches, next);
      recordAdminAudit({
        action: 'Toggled Batch Archive State',
        targetType: 'batch',
        targetId: batchId,
        details: `Updated archive state for ${batchId}`,
      });
      return next;
    });
  },

  async assignStudentToBatch(studentId: string, batchId: string) {
    return simulateRequest(() => {
      requireAdminPermission('manage_batches');
      const batches = getBatchesList();
      const targetBatch = batches.find((b) => b.id === batchId);
      const nextBatches = batches.map((b) => ({
        ...b,
        studentIds:
          b.id === batchId
            ? [...new Set([...b.studentIds, studentId])]
            : b.studentIds.filter((id) => id !== studentId),
      }));
      storage.set(STORE_KEYS.batches, nextBatches);

      const students = getCohortStudents(true).map((s) =>
        s.id === studentId ? { ...s, batchId: targetBatch?.id, batchName: targetBatch?.name } : s
      );
      storage.set(STORE_KEYS.students, students);
      recordAdminAudit({
        action: 'Assigned Student to Batch',
        targetType: 'batch',
        targetId: batchId,
        details: `Moved student ${studentId} into ${targetBatch?.name || 'Unassigned'}`,
      });
      return nextBatches;
    });
  },

  async createGroup(payload: { name: string; batchId?: string; category: string; description: string }) {
    return simulateRequest(() => {
      requireAdminPermission('manage_batches');
      const name = sanitizeText(payload.name);
      if (name.length < 2) throw new Error('Group name is required.');
      const list = getGroupsList();
      const grp: StudentGroup = {
        id: `grp-${Date.now()}`,
        name,
        batchId: payload.batchId || undefined,
        category: sanitizeText(payload.category) || 'General Track',
        description: sanitizeText(payload.description),
        studentIds: [],
        createdAt: new Date().toISOString(),
      };
      storage.set(STORE_KEYS.groups, [grp, ...list]);
      recordAdminAudit({
        action: 'Created Study Group',
        targetType: 'batch',
        targetId: grp.id,
        details: grp.name,
      });
      return grp;
    });
  },

  async toggleGroupMembership(groupId: string, studentId: string) {
    return simulateRequest(() => {
      requireAdminPermission('manage_batches');
      const groups = getGroupsList().map((g) => {
        if (g.id !== groupId) return g;
        const exists = g.studentIds.includes(studentId);
        return {
          ...g,
          studentIds: exists ? g.studentIds.filter((id) => id !== studentId) : [...g.studentIds, studentId],
        };
      });
      storage.set(STORE_KEYS.groups, groups);

      const students = getCohortStudents(true).map((s) => {
        if (s.id !== studentId) return s;
        const nextGrpIds = groups.filter((g) => g.studentIds.includes(studentId)).map((g) => g.id);
        return { ...s, groupIds: nextGrpIds };
      });
      storage.set(STORE_KEYS.students, students);
      return groups;
    });
  },

  // === 4. SUPPORT TICKETS & SCHEDULED ANNOUNCEMENTS (Section 11) ===
  async getSupportTicketsForAdmin(): Promise<SupportTicket[]> {
    return simulateRequest(() => {
      requireAdminSession();
      return getSupportTicketsList();
    });
  },

  async getSupportTicketsForStudent(): Promise<SupportTicket[]> {
    return simulateRequest(() => {
      const student = getEffectiveStudentIdentity();
      return getSupportTicketsList().filter((t) => t.studentId === student.id);
    });
  },

  async createSupportTicket(payload: {
    subject: string;
    category: SupportTicket['category'];
    priority: TicketPriority;
    message: string;
  }): Promise<SupportTicket> {
    return simulateRequest(() => {
      const session = requireSession();
      const subject = sanitizeText(payload.subject);
      const msg = sanitizeText(payload.message);
      if (subject.length < 3 || msg.length < 6) {
        throw new Error('Ticket subject and description must be meaningful.');
      }
      const now = new Date().toISOString();
      const ticket: SupportTicket = {
        id: `tkt-${Date.now()}`,
        ticketNumber: `TKT-${Math.floor(1100 + Math.random() * 8899)}`,
        studentId: session.user.id,
        studentName: session.user.fullName,
        subject,
        category: payload.category,
        priority: payload.priority,
        status: 'Open',
        assignedTo: 'Priya Nair',
        replies: [
          {
            id: `tr-${Date.now()}`,
            senderId: session.user.id,
            senderName: session.user.fullName,
            senderRole: 'student',
            message: msg,
            createdAt: now,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };
      storage.set(STORE_KEYS.tickets, [ticket, ...getSupportTicketsList()]);

      logStudentActivity({
        studentId: session.user.id,
        studentName: session.user.fullName,
        activityType: 'support_request_sent',
        module: 'Support',
        description: `Opened ticket ${ticket.ticketNumber}: ${ticket.subject}`,
        resourceId: ticket.id,
        resourceType: 'support',
        status: 'Open',
        classification: 'Action Required',
      });
      return ticket;
    });
  },

  async replyToTicket(ticketId: string, message: string, nextStatus?: TicketStatus): Promise<SupportTicket> {
    return simulateRequest(() => {
      const session = requireSession();
      const cleaned = sanitizeText(message);
      if (cleaned.length < 2) throw new Error('Reply message cannot be empty.');
      const tickets = getSupportTicketsList();
      const existing = tickets.find((t) => t.id === ticketId);
      if (!existing) throw new Error('Support ticket not found.');

      if (session.user.role !== 'admin' && existing.studentId !== session.user.id) {
        throw new Error('Unauthorized ticket access.');
      }

      const now = new Date().toISOString();
      const resolvedStatus: TicketStatus =
        nextStatus || (session.user.role === 'admin' ? 'In Progress' : existing.status === 'Resolved' ? 'Reopened' : 'Open');

      const updated: SupportTicket = {
        ...existing,
        status: resolvedStatus,
        replies: [
          ...existing.replies,
          {
            id: `tr-${Date.now()}`,
            senderId: session.user.id,
            senderName: session.user.fullName,
            senderRole: session.user.role,
            message: cleaned,
            createdAt: now,
          },
        ],
        updatedAt: now,
      };

      storage.set(
        STORE_KEYS.tickets,
        tickets.map((t) => (t.id === ticketId ? updated : t))
      );

      if (session.user.role === 'admin') {
        const notif: CommunicationMessage = {
          id: `msg-tkt-${Date.now()}`,
          senderId: session.user.id,
          senderName: session.user.fullName,
          senderRole: 'admin',
          recipientId: existing.studentId,
          recipientName: existing.studentName,
          type: 'direct_message',
          title: `Ticket ${existing.ticketNumber} (${resolvedStatus}): ${existing.subject}`,
          message: cleaned,
          resourceType: 'support',
          resourceId: existing.id,
          classification: 'Feedback Available',
          actionRequired: resolvedStatus !== 'Resolved',
          readBy: [session.user.id],
          deliveryStatus: 'Delivered',
          createdAt: now,
        };
        storage.set(STORE_KEYS.messages, [notif, ...getCommunicationMessages()]);

        recordAdminAudit({
          action: `Ticket Reply (${resolvedStatus})`,
          targetType: 'communication',
          targetId: ticketId,
          details: `Replied to ${existing.ticketNumber} for ${existing.studentName}.`,
        });
      }

      return updated;
    });
  },

  async updateTicketStatus(
    ticketId: string,
    updates: { status?: TicketStatus; priority?: TicketPriority; assignedTo?: string }
  ): Promise<SupportTicket[]> {
    return simulateRequest(() => {
      requireAdminPermission('manage_communication');
      const next = getSupportTicketsList().map((t) =>
        t.id === ticketId
          ? {
              ...t,
              status: updates.status ?? t.status,
              priority: updates.priority ?? t.priority,
              assignedTo: updates.assignedTo ?? t.assignedTo,
              updatedAt: new Date().toISOString(),
            }
          : t
      );
      storage.set(STORE_KEYS.tickets, next);
      recordAdminAudit({
        action: 'Updated Support Ticket',
        targetType: 'communication',
        targetId: ticketId,
        details: `${updates.status || ''} ${updates.priority || ''} ${updates.assignedTo || ''}`.trim(),
      });
      return next;
    });
  },

  async getAnnouncementsForAdmin(): Promise<AnnouncementItem[]> {
    return simulateRequest(() => {
      requireAdminSession();
      return getAnnouncementsList();
    });
  },

  async getPublishedAnnouncementsForStudent(): Promise<AnnouncementItem[]> {
    return simulateRequest(() => {
      const student = getEffectiveStudentIdentity();
      const cohort = getCohortStudents().find((s) => s.id === student.id);
      const now = Date.now();
      return getAnnouncementsList().filter((a) => {
        if (a.status === 'Archived') return false;
        const pubMs = new Date(a.publishAt).getTime();
        if (pubMs > now && a.status === 'Scheduled') return false;
        if (a.expiresAt && new Date(a.expiresAt).getTime() < now) return false;
        if (a.targetScope === 'all') return true;
        if (a.targetScope === 'student') return a.targetIds.includes(student.id);
        if (a.targetScope === 'batch') return Boolean(cohort?.batchId && a.targetIds.includes(cohort.batchId));
        return false;
      });
    });
  },

  async createAnnouncement(payload: {
    title: string;
    message: string;
    targetScope: 'all' | 'batch' | 'student';
    targetIds: string[];
    publishAt?: string;
    expiresAt?: string;
  }): Promise<AnnouncementItem> {
    return simulateRequest(() => {
      const session = requireAdminPermission('manage_communication');
      const title = sanitizeText(payload.title);
      const message = sanitizeText(payload.message);
      if (title.length < 3 || message.length < 4) {
        throw new Error('Announcement title and content are required.');
      }
      const nowIso = new Date().toISOString();
      const publishAt = payload.publishAt || nowIso;
      const isFuture = new Date(publishAt).getTime() > Date.now() + 60000;

      const ann: AnnouncementItem = {
        id: `ann-${Date.now()}`,
        title,
        message,
        targetScope: payload.targetScope,
        targetIds: payload.targetIds,
        publishAt,
        expiresAt: payload.expiresAt || undefined,
        status: isFuture ? 'Scheduled' : 'Published',
        createdBy: session.user.fullName,
        createdAt: nowIso,
      };
      storage.set(STORE_KEYS.announcements, [ann, ...getAnnouncementsList()]);

      if (ann.status === 'Published') {
        const recipients =
          payload.targetScope === 'all'
            ? ['all_students']
            : payload.targetScope === 'student'
            ? payload.targetIds
            : getCohortStudents()
                .filter((s) => s.batchId && payload.targetIds.includes(s.batchId))
                .map((s) => s.id);

        const msgs: CommunicationMessage[] = recipients.map((recId, idx) => ({
          id: `msg-ann-${Date.now()}-${idx}`,
          senderId: session.user.id,
          senderName: session.user.fullName,
          senderRole: 'admin',
          recipientId: recId,
          recipientName: recId === 'all_students' ? 'All Students' : recId,
          type: 'announcement',
          title,
          message,
          classification: 'Informational Event',
          actionRequired: false,
          readBy: [session.user.id],
          deliveryStatus: 'Delivered',
          createdAt: nowIso,
        }));
        storage.set(STORE_KEYS.messages, [...msgs, ...getCommunicationMessages()]);
      }

      recordAdminAudit({
        action: `Created Announcement (${ann.status})`,
        targetType: 'communication',
        targetId: ann.id,
        details: `[${ann.targetScope}] ${ann.title}`,
      });

      return ann;
    });
  },

  async setAnnouncementStatus(id: string, status: AnnouncementItem['status']) {
    return simulateRequest(() => {
      requireAdminPermission('manage_communication');
      const next = getAnnouncementsList().map((a) => (a.id === id ? { ...a, status } : a));
      storage.set(STORE_KEYS.announcements, next);
      return next;
    });
  },

  // === 5. ACTION CENTER & ENGAGEMENT INTELLIGENCE (Sections 7 & 8) ===
  async getActionCenterFeed(): Promise<ActionCenterItem[]> {
    return simulateRequest(() => {
      requireAdminSession();
      const students = getCohortStudents();
      const resumes = getResumeVersions();
      const tickets = getSupportTicketsList();
      const assessments = getAssessmentsList();
      const activities = getActivitiesList();
      const settings = getPlatformSettings();
      const now = Date.now();
      const items: ActionCenterItem[] = [];

      // 1. Open/Reopened Support Tickets
      tickets
        .filter((t) => t.status === 'Open' || t.status === 'Reopened')
        .forEach((t) => {
          items.push({
            id: `ac-tkt-${t.id}`,
            category: 'Open Support Ticket',
            title: `${t.ticketNumber}: ${t.subject}`,
            detail: `From ${t.studentName} • Priority: ${t.priority}`,
            urgency: t.priority === 'Urgent' || t.priority === 'High' ? 'Critical' : 'High',
            route: '/admin/communication',
            timestamp: t.updatedAt,
          });
        });

      // 2. Resumes Awaiting Review
      resumes
        .filter((r) => r.isActive && (r.reviewStatus === 'Newly Submitted' || r.reviewStatus === 'Under Review'))
        .forEach((r) => {
          items.push({
            id: `ac-res-${r.id}`,
            category: 'Pending Resume Review',
            title: `Resume v${r.version} by ${r.studentName}`,
            detail: `${r.fileName} • Status: ${r.reviewStatus} (ATS ${r.report.overallScore}/100)`,
            urgency: r.reviewStatus === 'Newly Submitted' ? 'High' : 'Normal',
            route: '/admin/resumes',
            timestamp: r.uploadedAt,
          });
        });

      // 3. Low Assessment Scores Requiring Attention
      activities
        .filter((a) => a.classification === 'Attention Required')
        .slice(0, 6)
        .forEach((a) => {
          items.push({
            id: `ac-act-${a.id}`,
            category: 'Low Score Alert',
            title: `${a.studentName} — ${a.module}`,
            detail: a.description,
            urgency: 'High',
            route: `/admin/students/${a.studentId}`,
            timestamp: a.createdAt,
          });
        });

      // 4. Newly Registered Students (within 14d)
      students
        .filter((s) => s.joinedAt && now - new Date(s.joinedAt).getTime() <= 14 * 86400000)
        .forEach((s) => {
          items.push({
            id: `ac-reg-${s.id}`,
            category: 'New Registration',
            title: `Joined: ${s.fullName}`,
            detail: `${s.department} • Progress ${s.overallProgress}%`,
            urgency: 'Normal',
            route: `/admin/students/${s.id}`,
            timestamp: s.joinedAt || s.lastActive,
          });
        });

      // 5. Assessment Deadlines within 7 days
      assessments
        .filter((asm) => {
          if (asm.status !== 'Published') return false;
          const diff = new Date(asm.deadline).getTime() - now;
          return diff > 0 && diff <= 7 * 86400000;
        })
        .forEach((asm) => {
          items.push({
            id: `ac-asm-${asm.id}`,
            category: 'Approaching Deadline',
            title: asm.title,
            detail: `Deadline: ${new Date(asm.deadline).toLocaleDateString()}`,
            urgency: 'High',
            route: '/admin/assessments',
            timestamp: asm.deadline,
          });
        });

      if (settings.maintenanceMode) {
        items.unshift({
          id: 'ac-sys-maint',
          category: 'System Notice',
          title: 'Maintenance Mode Enabled',
          detail: 'Student portal logins are currently paused.',
          urgency: 'Critical',
          route: '/admin/settings',
          timestamp: settings.updatedAt,
        });
      }

      const rank = { Critical: 0, High: 1, Normal: 2 };
      return items.sort((a, b) => rank[a.urgency] - rank[b.urgency]);
    });
  },

  async getEngagementIntelligence(): Promise<EngagementSignal[]> {
    return simulateRequest(() => {
      requireAdminSession();
      const students = getCohortStudents();
      const attempts = getAllAptitudeAttempts();
      const resumes = getResumeVersions();
      const tickets = getSupportTicketsList();
      const now = Date.now();

      return students.map((s) => {
        const signals: EngagementSignal['signals'] = [];
        const daysInactive = Math.floor((now - new Date(s.lastActive).getTime()) / 86400000);
        if (daysInactive >= 5) {
          signals.push({
            code: 'stopped_practicing',
            label: 'Stopped Practicing',
            evidence: `No recorded activity in ${daysInactive} day(s).`,
            severity: daysInactive >= 10 ? 'High' : 'Medium',
          });
        }

        const totalSessions = s.codingSolved + s.sqlSolved + s.interviewsCompleted;
        if (totalSessions < 3) {
          signals.push({
            code: 'low_participation',
            label: 'Low Participation',
            evidence: `Only ${totalSessions} completed Coding/SQL/Interview session(s).`,
            severity: 'Medium',
          });
        }

        const stuAttempts = attempts.filter((a) => a.studentId === s.id);
        if (stuAttempts.length >= 2 && stuAttempts[0].score < stuAttempts[1].score - 10) {
          signals.push({
            code: 'declining_performance',
            label: 'Declining Performance',
            evidence: `Latest aptitude score (${stuAttempts[0].score}%) dropped vs prior (${stuAttempts[1].score}%).`,
            severity: 'High',
          });
        } else if (s.aptitudeScore > 0 && s.aptitudeScore < 65) {
          signals.push({
            code: 'declining_performance',
            label: 'Below Benchmark Score',
            evidence: `Average aptitude score is ${s.aptitudeScore}% (< 65%).`,
            severity: 'High',
          });
        }

        const activeRes = resumes.find((r) => r.studentId === s.id && r.isActive);
        if (!activeRes || activeRes.reviewStatus === 'Revision Requested' || activeRes.report.overallScore < 72) {
          signals.push({
            code: 'resume_improvement',
            label: 'Resume Improvement Needed',
            evidence: !activeRes
              ? 'No resume submitted yet.'
              : `Resume v${activeRes.version} (${activeRes.reviewStatus}, score ${activeRes.report.overallScore}/100).`,
            severity: !activeRes ? 'High' : 'Medium',
          });
        }

        const openTkt = tickets.find(
          (t) => t.studentId === s.id && (t.status === 'Open' || t.status === 'Reopened')
        );
        if (openTkt) {
          signals.push({
            code: 'open_ticket',
            label: 'Unanswered Ticket',
            evidence: `${openTkt.ticketNumber}: ${openTkt.subject}`,
            severity: 'High',
          });
        }

        return {
          studentId: s.id,
          studentName: s.fullName,
          email: s.email,
          department: s.department,
          signals,
        };
      });
    });
  },

  // === 6. BACKUP & RECOVERY ===
  exportWorkspaceSnapshot(): Record<string, unknown> {
    requireAdminPermission('manage_admins_settings');
    return {
      exportedAt: new Date().toISOString(),
      students: getCohortStudents(true),
      batches: getBatchesList(),
      groups: getGroupsList(),
      assessments: getAssessmentsList(),
      tickets: getSupportTicketsList(),
      announcements: getAnnouncementsList(),
      settings: getPlatformSettings(),
    };
  },
};
