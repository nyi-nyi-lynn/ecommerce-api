# Swagger / OpenAPI

The application exposes Swagger UI at `/api/docs` and its OpenAPI JSON at
`/api/docs-json`. The document uses the global `/api` prefix, OpenAPI 3.x, and
HTTP Bearer authentication for routes protected by the JWT guard. Swagger UI
persists authorization for the current browser session.

Documentation is enabled by default outside production. When
`NODE_ENV=production`, it is disabled unless `SWAGGER_ENABLED=true` is set
explicitly. Do not enable it in a production deployment unless public API
documentation is an intentional deployment decision.

Success and error response examples follow the application's global response
interceptor and exception filter. Permission-protected operations document the
permission code and explain that authorization is resolved from current
database permissions; JWT role claims are not the source of truth.

Product and Category write endpoints (`POST` and `PATCH`) accept both
`multipart/form-data` (using the `image` binary file field, validated and
uploaded via the shared Cloudinary `UploadsService`) and `application/json`.
Product endpoints also support an optional `imageUrl` fallback when no file is
uploaded. Payment gateway processing and refund endpoints are not implemented.

## Product activation and deactivation

`PATCH /api/products/{id}/deactivate` deactivates a product using its existing
`isActive` field. It requires a Bearer-authenticated account with the current
database permission `product:update` (the same permission used for product
updates). The request has no body:

```http
PATCH /api/products/550e8400-e29b-41d4-a716-446655440000/deactivate
Authorization: Bearer <access-token>
```

A successful response uses the standard response envelope and returns the
product with `isActive: false`. Repeating the request succeeds and returns the
already-inactive product. A missing product returns 404; missing/invalid
authentication returns 401, and a user without `product:update` receives 403.
Deactivation is a soft delete: it does not delete the product or modify its
stock, cart items, orders, order items, or other related records.

Inactive products are omitted from public listings, category/search results,
and public ID/slug detail endpoints (which return 404). Customers cannot add
them to carts or place new direct or checkout orders. Existing carts and order
history remain stored; historical order details remain available from their
persisted order-item snapshots. Product update/admin workflows can still find
inactive products by ID, and an authorized update can reactivate one by setting
`isActive` to `true`.

`PATCH /api/products/{id}/activate` reactivates the existing product by setting
`isActive` to `true`. It has the same authentication and `product:update`
permission requirement, returns 404 for an unknown ID, and is safe to repeat.
It does not create a product or change stock, cart, order, or other related
records.

## Product listing and filters

`GET /api/products` is the public listing and always constrains results to
active products. Query filters are combined with AND; empty numeric values are
treated as omitted. The endpoint returns the usual response envelope with
`data.items` and `data.pagination`. `page` defaults to 1, `limit` to 20 (maximum
100), and pagination metadata reports the filtered total and total pages.
Sorting uses the requested allowlisted field and direction, with product ID as
a stable tie-breaker.

| Query parameter | Type | Behavior / default |
| --- | --- | --- |
| `page` | integer | 1-based page; default `1`, max `10000` |
| `limit` | integer | Page size; default `20`, max `100` |
| `sortBy` | enum | `name`, `price`, `originalPrice`, `createdAt`, `updatedAt`; default `createdAt` |
| `sortOrder` | enum | `asc` or `desc`; default `desc` |
| `search` | string | Case-insensitive product-name substring; max 100 characters |
| `categoryId` | UUID | Category filter |
| `brandId` | UUID | Brand filter |
| `brandSlug` | string | Brand slug; max 160 characters; only active brands |
| `hasDiscount` | boolean | `true` for non-null original price; `false` for null original price |
| `minPrice` | number | Inclusive lower price bound; independently optional |
| `maxPrice` | number | Inclusive upper price bound; independently optional |
| `isActive` | boolean | Public route ignores the requested value and remains active-only |

Examples:

```http
GET /api/products?search=headphones&categoryId=11111111-1111-4111-8111-111111111111&minPrice=50000&maxPrice=150000&sortBy=price&sortOrder=asc&page=1&limit=20
GET /api/products?isActive=false
GET /api/products/admin?isActive=false&sortBy=updatedAt&sortOrder=desc
```

The second example still returns only active products. The admin listing is a
separate route, `GET /api/products/admin`, protected by Bearer authentication
and `product:update`. It uses all the same filters; when `isActive` is omitted,
both active and inactive products are included, while `isActive=true` or
`isActive=false` selects the requested status. This route avoids inferring an
administrator from optional authentication on the public endpoint and does not
weaken public visibility.

Example response (both listing routes):

```json
{
  "success": true,
  "data": {
    "items": [{ "id": "550e8400-e29b-41d4-a716-446655440000", "name": "Wireless Headphones", "isActive": true }],
    "pagination": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
  }
}
```

Invalid UUID, boolean, numeric, sort, or pagination values return 400;
`minPrice` greater than `maxPrice` returns 422. The admin listing also returns
401 without authentication and 403 without `product:update`.
