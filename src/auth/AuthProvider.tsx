import { createContext, useState, useEffect, useCallback, useMemo, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginRequest, logoutRequest } from '../api/auth';
import { setTokens, clearTokens, getAccessToken, getRefreshToken, getStoredUser } from './tokenStorage';
import type { User } from '../types/api';

export interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasRole: (role: string) => boolean;
  hasPermission: (perm: string) => boolean;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export default function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();

  const [user, setUser] = useState<User | null>(() => getStoredUser());
  const [isLoading] = useState(false);

  const isAuthenticated = !!user;

  // ── listen for forced logout (from interceptor) ────────────────────────
  useEffect(() => {
    const handler = () => { setUser(null); navigate('/login', { replace: true }); };
    window.addEventListener('auth:logout', handler);
    return () => window.removeEventListener('auth:logout', handler);
  }, [navigate]);

  // ── login ──────────────────────────────────────────────────────────────
  const login = useCallback(async (email: string, password: string) => {
    const device_name = navigator.userAgent || 'web';
    const data = await loginRequest({ email, password, device_name });
    setTokens({
      token: data.token,
      refresh_token: data.refresh_token,
      user: data.user,
    });
    setUser(data.user);
  }, []);

  // ── logout ─────────────────────────────────────────────────────────────
  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken();
    try {
      await logoutRequest(refreshToken);
    } catch { /* clear anyway */ }
    clearTokens();
    setUser(null);
    navigate('/login', { replace: true });
  }, [navigate]);

  // ── permission / role checks ───────────────────────────────────────────
  const hasRole = useCallback(
    (role: string) => user?.roles?.includes(role) ?? false,
    [user],
  );

  const hasPermission = useCallback(
    (perm: string) => user?.permissions?.includes(perm) ?? false,
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated,
      isLoading,
      login,
      logout,
      hasRole,
      hasPermission,
    }),
    [user, isAuthenticated, isLoading, login, logout, hasRole, hasPermission],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

