import Link from "next/link";
import { AuthLayout } from "@/components/auth/auth-layout";
import { ResendVerificationForm } from "@/components/auth/auth-forms";

export default function ResendVerificationPage() {
  return (
    <AuthLayout
      description="Enter your account email and request a fresh verification message."
      eyebrow="EMAIL VERIFICATION"
      footer={<>Back to <Link href="/login">sign in</Link></>}
      title="Check your inbox."
    >
      <ResendVerificationForm />
    </AuthLayout>
  );
}
