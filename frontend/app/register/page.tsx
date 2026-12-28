import Link from "next/link";
import { AuthLayout } from "@/components/auth/auth-layout";
import { RegisterForm } from "@/components/auth/auth-forms";

export default function RegisterPage() {
  return (
    <AuthLayout
      description="Create an account to make your shopping experience yours."
      eyebrow="JOIN NORTHSTAR"
      footer={<>Already have an account? <Link href="/login">Sign in</Link></>}
      title="Make yourself at home."
    >
      <RegisterForm />
      <p className="auth-legal">By creating an account, you agree to our Terms of Service and Privacy Policy.</p>
    </AuthLayout>
  );
}
