import Link from "next/link";
import { AuthLayout } from "@/components/auth/auth-layout";
import { LoginForm } from "@/components/auth/auth-forms";

export default function AdminLoginPage() {
  return (
    <AuthLayout
      description="Sign in with your staff or administrator account to manage the store."
      eyebrow="NORTHSTAR WORKSPACE"
      footer={<>Customer account? <Link href="/login">Go to customer sign in</Link></>}
      title="Your workspace awaits."
    >
      <LoginForm admin />
    </AuthLayout>
  );
}
