# Ecommerce Frontend

Next.js App Router application for the ecommerce platform.

## Requirements

- Node.js 22 or later
- npm

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Routes

- `/` — public customer storefront foundation
- `/login` — customer sign in
- `/register` — customer registration
- `/verify-email` — email verification token form
- `/resend-verification` — request a new verification email
- `/forgot-password` — request a password reset
- `/reset-password?token=...` — set a new password
- `/admin` — admin workspace foundation
- `/admin/login` — staff and administrator sign in

## UI foundation

Reusable components live in `components/ui`:

- `Button` — primary, secondary and ghost variants
- `Card` — shared surface container
- `Input` — accessible labeled text input

Authentication components live in `components/auth`. They provide shared layouts, password visibility controls, and client-side validation aligned with the backend DTO limits.

## Scripts

- `npm run dev` — start the development server
- `npm run build` — create a production build
- `npm run lint` — run ESLint
- `npm run typecheck` — run TypeScript checks

Authentication API integration, session persistence, and authorization guards are intentionally not enabled yet. The current forms validate input locally and clearly indicate that API integration is pending.
