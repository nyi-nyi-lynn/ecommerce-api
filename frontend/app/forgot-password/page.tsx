import Link from "next/link";
import { AuthLayout } from "@/components/auth/auth-layout";
import { ForgotPasswordForm } from "@/components/auth/auth-forms";

export default function ForgotPasswordPage() {
  return (
    <AuthLayout
      description="Enter the email address associated with your account. We'll help you get back in."
      eyebrow="ACCOUNT RECOVERY"
      footer={<>Remember your password? <Link href="/login">Back to sign in</Link></>}
      title="Let's get you back."
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
