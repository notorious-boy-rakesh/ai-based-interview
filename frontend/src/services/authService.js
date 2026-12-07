import { DEMO_ACCOUNTS, INITIAL_COHORT_STUDENTS } from '@/data/mockUsers';
import { storage } from '@/utils/storage';
import { sanitizeText } from '@/utils/validators';
import { simulateApiCall } from './apiClient';

const USERS_KEY = 'registered_users';
const SESSION_KEY = 'auth_session';

function getStoredUsers() {
  const customUsers = storage.get(USERS_KEY, []);
  const seeded = [DEMO_ACCOUNTS.student, DEMO_ACCOUNTS.admin];
  const merged = [...seeded];
  if (Array.isArray(customUsers)) {
    customUsers.forEach((u) => {
      if (u && u.email && !merged.some((m) => m.email.toLowerCase() === u.email.toLowerCase())) {
        merged.push(u);
      }
    });
  }
  return merged;
}

function sanitizePublicUser(user) {
  if (!user) return null;
  const { password: _pwd, ...safeUser } = user;
  return safeUser;
}

export const authService = {
  getSession() {
    const session = storage.get(SESSION_KEY, null);
    if (!session || !session.user) return null;
    return session;
  },

  async login({ email, password, rememberMe = true }) {
    return simulateApiCall(() => {
      const normalizedEmail = email.trim().toLowerCase();
      const users = getStoredUsers();
      const matched = users.find((u) => u.email.toLowerCase() === normalizedEmail);

      if (!matched || matched.password !== password) {
        throw new Error('Invalid email or password. Use the demo credentials or your registered account.');
      }

      const publicUser = sanitizePublicUser(matched);
      const session = {
        user: publicUser,
        token: `demo-jwt-${publicUser.role}-${Date.now()}`,
        isDemoAuth: true,
        rememberMe,
        authenticatedAt: new Date().toISOString(),
      };
      storage.set(SESSION_KEY, session);
      return session;
    });
  },

  async register(payload) {
    return simulateApiCall(() => {
      const normalizedEmail = payload.email.trim().toLowerCase();
      const users = getStoredUsers();
      const exists = users.some((u) => u.email.toLowerCase() === normalizedEmail);
      if (exists) {
        throw new Error('An account with this email already exists. Try signing in instead.');
      }

      const newUser = {
        id: `stu-${Date.now()}`,
        fullName: sanitizeText(payload.fullName),
        email: normalizedEmail,
        password: payload.password,
        role: 'student',
        collegeName: sanitizeText(payload.collegeName),
        department: sanitizeText(payload.department),
        graduationYear: String(payload.graduationYear),
        skills: ['JavaScript', 'Problem Solving'],
        careerInterests: ['Software Engineering'],
        targetRole: 'Software Development Engineer',
        joinedAt: new Date().toISOString(),
        status: 'Active',
      };

      const customUsers = storage.get(USERS_KEY, []);
      storage.set(USERS_KEY, [...(Array.isArray(customUsers) ? customUsers : []), newUser]);

      // Also add to cohort list for Admin visibility
      const cohort = storage.get('admin_students', INITIAL_COHORT_STUDENTS);
      storage.set('admin_students', [
        ...(Array.isArray(cohort) ? cohort : INITIAL_COHORT_STUDENTS),
        {
          id: newUser.id,
          fullName: newUser.fullName,
          email: newUser.email,
          collegeName: newUser.collegeName,
          department: newUser.department,
          graduationYear: newUser.graduationYear,
          overallScore: 0,
          readinessScore: 0,
          aptitudeAvg: 0,
          codingSolved: 0,
          sqlSolved: 0,
          interviewsCompleted: 0,
          status: 'Active',
          lastActive: new Date().toISOString(),
        },
      ]);

      return sanitizePublicUser(newUser);
    });
  },

  async requestPasswordReset(email) {
    return simulateApiCall(() => {
      const normalized = email.trim().toLowerCase();
      const users = getStoredUsers();
      const exists = users.some((u) => u.email.toLowerCase() === normalized);
      return {
        sent: true,
        message: exists
          ? `Demo reset link prepared for ${normalized}. In local frontend mode, use your registered password or demo credentials.`
          : `If ${normalized} is registered, a reset instruction has been simulated.`,
      };
    });
  },

  async updateProfile(userId, updates) {
    return simulateApiCall(() => {
      const session = storage.get(SESSION_KEY, null);
      if (!session?.user) throw new Error('Demonstration session expired. Please sign in again.');

      const cleaned = {
        ...session.user,
        fullName: sanitizeText(updates.fullName),
        collegeName: sanitizeText(updates.collegeName),
        department: sanitizeText(updates.department),
        graduationYear: String(updates.graduationYear),
        targetRole: sanitizeText(updates.targetRole),
        skills: Array.isArray(updates.skills)
          ? updates.skills
          : String(updates.skills || '')
              .split(',')
              .map((s) => sanitizeText(s))
              .filter(Boolean),
        careerInterests: Array.isArray(updates.careerInterests)
          ? updates.careerInterests
          : String(updates.careerInterests || '')
              .split(',')
              .map((s) => sanitizeText(s))
              .filter(Boolean),
      };

      const nextSession = { ...session, user: cleaned };
      storage.set(SESSION_KEY, nextSession);

      // Update custom user record if applicable
      const customUsers = storage.get(USERS_KEY, []);
      if (Array.isArray(customUsers)) {
        const updatedCustom = customUsers.map((u) =>
          u.id === userId ? { ...u, ...cleaned } : u
        );
        storage.set(USERS_KEY, updatedCustom);
      }

      return cleaned;
    });
  },

  async changePasswordDemo({ currentPassword }) {
    return simulateApiCall(() => {
      const session = storage.get(SESSION_KEY, null);
      if (!session?.user) throw new Error('Session not found.');
      const users = getStoredUsers();
      const matched = users.find((u) => u.email.toLowerCase() === session.user.email.toLowerCase());
      if (matched && matched.password !== currentPassword) {
        throw new Error('Current password does not match our demo record.');
      }
      return {
        updated: true,
        message: 'Password change validated in local demonstration mode.',
      };
    });
  },

  logout() {
    storage.remove(SESSION_KEY);
  },
};
