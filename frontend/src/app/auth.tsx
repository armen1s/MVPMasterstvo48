import React, { createContext, useContext, useEffect, useState } from 'react';
import { clearToken, get, getToken, post, setToken } from '../shared/lib/api';

export type User = {
  id: number;
  login: string;
  full_name: string;
  role: string;
  role_label?: string;
  enterprise_id?: number | null;
  enterprise_name?: string | null;
};

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (login: string, password: string) => Promise<User>;
  logout: () => void;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await get<User>('/api/auth/me');
      setUser(me);
    } catch {
      clearToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const login = async (loginName: string, password: string) => {
    const res = await post<{ access_token: string }>('/api/auth/login', { login: loginName, password });
    setToken(res.access_token);
    const me = await get<User>('/api/auth/me');
    setUser(me);
    setLoading(false);
    return me;
  };

  const logout = () => {
    clearToken();
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, loading, login, logout, refresh }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
