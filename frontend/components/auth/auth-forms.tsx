"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { api, type ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordField } from "@/components/auth/password-field";

type Notice = { kind: "info" | "error"; message: string };
function FormNotice({ notice }: { notice: Notice | null }) {
  if (!notice) return null;
  return <p aria-live="polite" className={`form-notice form-notice--${notice.kind}`}>{notice.message}</p>;
}
function AuthSubmit({ children, loading }: { children: ReactNode; loading?: boolean }) {
  return <Button className="auth-submit" disabled={loading} size="lg" type="submit">{loading ? "Please wait…" : children}<span aria-hidden="true">→</span></Button>;
}
function validateEmail(email: string) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }
function errorMessage(error: unknown) {
  const status = (error as ApiError)?.status;
  if (status === 401) return "Email or password is incorrect.";
  if (status === 403) return "This account is not allowed to access this area.";
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export function LoginForm({ admin = false }: { admin?: boolean }) {
  const [notice, setNotice] = useState<Notice | null>(null);
  const [loading, setLoading] = useState(false);
  const { login, logout } = useAuth();
  const router = useRouter();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    if (!validateEmail(email)) return setNotice({ kind: "error", message: "Enter a valid email address." });
    if (password.length < 8 || password.length > 72) return setNotice({ kind: "error", message: "Password must be between 8 and 72 characters." });
    setLoading(true); setNotice(null);
    try {
      await login(email, password);
      const profile = await api.get<{ user: { role?: string } }>("/auth/me", true);
      const isStaff = Boolean(profile.user.role && profile.user.role !== "CUSTOMER");
      if (admin && !isStaff) {
        await logout();
        setNotice({ kind: "error", message: "A staff or administrator account is required." });
        return;
      }
      if (!admin && isStaff) router.replace("/admin");
      else {
        const next = new URLSearchParams(window.location.search).get("next");
        router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : admin ? "/admin" : "/");
      }
      router.refresh();
    } catch (error) { setNotice({ kind: "error", message: errorMessage(error) }); }
    finally { setLoading(false); }
  }

  return <form className="auth-form" onSubmit={handleSubmit} noValidate>
    <Input autoComplete="email" label="Email address" maxLength={255} name="email" placeholder="you@example.com" required type="email" />
    <div className="auth-password-row"><PasswordField id={admin ? "admin-login-password" : "login-password"} label="Password" name="password" />{!admin && <Link href="/forgot-password">Forgot password?</Link>}</div>
    <FormNotice notice={notice} /><AuthSubmit loading={loading}>{admin ? "Sign in to dashboard" : "Sign in"}</AuthSubmit>
  </form>;
}

export function RegisterForm() {
  const [notice, setNotice] = useState<Notice | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim(), email = String(data.get("email") ?? "").trim();
    const phone = String(data.get("phone") ?? "").trim(), password = String(data.get("password") ?? "");
    const confirm = String(data.get("confirmPassword") ?? "");
    if (!name || name.length > 100) return setNotice({ kind: "error", message: "Name is required and must be 100 characters or fewer." });
    if (!validateEmail(email) || email.length > 255) return setNotice({ kind: "error", message: "Enter a valid email address." });
    if (phone.length > 30) return setNotice({ kind: "error", message: "Phone number must be 30 characters or fewer." });
    if (password.length < 8 || password.length > 72) return setNotice({ kind: "error", message: "Password must be between 8 and 72 characters." });
    if (password !== confirm) return setNotice({ kind: "error", message: "Passwords do not match." });
    setLoading(true); setNotice(null);
    try {
      const result = await api.post<{ message?: string }>("/auth/register", { name, email, phone: phone || undefined, password });
      setNotice({ kind: "info", message: result.message || "Registration successful. Verify your email before signing in." });
      window.setTimeout(() => router.push("/verify-email"), 1200);
    } catch (error) { setNotice({ kind: "error", message: errorMessage(error) }); }
    finally { setLoading(false); }
  }
  return <form className="auth-form" onSubmit={handleSubmit} noValidate>
    <Input autoComplete="name" label="Full name" maxLength={100} name="name" placeholder="Your name" required />
    <Input autoComplete="email" label="Email address" maxLength={255} name="email" placeholder="you@example.com" required type="email" />
    <Input autoComplete="tel" label="Phone number" maxLength={30} name="phone" placeholder="Optional" type="tel" />
    <PasswordField autoComplete="new-password" id="register-password" label="Password" name="password" hint="Use 8–72 characters." />
    <PasswordField autoComplete="new-password" id="register-confirm-password" label="Confirm password" name="confirmPassword" />
    <FormNotice notice={notice} /><AuthSubmit loading={loading}>Create account</AuthSubmit>
  </form>;
}

