import Link from "next/link";
import { AuthLayout } from "@/components/auth/auth-layout";
import { LoginForm } from "@/components/auth/auth-forms";

export default function LoginPage() {
  return (
    <AuthLayout
      description="Sign in to continue discovering things you'll love."
      eyebrow="WELCOME BACK"
      footer={<>New to Northstar? <Link href="/register">Create an account</Link></>}
      title="Good to see you."
    >
      <LoginForm />
    </AuthLayout>
  );
}
