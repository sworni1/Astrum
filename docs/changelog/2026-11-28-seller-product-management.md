# 2026-11-28 · Seller product management

Spec: [0033-seller-product-management](../specs/_root/0033-seller-product-management/index.md).

## Added

- `packages/Astrum-db/prisma/migrations/20261128140000_seller_product_timestamps`, two additive columns on
  `Product`: `updatedAt` (`@updatedAt`, backfilled from `createdAt`) and `publishedAt` (nullable, backfilled
  from `createdAt` where `status = Published`). The list gains an honest sort and the edit gains a conflict
  token. Applied locally with `prisma migrate deploy` and confirmed live through `information_schema`.
- `apps/api-astrum/src/modules/seller-product`, the seller catalogue module mounted at
  `/api/seller/products` behind `authenticateToken`, `requireActiveAccount` and the shop lookup by
  `ownerUserId`:
  - `GET /` a paged list of the caller's shop, newest `updatedAt` first, `search_query` on the name and the
    `draft`, `published`, `withdrawn` state filter, both with `400 PRODUCT_INVALID_QUERY` on a bad value.
  - `POST /` create, answering `201`, with the shop id, `status = Draft`, `visibility = Draft` and
    `isOutOfStock` derived from the quantity.
  - `PATCH /:productId` one atomic `updateMany` keyed on `id`, `businessId` and the client `updatedAt`;
    a stale token answers `409 PRODUCT_CHANGED`, a foreign or missing product answers `404`.
  - `POST /:productId/publish` and `POST /:productId/withdraw`, writing `status` and `visibility` as one
    pair, stamping `publishedAt` on the first publish, refusing an incomplete row with
    `422 PRODUCT_INCOMPLETE` and a draft withdraw with `409 PRODUCT_NOT_PUBLISHED`.
  - Every write invalidates the catalogue cache through `invalidateProducts` and logs one line with the
    actor, product, shop, action and changed field names, never the body.
- `apps/customer/src/app/(content)/seller/products`, three routes: the list, `/new` and
  `/[productId]/edit`, each inside a `Suspense` boundary because the filters live in the URL.
- `apps/customer/src/features/pages/SellerProducts`, the table with preview, name, category, price, stock,
  state and actions, plus skeleton, empty, no match and failure states and paging that keeps the search.
  Below `sm` the same data renders as stacked cards.
- `apps/customer/src/features/pages/SellerProductForm`, the create and edit form: every field, per field
  errors, a live buyer preview card, and a return to the list with the search and page kept. The edit page
  reads the row from the same SWR list cache the list just loaded, so opening it costs no second request.
- `apps/customer/src/hooks/seller/`: `useSellerProducts` (array SWR key
  `["seller/products", { page, limit, search, state }]`), `useCreateSellerProduct`, `useUpdateSellerProduct`
  and `useSellerProductState`, each revalidating the whole list key family through `mutate`.
- A Products entry in the desktop and mobile navigation for a seller.
- Suites: `seller-product.service.spec.ts`, `seller-product.flows.spec.ts` and
  `seller-product-state.helpers.spec.ts` in the gateway; `sellerProductFilters.test.ts`,
  `productForm.test.ts` and `fieldErrors.test.ts` in the storefront.

## Changed

- `POST /api/products` is retired. `app.ts` no longer exposes it, and `product.routes.ts` keeps only the
  three reads and the nested review routers. A direct consumer outside this repository loses that door; the
  storefront never called it.
- `CreateProductDto` moved to the seller module as `CreateProductDto` plus `UpdateProductDto`, and
  `previewImage` is now a required URL while `images` is capped at ten. `isOutOfStock` and `visibility` are
  no longer accepted in a write body.
- The product guard suite now expects the review creation as the only remaining write route.
- The storefront messages gain the `sellerProducts` namespace and `nav.products` in both languages.

## Notes

- `ProductPropertyDto` stays in `modules/product/dto/create-product.dto.ts` and stays unused, as the spec
  keeps properties out of this slice.
- `invalidateProducts` already moves the list epoch, so create, edit, publish and withdraw call it alone.
- A create of a Draft invalidates no cache, because a draft is not publicly reachable.