export function ForgotPasswordForm() {
  const [notice, setNotice] = useState<Notice | null>(null); const [loading, setLoading] = useState(false);
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    if (!validateEmail(email) || email.length > 255) return setNotice({ kind: "error", message: "Enter a valid email address." });
    setLoading(true); setNotice(null);
    try { const result = await api.post<{ message?: string }>("/auth/forgot-password", { email }); setNotice({ kind: "info", message: result.message || "Password reset instructions have been sent." }); }
    catch (error) { setNotice({ kind: "error", message: errorMessage(error) }); }
    finally { setLoading(false); }
  }
  return <form className="auth-form" onSubmit={handleSubmit} noValidate><Input autoComplete="email" label="Email address" maxLength={255} name="email" placeholder="you@example.com" required type="email" /><FormNotice notice={notice} /><AuthSubmit loading={loading}>Send reset instructions</AuthSubmit></form>;
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [notice, setNotice] = useState<Notice | null>(null); const [loading, setLoading] = useState(false); const router = useRouter();
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const data = new FormData(event.currentTarget);
    const newPassword = String(data.get("newPassword") ?? ""), confirmPassword = String(data.get("confirmPassword") ?? "");
    if (!token.trim() || token.length > 255) return setNotice({ kind: "error", message: "The password reset token is missing or invalid. Request a new reset email." });
    if (newPassword.length < 8 || newPassword.length > 72) return setNotice({ kind: "error", message: "Password must be between 8 and 72 characters." });
    if (newPassword !== confirmPassword) return setNotice({ kind: "error", message: "Passwords do not match." });
    setLoading(true); setNotice(null);
    try { const result = await api.post<{ message?: string }>("/auth/reset-password", { token, newPassword, confirmPassword }); setNotice({ kind: "info", message: result.message || "Password reset successfully." }); window.setTimeout(() => router.push("/login"), 1200); }
    catch (error) { setNotice({ kind: "error", message: errorMessage(error) }); }
    finally { setLoading(false); }
  }
  return <form className="auth-form" onSubmit={handleSubmit} noValidate><PasswordField autoComplete="new-password" id="new-password" label="New password" name="newPassword" /><PasswordField autoComplete="new-password" id="confirm-new-password" label="Confirm new password" name="confirmPassword" /><FormNotice notice={notice} /><AuthSubmit loading={loading}>Update password</AuthSubmit></form>;
}

export function VerifyEmailForm() {
  const [notice, setNotice] = useState<Notice | null>(null); const [loading, setLoading] = useState(false); const router = useRouter();
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const token = String(new FormData(event.currentTarget).get("token") ?? "").trim();
    if (!token || token.length > 255) return setNotice({ kind: "error", message: "Enter a valid verification token." });
    setLoading(true); setNotice(null);
    try { const result = await api.post<{ verified?: boolean }>("/auth/verify-email", { token }); setNotice({ kind: "info", message: result.verified ? "Email verified. You can now sign in." : "Verification completed." }); window.setTimeout(() => router.push("/login"), 1200); }
    catch (error) { setNotice({ kind: "error", message: errorMessage(error) }); }
    finally { setLoading(false); }
  }
  return <form className="auth-form" onSubmit={handleSubmit} noValidate><Input label="Verification token" maxLength={255} name="token" placeholder="Paste the token from your email" required /><FormNotice notice={notice} /><AuthSubmit loading={loading}>Verify email address</AuthSubmit></form>;
}

export function ResendVerificationForm() {
  const [notice, setNotice] = useState<Notice | null>(null); const [loading, setLoading] = useState(false);
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    if (!validateEmail(email) || email.length > 255) return setNotice({ kind: "error", message: "Enter a valid email address." });
    setLoading(true); setNotice(null);
    try { const result = await api.post<{ message?: string }>("/auth/resend-verification", { email }); setNotice({ kind: "info", message: result.message || "Verification email sent successfully." }); }
    catch (error) { setNotice({ kind: "error", message: errorMessage(error) }); }
    finally { setLoading(false); }
  }
  return <form className="auth-form" onSubmit={handleSubmit} noValidate><Input autoComplete="email" label="Email address" maxLength={255} name="email" placeholder="you@example.com" required type="email" /><FormNotice notice={notice} /><AuthSubmit loading={loading}>Resend verification email</AuthSubmit></form>;
}
