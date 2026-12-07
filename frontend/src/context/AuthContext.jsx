import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '@/services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => authService.getSession());
  const [loading, setLoading] = useState(false);

  // Sync session across browser tabs safely
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key && event.key.includes('auth_session')) {
        setSession(authService.getSession());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const login = useCallback(async (credentials) => {
    setLoading(true);
    try {
      const nextSession = await authService.login(credentials);
      setSession(nextSession);
      return nextSession;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (payload) => {
    setLoading(true);
    try {
      return await authService.register(payload);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateProfile = useCallback(
    async (updates) => {
      if (!session?.user) throw new Error('No active session.');
      const updatedUser = await authService.updateProfile(session.user.id, updates);
      setSession((prev) => (prev ? { ...prev, user: updatedUser } : prev));
      return updatedUser;
    },
    [session?.user]
  );

  const logout = useCallback(() => {
    authService.logout();
    setSession(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user: session?.user || null,
        session,
        isAuthenticated: Boolean(session?.user),
        isAdmin: session?.user?.role === 'admin',
        isStudent: session?.user?.role === 'student',
        loading,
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
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
