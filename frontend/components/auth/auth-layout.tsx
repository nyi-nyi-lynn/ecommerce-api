import Link from "next/link";
import type { ReactNode } from "react";

type AuthLayoutProps = {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
};

export function AuthLayout({ eyebrow, title, description, children, footer }: AuthLayoutProps) {
  return (
    <main className="auth-page">
      <Link aria-label="Northstar Store home" className="auth-brand" href="/">northstar<span>.</span></Link>
      <section aria-labelledby="auth-title" className="auth-panel">
        <div className="auth-panel__intro">
          <p className="eyebrow"><span className="eyebrow-dot" /> {eyebrow}</p>
          <h1 id="auth-title">{title}</h1>
          <p>{description}</p>
        </div>
        {children}
        <div className="auth-panel__footer">{footer}</div>
      </section>
      <p className="auth-copyright">© 2026 NORTHSTAR STORE</p>
    </main>
  );
}
