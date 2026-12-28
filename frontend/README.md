# Frontend

Next.js 15 + React 19 + TypeScript storefront and admin workspace.

## Setup

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Set `NEXT_PUBLIC_API_URL` to the backend API base URL including `/api`, for example `http://localhost:3000/api`.

## Scripts

- `npm run dev`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

## Phase 8 API integration

- Authentication uses `/auth/login`, `/auth/me`, `/auth/refresh`, `/auth/logout`, registration, email verification and password recovery endpoints.
- Access and refresh tokens are stored in browser localStorage in this phase. Use HTTPS and review the security trade-offs before production deployment; HttpOnly cookie sessions would be preferable where backend support is available.
- Admin authorization is checked against the current `/auth/me` profile and database-backed permission codes. Backend guards remain authoritative.
- Public storefront CMS content is fetched from `/cms/pages` without authentication; admin CMS endpoints are protected.
- Configure the backend CORS origin to include the frontend origin.
