import Link from "next/link";
import { AuthLayout } from "@/components/auth/auth-layout";
import { VerifyEmailForm } from "@/components/auth/auth-forms";

export default function VerifyEmailPage() {
  return (
    <AuthLayout
      description="Enter the single-use verification token from the email we sent after registration."
      eyebrow="EMAIL VERIFICATION"
      footer={<>Already verified? <Link href="/login">Sign in</Link></>}
      title="One last step."
    >
      <VerifyEmailForm />
      <p className="auth-legal">Didn't receive an email? <Link href="/resend-verification">Request another verification email</Link>.</p>
    </AuthLayout>
  );
}
