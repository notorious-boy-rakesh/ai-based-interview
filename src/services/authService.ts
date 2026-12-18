import { DEMO_ACCOUNTS, DemoAccountCredential, INITIAL_COHORT_STUDENTS } from '@/data/mock/users';
import { AuthSession, CohortStudentRecord, UserProfile } from '@/types/domain';
import { storage } from '@/utils/storage';
import { sanitizeText } from '@/utils/validators';
import { simulateRequest } from './apiClient';

const USERS_KEY = 'registered_users';
const SESSION_KEY = 'auth_session';

function getRegisteredUsers(): DemoAccountCredential[] {
  const stored = storage.get<DemoAccountCredential[]>(USERS_KEY, []);
  const seeded: DemoAccountCredential[] = [DEMO_ACCOUNTS.student, DEMO_ACCOUNTS.admin];
  const merged = [...seeded];
  if (Array.isArray(stored)) {
    stored.forEach((u) => {
      if (u?.email && !merged.some((m) => m.email.toLowerCase() === u.email.toLowerCase())) {
        merged.push(u);
      }
    });
  }
  return merged;
}

function toPublicUser(account: DemoAccountCredential): UserProfile {
  const { password: _pwd, ...profile } = account;
  return profile;
}

export const authService = {
  getSession(): AuthSession | null {
    const session = storage.get<AuthSession | null>(SESSION_KEY, null);
    if (!session || !session.user) return null;
    return session;
  },

  async login(payload: { email: string; password: string; rememberMe?: boolean }): Promise<AuthSession> {
    return simulateRequest(() => {
      const normalizedEmail = payload.email.trim().toLowerCase();
      const users = getRegisteredUsers();
      const found = users.find((u) => u.email.toLowerCase() === normalizedEmail);
      if (!found || found.password !== payload.password) {
        throw new Error('Invalid email or password. Use the demonstration credentials or your registered email.');
      }

      const session: AuthSession = {
        user: toPublicUser(found),
        token: `demo-token-${found.role}-${Date.now()}`,
        isDemoAuth: true,
        rememberMe: Boolean(payload.rememberMe ?? true),
        authenticatedAt: new Date().toISOString(),
      };
      storage.set(SESSION_KEY, session);
      return session;
    });
  },

  async register(payload: { fullName: string; email: string; password: string }): Promise<UserProfile> {
    return simulateRequest(() => {
      const normalizedEmail = payload.email.trim().toLowerCase();
      const users = getRegisteredUsers();
      if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
        throw new Error('An account with this email already exists.');
      }

      const account: DemoAccountCredential = {
        id: `usr-${Date.now()}`,
        fullName: sanitizeText(payload.fullName),
        email: normalizedEmail,
        password: payload.password,
        role: 'student',
        institution: 'Academic Institution',
        department: 'Computer Science',
        graduationYear: '2026',
        targetRole: 'Software Development Engineer',
        skills: ['JavaScript', 'Data Structures', 'SQL'],
        preferences: {
          dailyGoalMinutes: 45,
          focusTrack: 'Core Interview Readiness',
          emailDigest: true,
          reducedEffects: false,
        },
        joinedAt: new Date().toISOString(),
        status: 'Active',
      };

      const custom = storage.get<DemoAccountCredential[]>(USERS_KEY, []);
      storage.set(USERS_KEY, [...(Array.isArray(custom) ? custom : []), account]);

      const cohort = storage.get<CohortStudentRecord[]>('admin_students', INITIAL_COHORT_STUDENTS);
      storage.set('admin_students', [
        ...(Array.isArray(cohort) ? cohort : INITIAL_COHORT_STUDENTS),
        {
          id: account.id,
          fullName: account.fullName,
          email: account.email,
          department: account.department,
          graduationYear: account.graduationYear,
          overallProgress: 0,
          aptitudeScore: 0,
          codingSolved: 0,
          sqlSolved: 0,
          interviewsCompleted: 0,
          status: 'Active',
          lastActive: new Date().toISOString(),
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

      storage.set(SESSION_KEY, { ...session, user: updatedUser });

      const custom = storage.get<DemoAccountCredential[]>(USERS_KEY, []);
      if (Array.isArray(custom)) {
        storage.set(
          USERS_KEY,
          custom.map((u) => (u.id === updatedUser.id ? { ...u, ...updatedUser } : u))
        );
      }

      return updatedUser;
    });
  },

  async validatePasswordChange(currentPassword: string): Promise<{ message: string }> {
    return simulateRequest(() => {
      const session = this.getSession();
      if (!session) throw new Error('Session expired.');
      const matched = getRegisteredUsers().find(
        (u) => u.email.toLowerCase() === session.user.email.toLowerCase()
      );
      if (matched && matched.password !== currentPassword) {
        throw new Error('Current password does not match demonstration record.');
      }
      return { message: 'Password change validated locally (demonstration mode).' };
    });
  },

  logout(): void {
    storage.remove(SESSION_KEY);
  },
};
