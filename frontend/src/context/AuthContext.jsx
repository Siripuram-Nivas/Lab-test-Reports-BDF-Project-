import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../services/api';

const TOKEN_KEY = 'lg5_token';
const USER_KEY = 'lg5_user';

export const AuthContext = createContext(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || null);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);

  // Restore session from localStorage on mount and validate it against /api/auth/me
  useEffect(() => {
    let mounted = true;
    const restoreSession = async () => {
      try {
        const storedToken = localStorage.getItem(TOKEN_KEY);
        const storedUser = localStorage.getItem(USER_KEY);

        if (storedToken && storedUser) {
          setToken(storedToken);
          try {
            setUser(JSON.parse(storedUser));
          } catch {
            setUser(null);
          }

          // Validate the session with the backend
          try {
            const res = await api.get('/auth/me');
            if (res.data && res.data.user && mounted) {
              setUser(res.data.user);
              localStorage.setItem(USER_KEY, JSON.stringify(res.data.user));
            } else if (mounted) {
              clearSession();
            }
          } catch (err) {
            // If /me fails (e.g. expired token), clear the session
            if (mounted) clearSession();
          }
        } else if (mounted) {
          setUser(null);
          setToken(null);
        }
      } finally {
        if (mounted) {
          setLoading(false);
          setReady(true);
        }
      };
    };

    restoreSession();

    // Listen for token-expired events from the API interceptor
    const onAuthExpired = () => {
      if (mounted) clearSession();
    };
    window.addEventListener('auth:expired', onAuthExpired);

    return () => {
      mounted = false;
      window.removeEventListener('auth:expired', onAuthExpired);
    };
  }, []);

  const clearSession = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    api.defaults.headers.common['Authorization'] = undefined;
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const res = await api.post('/auth/login', { email, password });
    const { token: newToken, user: newUser } = res.data || {};
    if (!newToken || !newUser) throw new Error('Login response missing token or user.');

    setToken(newToken);
    setUser(newUser);
    localStorage.setItem(TOKEN_KEY, newToken);
    localStorage.setItem(USER_KEY, JSON.stringify(newUser));
    api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
    return newUser;
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    const res = await api.post('/auth/register', { name, email, password });
    const { token: newToken, user: newUser } = res.data || {};
    if (!newToken || !newUser) throw new Error('Registration response missing token or user.');

    setToken(newToken);
    setUser(newUser);
    localStorage.setItem(TOKEN_KEY, newToken);
    localStorage.setItem(USER_KEY, JSON.stringify(newUser));
    api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
    return newUser;
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const isAuthenticated = !!token && !!user;
  const isLabStaff = user?.role === 'lab_staff';
  const isAdmin = user?.role === 'admin';
  const isPatient = user?.role === 'patient';

  const value = {
    user,
    token,
    loading,
    ready,
    isAuthenticated,
    isLabStaff,
    isAdmin,
    isPatient,
    login,
    register,
    logout,
    clearSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
