import { DEMO_ACCOUNTS, DemoAccountCredential, INITIAL_COHORT_STUDENTS } from '@/data/mock/users';
import { AuthSession, CohortStudentRecord, UserProfile } from '@/types/domain';
import { storage } from '@/utils/storage';
import { sanitizeText } from '@/utils/validators';
import { simulateRequest } from './apiClient';
import {
  getActiveSession,
  getCohortStudents,
  getPlatformSettings,
  logStudentActivity,
  STORE_KEYS,
  upsertCohortStudent,
} from './platformStore';

export function getRegisteredAccountPool(): DemoAccountCredential[] {
  const stored = storage.get<DemoAccountCredential[]>(STORE_KEYS.registeredUsers, []);
  const seeded: DemoAccountCredential[] = [DEMO_ACCOUNTS.student, DEMO_ACCOUNTS.admin];
  const merged = [...seeded];
  if (Array.isArray(stored)) {
    stored.forEach((u) => {
      if (!u?.email) return;
      const idx = merged.findIndex((m) => m.id === u.id || m.email.toLowerCase() === u.email.toLowerCase());
      if (idx >= 0) {
        merged[idx] = { ...merged[idx], ...u };
      } else {
        merged.push(u);
      }
    });
  }
  return merged;
}

export function saveRegisteredAccountPool(accounts: DemoAccountCredential[]): void {
  storage.set(STORE_KEYS.registeredUsers, accounts);
}

function toPublicUser(account: DemoAccountCredential): UserProfile {
  const { password: _pwd, ...profile } = account;
  return profile;
}

