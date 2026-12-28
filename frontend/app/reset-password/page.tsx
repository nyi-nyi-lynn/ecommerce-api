"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { AuthLayout } from "@/components/auth/auth-layout";
import { ResetPasswordForm } from "@/components/auth/auth-forms";

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  return (
    <AuthLayout
      description="Choose a new password for your account."
      eyebrow="ACCOUNT RECOVERY"
      footer={<>Need another reset link? <Link href="/forgot-password">Request a new one</Link></>}
      title="Set a new password."
    >
      <ResetPasswordForm token={token} />
    </AuthLayout>
  );
}

export default function ResetPasswordPage() {
  return <Suspense fallback={<main className="auth-page"><p>Loading password reset…</p></main>}><ResetPasswordContent /></Suspense>;
}
