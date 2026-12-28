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

- `/` — customer storefront home
- `/products` — product catalogue with search, category, price and discount filters, sorting and pagination
- `/products/[slug]` — product details, related products and add-to-bag
- `/cart` — persistent browser shopping bag, quantity updates, item removal and subtotal
- `/checkout` — delivery details and COD/manual payment selection
- `/orders` — customer order history with status filters
- `/orders/[id]` — order detail, shipping/payment information and status timeline
- `/categories/[slug]` — category-specific product catalogue
- `/login` — customer sign in
- `/register` — customer registration
- `/verify-email` — email verification token form
- `/resend-verification` — request a new verification email
- `/forgot-password` — request a password reset
- `/reset-password?token=...` — set a new password
- `/admin` — admin dashboard overview
- `/admin/orders` — order review and status filtering
- `/admin/products` — product catalogue management preview
- `/admin/categories` — category management preview
- `/admin/inventory` — stock health and threshold review
- `/admin/content` — CMS document and publication overview
- `/admin/login` — staff and administrator sign in

## UI foundation

Reusable components live in `components/ui`:

- `Button` — primary, secondary and ghost variants
- `Card` — shared surface container
- `Input` — accessible labeled text input

Authentication components live in `components/auth`. Catalogue components live in `components/catalog`.

## Catalogue data and API integration

The current catalogue uses clearly identified local sample data in `lib/catalog-data.ts` so the UI can be developed and tested independently. It is not connected to the live API yet.

The sample catalogue supports:
- Product listing and detail views
- Category browsing
- Product-name, brand and category search
- Category, price-range and discount filters
- Price and name sorting
- Client-side pagination
- Related product suggestions

The backend public API contract has been reviewed:
- `GET /api/products` supports `page`, `limit`, `sortBy`, `sortOrder`, `categoryId`, `brandId`, `brandSlug`, `hasDiscount`, `minPrice`, `maxPrice` and `search`.
- `GET /api/products/slug/:slug` returns a public active product.
- `GET /api/categories` returns active categories.

Replace the sample data with API-backed data in the API integration phase. The detail page's add-to-bag control is intentionally disabled until the cart phase.

## Scripts

- `npm run dev` — start the development server
- `npm run build` — create a production build
- `npm run lint` — run ESLint
- `npm run typecheck` — run TypeScript checks


## Admin workspace

Phase 7 adds responsive dashboard and management UI routes for orders, products, categories, inventory and CMS content. These screens currently use local preview data; live metrics and mutations are intentionally deferred to API integration. Backend access is protected by the corresponding dynamic RBAC permissions (for example `order:read`, `order:update`, `product:update`, `category:update`, `stock:read`, `stock:update`, and `cms:read`). Public CMS pages remain readable without authentication through `/api/cms/pages`; admin CMS management remains protected.
