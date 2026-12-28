import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { UserRole } from '@ptb/shared';
import { apiFetch, clearTokens, getAccessToken, getRefreshToken, setTokens } from '@/lib/api';

export interface MobileUser {
  id: string;
  email: string;
  role: UserRole;
  fullName: string;
  phone?: string | null;
}

interface AuthContextValue {
  user: MobileUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: {
    email: string;
    password: string;
    role: 'student' | 'employer';
    fullName: string;
    phone?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<MobileUser | null>(null);
  const [loading, setLoading] = useState(true);

  const loadMe = useCallback(async () => {
    try {
      const token = await getAccessToken();
      if (!token) {
        setLoading(false);
        return;
      }
      const data = await apiFetch<{ user: MobileUser }>('/auth/me');
      setUser(data.user);
    } catch {
      await clearTokens();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  const login = async (email: string, password: string) => {
    const data = await apiFetch<{
      accessToken: string;
      refreshToken: string;
      user: MobileUser;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    await setTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
  };

  const register = async (input: {
    email: string;
    password: string;
    role: 'student' | 'employer';
    fullName: string;
    phone?: string;
  }) => {
    const data = await apiFetch<{
      accessToken: string;
      refreshToken: string;
      user: MobileUser;
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    await setTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
  };

  const logout = async () => {
    const refreshToken = await getRefreshToken();
    if (refreshToken) {
      await apiFetch('/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      }).catch(() => undefined);
    }
    await clearTokens();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
