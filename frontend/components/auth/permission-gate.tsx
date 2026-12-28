"use client";
import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth-context";
export function PermissionGate({ children, permissions, requireAll = false }: { children: ReactNode; permissions: string[]; requireAll?: boolean }) {
  const { hasPermission } = useAuth();
  const allowed = requireAll ? permissions.every(hasPermission) : permissions.some(hasPermission);
  if (!allowed) return <main className="auth-guard-state"><h1>Access denied</h1><p>Your account does not have the permissions required for this module.</p></main>;
  return children;
}
