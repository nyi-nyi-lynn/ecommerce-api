"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, clearSession, getAccessToken, saveSession } from "@/lib/api-client";

export type AuthUser = { id: string; name: string; email: string; phone?: string | null; role?: string; roleId?: string; isActive?: boolean };
type AuthSession = { user: AuthUser; permissions: string[]; accessToken: string; refreshToken: string };
type AuthContextValue = {
  user: AuthUser | null; permissions: string[]; loading: boolean; isAuthenticated: boolean;
  hasPermission: (permission: string) => boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    if (!getAccessToken()) { setUser(null); setPermissions([]); return; }
    try {
      const profile = await api.get<{ user: AuthUser; permissions: string[] }>("/auth/me", true);
      setUser(profile.user);
      setPermissions(profile.permissions || []);
    } catch {
      clearSession();
      setUser(null);
      setPermissions([]);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      await refreshProfile();
      if (active) setLoading(false);
    })();
    return () => { active = false; };
  }, [refreshProfile]);

  const login = useCallback(async (email: string, password: string) => {
    const session = await api.post<AuthSession>("/auth/login", { email, password });
    if (!session.accessToken || !session.refreshToken || !session.user) throw new Error("The login response did not contain a valid session.");
    saveSession(session.accessToken, session.refreshToken);
    setUser(session.user);
    setPermissions(session.permissions || []);
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = typeof window === "undefined" ? null : window.localStorage.getItem("northstar-refresh-token");
    try { if (refreshToken) await api.post("/auth/logout", { refreshToken }); }
    finally { clearSession(); setUser(null); setPermissions([]); }
  }, []);

  const value = useMemo(() => ({
    user, permissions, loading, isAuthenticated: Boolean(user),
    hasPermission: (permission: string) => permissions.includes(permission),
    login, logout, refreshProfile,
  }), [user, permissions, loading, login, logout, refreshProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider.");
  return value;
}
