import { createContext, ReactNode, useCallback, useContext, useState } from 'react';
import { authService } from '@/services/authService';
import { AuthSession, UserProfile } from '@/types/domain';

interface AuthContextValue {
  session: AuthSession | null;
  user: UserProfile | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loading: boolean;
  metricsVersion: number;
  bumpMetrics: () => void;
  login: (payload: { email: string; password: string; rememberMe?: boolean }) => Promise<AuthSession>;
  register: (payload: { fullName: string; email: string; password: string }) => Promise<UserProfile>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<UserProfile>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() => authService.getSession());
  const [loading, setLoading] = useState(false);
  const [metricsVersion, setMetricsVersion] = useState(0);

  const bumpMetrics = useCallback(() => setMetricsVersion((v) => v + 1), []);

  const login = useCallback(async (payload: { email: string; password: string; rememberMe?: boolean }) => {
    setLoading(true);
    try {
      const next = await authService.login(payload);
      setSession(next);
      return next;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (payload: { fullName: string; email: string; password: string }) => {
    setLoading(true);
    try {
      return await authService.register(payload);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateProfile = useCallback(async (updates: Partial<UserProfile>) => {
    const updatedUser = await authService.updateProfile(updates);
    setSession((prev) => (prev ? { ...prev, user: updatedUser } : prev));
    return updatedUser;
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setSession(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        isAuthenticated: Boolean(session?.user),
        isAdmin: session?.user?.role === 'admin',
        loading,
        metricsVersion,
        bumpMetrics,
        login,
        register,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
