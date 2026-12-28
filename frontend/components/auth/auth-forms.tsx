"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordField } from "@/components/auth/password-field";

type Notice = { kind: "info" | "error"; message: string };

function FormNotice({ notice }: { notice: Notice | null }) {
  if (!notice) return null;
  return <p aria-live="polite" className={`form-notice form-notice--${notice.kind}`}>{notice.message}</p>;
}

function AuthSubmit({ children }: { children: ReactNode }) {
  return <Button className="auth-submit" size="lg" type="submit">{children}<span aria-hidden="true">→</span></Button>;
}

function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function LoginForm({ admin = false }: { admin?: boolean }) {
  const [notice, setNotice] = useState<Notice | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    if (!validateEmail(email)) return setNotice({ kind: "error", message: "Enter a valid email address." });
    if (password.length < 8 || password.length > 72) return setNotice({ kind: "error", message: "Password must be between 8 and 72 characters." });
    setNotice({ kind: "info", message: "Form validation passed. Authentication API integration is pending." });
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <Input autoComplete="email" label="Email address" maxLength={255} name="email" placeholder="you@example.com" required type="email" />
      <div className="auth-password-row">
        <PasswordField id="login-password" label="Password" name="password" />
        {!admin && <Link href="/forgot-password">Forgot password?</Link>}
      </div>
      <FormNotice notice={notice} />
      <AuthSubmit>{admin ? "Sign in to dashboard" : "Sign in"}</AuthSubmit>
    </form>
  );
}

export function RegisterForm() {
  const [notice, setNotice] = useState<Notice | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const phone = String(data.get("phone") ?? "").trim();
    const password = String(data.get("password") ?? "");
    const confirm = String(data.get("confirmPassword") ?? "");
    if (!name || name.length > 100) return setNotice({ kind: "error", message: "Name is required and must be 100 characters or fewer." });
    if (!validateEmail(email) || email.length > 255) return setNotice({ kind: "error", message: "Enter a valid email address." });
    if (phone.length > 30) return setNotice({ kind: "error", message: "Phone number must be 30 characters or fewer." });
    if (password.length < 8 || password.length > 72) return setNotice({ kind: "error", message: "Password must be between 8 and 72 characters." });
    if (password !== confirm) return setNotice({ kind: "error", message: "Passwords do not match." });
    setNotice({ kind: "info", message: "Form validation passed. Registration API integration is pending. Email verification will be required before login." });
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <Input autoComplete="name" label="Full name" maxLength={100} name="name" placeholder="Your name" required />
      <Input autoComplete="email" label="Email address" maxLength={255} name="email" placeholder="you@example.com" required type="email" />
      <Input autoComplete="tel" label="Phone number" maxLength={30} name="phone" placeholder="Optional" type="tel" />
      <PasswordField autoComplete="new-password" id="register-password" label="Password" name="password" hint="Use 8–72 characters." />
      <PasswordField autoComplete="new-password" id="register-confirm-password" label="Confirm password" name="confirmPassword" />
      <FormNotice notice={notice} />
      <AuthSubmit>Create account</AuthSubmit>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [notice, setNotice] = useState<Notice | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    if (!validateEmail(email) || email.length > 255) return setNotice({ kind: "error", message: "Enter a valid email address." });
    setNotice({ kind: "info", message: "Email validation passed. Password reset API integration is pending." });
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <Input autoComplete="email" label="Email address" maxLength={255} name="email" placeholder="you@example.com" required type="email" />
      <FormNotice notice={notice} />
      <AuthSubmit>Send reset instructions</AuthSubmit>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [notice, setNotice] = useState<Notice | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const password = String(data.get("newPassword") ?? "");
    const confirm = String(data.get("confirmPassword") ?? "");
    if (!token.trim() || token.length > 255) return setNotice({ kind: "error", message: "The password reset token is missing or invalid. Request a new reset email." });
    if (password.length < 8 || password.length > 72) return setNotice({ kind: "error", message: "Password must be between 8 and 72 characters." });
    if (password !== confirm) return setNotice({ kind: "error", message: "Passwords do not match." });
    setNotice({ kind: "info", message: "Form validation passed. Password reset API integration is pending." });
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <PasswordField autoComplete="new-password" id="new-password" label="New password" name="newPassword" />
      <PasswordField autoComplete="new-password" id="confirm-new-password" label="Confirm new password" name="confirmPassword" />
      <FormNotice notice={notice} />
      <AuthSubmit>Update password</AuthSubmit>
    </form>
  );
}

export function VerifyEmailForm() {
  const [notice, setNotice] = useState<Notice | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = String(new FormData(event.currentTarget).get("token") ?? "").trim();
    if (!token || token.length > 255) return setNotice({ kind: "error", message: "Enter a valid verification token." });
    setNotice({ kind: "info", message: "Token validation passed. Email verification API integration is pending." });
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <Input label="Verification token" maxLength={255} name="token" placeholder="Paste the token from your email" required />
      <FormNotice notice={notice} />
      <AuthSubmit>Verify email address</AuthSubmit>
    </form>
  );
}

export function ResendVerificationForm() {
  const [notice, setNotice] = useState<Notice | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    if (!validateEmail(email) || email.length > 255) return setNotice({ kind: "error", message: "Enter a valid email address." });
    setNotice({ kind: "info", message: "Email validation passed. Resend verification API integration is pending." });
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <Input autoComplete="email" label="Email address" maxLength={255} name="email" placeholder="you@example.com" required type="email" />
      <FormNotice notice={notice} />
      <AuthSubmit>Resend verification email</AuthSubmit>
    </form>
  );
}
