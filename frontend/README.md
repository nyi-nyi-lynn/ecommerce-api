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
- `/admin` — admin workspace foundation

## UI foundation

Reusable components live in `components/ui`:

- `Button` — primary, secondary and ghost variants
- `Card` — shared surface container
- `Input` — accessible labeled text input

Shared navigation components:

- `StorefrontHeader` — responsive customer navigation
- `AdminSidebar` — desktop sidebar and mobile drawer

Design tokens and responsive styles are maintained in `app/globals.css`.

## Scripts

- `npm run dev` — start the development server
- `npm run build` — create a production build
- `npm run lint` — run ESLint
- `npm run typecheck` — run TypeScript checks

API integration, authentication, and functional management screens are planned for later implementation phases.