export const authService = {
  getSession(): AuthSession | null {
    const session = getActiveSession();
    if (!session) return null;
    // Enforce live account status check against student/user store
    const latestAccount = getRegisteredAccountPool().find((u) => u.id === session.user.id);
    const cohortStudent =
      session.user.role === 'student'
        ? getCohortStudents(true).find((s) => s.id === session.user.id)
        : null;

    const effectiveStatus = cohortStudent?.status ?? latestAccount?.status ?? session.user.status;
    const isDeleted = Boolean(cohortStudent?.isDeleted ?? latestAccount?.isDeleted);

    if (isDeleted || effectiveStatus === 'Inactive' || effectiveStatus === 'Suspended') {
      storage.remove(STORE_KEYS.session);
      return null;
    }

    if (latestAccount) {
      return {
        ...session,
        user: {
          ...session.user,
          ...toPublicUser(latestAccount),
          status: effectiveStatus,
        },
      };
    }

    return session;
  },

  async login(payload: { email: string; password: string; rememberMe?: boolean }): Promise<AuthSession> {
    return simulateRequest(() => {
      const normalizedEmail = payload.email.trim().toLowerCase();
      const users = getRegisteredAccountPool();
      const found = users.find((u) => u.email.toLowerCase() === normalizedEmail);
      if (!found || found.password !== payload.password) {
        throw new Error('Invalid email or password. Use the demonstration credentials or your registered email.');
      }

      const cohortStudent =
        found.role === 'student'
          ? getCohortStudents(true).find((s) => s.id === found.id)
          : null;
      const effectiveStatus = cohortStudent?.status ?? found.status;
      const isDeleted = Boolean(cohortStudent?.isDeleted ?? found.isDeleted);

      if (isDeleted) {
        throw new Error('This account has been deactivated and archived by administration.');
      }
      if (effectiveStatus === 'Inactive') {
        throw new Error('Your account is currently deactivated. Contact administration for reactivation.');
      }
      if (effectiveStatus === 'Suspended') {
        const reason = cohortStudent?.suspendedReason || found.suspendedReason;
        throw new Error(
          reason
            ? `Your account is suspended: ${reason}`
            : 'Your account is temporarily suspended. Contact administration.'
        );
      }

      const settings = getPlatformSettings();
      if (found.role === 'student' && settings.maintenanceMode) {
        throw new Error(
          settings.maintenanceBanner || 'Platform is in scheduled maintenance mode. Please check back shortly.'
        );
      }

      const ttlHours = payload.rememberMe === false ? 8 : 24;
      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();

      const updatedUser: UserProfile = {
        ...toPublicUser(found),
        status: effectiveStatus,
        lastLoginAt: nowIso,
      };

      const stored = storage.get<DemoAccountCredential[]>(STORE_KEYS.registeredUsers, []);
      const nextStored = [...stored];
      const idx = nextStored.findIndex((u) => u.id === found.id);
      if (idx >= 0) {
        nextStored[idx] = { ...nextStored[idx], lastLoginAt: nowIso };
      } else {
        nextStored.push({ ...found, lastLoginAt: nowIso });
      }
      saveRegisteredAccountPool(nextStored);

      const session: AuthSession = {
        user: updatedUser,
        token: `demo-token-${found.role}-${nowMs}`,
        isDemoAuth: true,
        rememberMe: Boolean(payload.rememberMe ?? true),
        authenticatedAt: nowIso,
        expiresAt: new Date(nowMs + ttlHours * 60 * 60 * 1000).toISOString(),
      };
      storage.set(STORE_KEYS.session, session);

      if (found.role === 'student') {
        upsertCohortStudent(found.id, (existing) =>
          existing ? { ...existing, lastLoginAt: nowIso, lastActive: nowIso } : {
            id: found.id,
            studentCode: found.studentCode || `STU-${found.id.slice(-4).toUpperCase()}`,
            fullName: found.fullName,
            email: found.email,
            department: found.department,
            graduationYear: found.graduationYear,
            overallProgress: 0,
            aptitudeScore: 0,
            codingSolved: 0,
            sqlSolved: 0,
            interviewsCompleted: 0,
            status: effectiveStatus,
            lastLoginAt: nowIso,
            lastActive: nowIso,
          }
        );

        logStudentActivity({
          studentId: found.id,
          studentName: found.fullName,
          activityType: 'auth_login',
          module: 'Authentication',
          description: `${found.fullName} signed in to the Student Portal`,
          status: 'Active',
          classification: 'Informational Event',
        });
      }

      return session;
    });
  },

  async register(payload: { fullName: string; email: string; password: string }): Promise<UserProfile> {
    return simulateRequest(() => {
      const settings = getPlatformSettings();
      if (!settings.allowSelfRegistration) {
        throw new Error('Self-registration is temporarily disabled by platform administration.');
      }

      const normalizedEmail = payload.email.trim().toLowerCase();
      const users = getRegisteredAccountPool();
      if (users.some((u) => u.email.toLowerCase() === normalizedEmail && !u.isDeleted)) {
        throw new Error('An account with this email already exists.');
      }

      const now = new Date().toISOString();
      const studentCode = `STU-2026-${String(Math.floor(100 + Math.random() * 899))}`;
      const account: DemoAccountCredential = {
        id: `usr-${Date.now()}`,
        studentCode,
        fullName: sanitizeText(payload.fullName),
        email: normalizedEmail,
        password: payload.password,
        role: 'student',
        institution: 'Academic Institution',
        department: 'Computer Science',
        graduationYear: '2026',
        batchId: 'batch-2026-cse',
        groupIds: [],
        targetRole: 'Software Development Engineer',
        skills: ['JavaScript', 'Data Structures', 'SQL'],
        preferences: {
          dailyGoalMinutes: 45,
          focusTrack: 'Core Interview Readiness',
          emailDigest: true,
          reducedEffects: false,
        },
        joinedAt: now,
        status: 'Active',
      };

      const custom = storage.get<DemoAccountCredential[]>(STORE_KEYS.registeredUsers, []);
      saveRegisteredAccountPool([...(Array.isArray(custom) ? custom : []), account]);

      const cohort = storage.get<CohortStudentRecord[]>(STORE_KEYS.students, INITIAL_COHORT_STUDENTS);
      storage.set(STORE_KEYS.students, [
        ...(Array.isArray(cohort) ? cohort : INITIAL_COHORT_STUDENTS),
        {
          id: account.id,
          studentCode,
          fullName: account.fullName,
          email: account.email,
          institution: account.institution,
          department: account.department,
          graduationYear: account.graduationYear,
          batchId: 'batch-2026-cse',
          batchName: '2026 CSE Core',
          groupIds: [],
          targetRole: account.targetRole,
          skills: account.skills,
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
        },
      ]);

      return toPublicUser(account);
    });
  },

  async requestPasswordReset(email: string): Promise<{ message: string }> {
    return simulateRequest(() => ({
      message: `Demonstration password reset simulated for ${email.trim().toLowerCase()}. Use your registered password or demo credentials to sign in.`,
    }));
  },

  async updateProfile(updates: Partial<UserProfile>): Promise<UserProfile> {
    return simulateRequest(() => {
      const session = this.getSession();
      if (!session) throw new Error('No active demonstration session.');

      const updatedUser: UserProfile = {
        ...session.user,
        ...updates,
        fullName: sanitizeText(updates.fullName ?? session.user.fullName),
        institution: sanitizeText(updates.institution ?? session.user.institution),
        department: sanitizeText(updates.department ?? session.user.department),
        targetRole: sanitizeText(updates.targetRole ?? session.user.targetRole),
      };

      storage.set(STORE_KEYS.session, { ...session, user: updatedUser });

      const custom = storage.get<DemoAccountCredential[]>(STORE_KEYS.registeredUsers, []);
      if (Array.isArray(custom)) {
        saveRegisteredAccountPool(
          custom.map((u) => (u.id === updatedUser.id ? { ...u, ...updatedUser } : u))
        );
      }

      if (updatedUser.role === 'student') {
        upsertCohortStudent(updatedUser.id, (existing) => ({
          id: updatedUser.id,
          studentCode: existing?.studentCode || updatedUser.studentCode,
          fullName: updatedUser.fullName,
          email: updatedUser.email,
          institution: updatedUser.institution,
          department: updatedUser.department,
          graduationYear: updatedUser.graduationYear,
          batchId: existing?.batchId || updatedUser.batchId,
          batchName: existing?.batchName,
          groupIds: existing?.groupIds || updatedUser.groupIds,
          targetRole: updatedUser.targetRole,
          skills: updatedUser.skills,
          joinedAt: updatedUser.joinedAt,
          lastLoginAt: existing?.lastLoginAt || updatedUser.lastLoginAt,
          overallProgress: existing?.overallProgress ?? 0,
          aptitudeScore: existing?.aptitudeScore ?? 0,
          technicalScore: existing?.technicalScore ?? 0,
          codingSolved: existing?.codingSolved ?? 0,
          sqlSolved: existing?.sqlSolved ?? 0,
          interviewsCompleted: existing?.interviewsCompleted ?? 0,
          resumeScore: existing?.resumeScore ?? 0,
          status: existing?.status ?? updatedUser.status,
          lastActive: new Date().toISOString(),
        }));

        logStudentActivity({
          studentId: updatedUser.id,
          studentName: updatedUser.fullName,
          activityType: 'profile_updated',
          module: 'Profile',
          description: `Updated profile (Target Role: ${updatedUser.targetRole})`,
          resourceType: 'profile',
          resourceId: updatedUser.id,
          status: 'Saved',
          classification: 'Informational Event',
        });
      }

      return updatedUser;
    });
  },

  async validatePasswordChange(currentPassword: string): Promise<{ message: string }> {
    return simulateRequest(() => {
      const session = this.getSession();
      if (!session) throw new Error('Session expired.');
      const matched = getRegisteredAccountPool().find(
        (u) => u.email.toLowerCase() === session.user.email.toLowerCase()
      );
      if (matched && matched.password !== currentPassword) {
        throw new Error('Current password does not match demonstration record.');
      }
      return { message: 'Password change validated locally (demonstration mode).' };
    });
  },

  logout(): void {
    const session = getActiveSession();
    if (session?.user?.role === 'student') {
      logStudentActivity({
        studentId: session.user.id,
        studentName: session.user.fullName,
        activityType: 'auth_logout',
        module: 'Authentication',
        description: `${session.user.fullName} signed out`,
        status: 'Completed',
        classification: 'Informational Event',
      });
    }
    storage.remove(STORE_KEYS.session);
  },
};
