import { create } from 'zustand';
import { storage } from '@/utils/storage';

const PREFS_KEY = 'account_preferences';

const defaultPreferences = {
  emailReminders: true,
  weeklyReportDigest: true,
  streakAlerts: true,
  soundEffects: false,
};

export const useAppStore = create((set) => ({
  // Incrementing version triggers reactive dashboard & analytics refreshes
  metricsVersion: 0,
  bumpMetrics: () => set((state) => ({ metricsVersion: state.metricsVersion + 1 })),

  notifications: [
    {
      id: 'notif-1',
      title: 'Weekly Readiness Report Ready',
      message: 'Your Interview Readiness Score improved by +4% this week.',
      time: '2h ago',
      unread: true,
    },
    {
      id: 'notif-2',
      title: 'Recommended Next Step',
      message: 'Complete 2 SQL JOIN exercises to boost your Database score.',
      time: '1d ago',
      unread: true,
    },
  ],
  markAllNotificationsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, unread: false })),
    })),

  preferences: storage.get(PREFS_KEY, defaultPreferences) || defaultPreferences,
  updatePreference: (key, value) =>
    set((state) => {
      const next = { ...state.preferences, [key]: value };
      storage.set(PREFS_KEY, next);
      return { preferences: next };
    }),
}));
