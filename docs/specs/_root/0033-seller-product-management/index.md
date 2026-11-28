# 0033. Seller product management

**Date**: 2026-11-28
**Status**: Accepted
**Scope feature**: `_root` Slice 14, feature 26, Seller product management

## Summary

A seller gets a catalogue screen of their own: create a product, edit it, publish it into the shop, withdraw it again, and read a searchable list of what their shop holds. Until now a shop's products arrive through the Excel seed or a hand edit of the database. The feature reuses the `Product` columns that already exist and adds two timestamps, so there is one small migration. Every write goes through one new seller route group and refreshes the public catalogue at once.

## Requirements

**User stories**:

- As a seller, I want to add a product to my own shop from the storefront, so that my shop stops depending on an engineer running a seed script.
- As a seller, I want to find, correct and withdraw my products myself, so that the shop stays honest without waiting for a developer.
- As a buyer, I want the catalogue to show a product the moment it publishes and to stop showing it the moment it withdraws, so that I never meet a listing that is already gone.

**Acceptance criteria** (the contract, each criterion is IDed and independently checkable):

- **AC-1**: a confirmed seller who owns a shop creates a product with name, description, quantity, price, category, currency and a preview image URL, plus an optional discount and up to ten gallery URLs; the stored row carries the seller's own `businessId`, `status = Draft`, `visibility = Draft`, and `isOutOfStock` computed from the quantity; the answer is `201` with the created row.
- **AC-2**: `GET /api/seller/products` answers only the products of the caller's shop, newest `updatedAt` first, paged by `page` and `limit` (page default 1, limit default 20 and capped at 50), with `total` beside the rows; a shop with no products answers an empty page, not an error.
- **AC-3**: the list narrows by `search_query` (case insensitive match on the product name, trimmed; a value longer than 100 characters answers `400 PRODUCT_INVALID_QUERY` naming `search_query`) and by `state` (`draft`, `published`, `withdrawn`); an unknown `state` value answers `400 PRODUCT_INVALID_QUERY` with a message naming the three allowed values.
- **AC-4**: every row the list returns carries each editable field, so the edit form opens from the loaded row with no second request.
- **AC-5**: a seller edits any field of a product of their own shop through `PATCH /api/seller/products/:productId`; the row takes the new values, `updatedAt` moves, and every placed order keeps its own stored price and product snapshot unchanged.
- **AC-6**: a `PATCH` whose `updatedAt` is older than the stored one answers `409 PRODUCT_CHANGED` and writes nothing, so two open tabs cannot silently overwrite each other.
- **AC-7**: `POST /api/seller/products/:productId/publish` moves a complete `Draft` to `status = Published` and `visibility = Public`, writes `publishedAt` when it was null, and the catalogue, the category pages and the search return the product on their next read.
- **AC-8**: publishing a product that misses a required field (possible for a seeded row, where `description` may be null) answers `422 PRODUCT_INCOMPLETE` naming the missing field, and the row keeps its state.
- **AC-9**: `POST /api/seller/products/:productId/withdraw` moves a `Published` product to `status = Discontinued` and `visibility = Private`; the catalogue, the category pages and the search stop returning it on their next read, a direct product page answers the same `404 PRODUCT_NOT_FOUND` a missing product does, while cart lines stay and order history is untouched.
- **AC-10**: withdrawing a `Draft` answers `409 PRODUCT_NOT_PUBLISHED` because the action means nothing there.
- **AC-11**: publishing an already published product and withdrawing an already withdrawn one both answer `200` and change nothing, including `publishedAt`.
- **AC-12**: every write on a product of another shop, and every write on a missing product, answers `404 PRODUCT_NOT_FOUND` with the same body, and the row is left byte identical.
- **AC-13**: an account with no shop answers `403 SELLER_NOT_ASSIGNED` on every seller product route, and a `PENDING` account answers `403 EMAIL_NOT_CONFIRMED` through the existing middleware; `/seller/products` renders a refusal card for the no shop case with the existing link to `/seller/onboarding`.
- **AC-14**: the seller sets `quantity` only; the server writes `isOutOfStock = quantity === 0` on every write, a `PATCH` that carries the flag is ignored for it, and a product with zero stock may still publish and reads as out of stock on the catalogue.
- **AC-15**: the preview image is required and must be a URL; the gallery takes at most ten URLs, each a URL; an eleventh URL or an invalid one answers `400` naming the field; no upload path exists, because the project stores no files.
- **AC-16**: the seller area gains a Products entry in the navigation and a `/seller/products` page showing a table of preview image, name, category, price, stock, state and actions, with loading, empty, failure and 360 pixel states, and paging that keeps the current search.
- **AC-17**: `/seller/products/new` and `/seller/products/:productId/edit` render a form for every field, show a per field error for each invalid value, render a live preview card of the product as a buyer's card, and return to the list with the search text and page kept and the list revalidated after a successful save.
- **AC-18**: each create, update, publish and withdraw writes one structured log line carrying the actor id, the product id, the shop id, the action and the changed field names; the line never carries the whole product body.

## Decision

**Chosen option**: Option 2, a dedicated seller product module with the state mapped onto the existing `status` and `visibility` columns.

The seller gets a new `/api/seller/products` route group in a new gateway module, the existing `POST /api/products` door retires, and the three seller states are written as whole pairs of the two existing enum columns. `Product` gains `updatedAt` and `publishedAt` and nothing else.

## Feature design

**Data model sketch**:

**Product** (existing entity, two new columns):

| Field | Type | Seller writes | Notes |
|---|---|---|---|
| `id` | String PK | no | uuid |
| `businessId` | String FK → `Business.id`, `onDelete: Restrict` | no | set once at create from the caller's shop |
| `name` | String | yes | 3 to 100 characters, trimmed |
| `description` | String? nullable | yes | 10 to 1000 characters, trimmed |
| `quantity` | Int | yes | 1 to `MAX_PRODUCT_QUANTITY` at create; a later `PATCH` may set 0 |
| `price` | Float | yes | positive; what checkout charges |
| `discount` | Float? nullable | yes | at least 0; display only |
| `currency` | `Currency` RUB or USD | yes | default RUB |
| `category` | `ProductCategory` | yes | one of the ten enum values |
| `subcategory` | String? nullable | no | left null for seller products; the seed keeps its own values |
| `images` | String[] | yes | 0 to 10 URLs |
| `previewImage` | String | yes | required URL |
| `status` | `ProductStatus` | via publish and withdraw | `Draft`, `Published`, `Discontinued` |
| `visibility` | `ProductVisibility` | via publish and withdraw | written in the same statement as `status` |
| `isOutOfStock` | Boolean | no | server writes `quantity === 0` |
| `isDeleted` | Boolean | no | untouched; withdraw is not a delete |
| `sales`, `views`, `stars`, `popularity`, `reviewCount`, `averageRating` | counters | no | server owned, no writer in this feature |
| `createdAt` | DateTime | auto | |
| **`updatedAt`** | DateTime | auto | **new**; `@updatedAt`, backfilled from `createdAt` |
| **`publishedAt`** | DateTime? | auto on first publish | **new**; backfilled from `createdAt` where `status = Published` |

Relationships: `Business 1 — N Product` exists and is unchanged. No new entity. `ProductProperty` stays out of scope and its unused DTO stays unused.

**State transitions**:

```
Draft --publish--> Published --withdraw--> Withdrawn
  |                    ^                       |
  |                    +------publish----------+
  +--withdraw--> 409 PRODUCT_NOT_PUBLISHED
publish on Published, withdraw on Withdrawn ---> 200, no change
```

Three seller visible states over two columns:

| Seller state | `status` | `visibility` | `publishedAt` |
|---|---|---|---|
| Draft | `Draft` | `Draft` | null |
| Published | `Published` | `Public` | set on the first publish, kept afterwards |
| Withdrawn | `Discontinued` | `Private` | kept |

The twelve possible column pairs collapse to three labels by one total rule, so a seeded or legacy row always reads as something:

- `published` when `status = Published` and `visibility = Public`
- `draft` when `status = Draft` (any visibility)
- `withdrawn` for every other pair, including `Archived`, `Private` with `Published`, and `Discontinued`

The `state` filter uses the same three rules as its `where` clause, so the filter and the label can never disagree.

**API surface**:

All five routes sit behind `authenticateToken`, `requireActiveAccount` and the shop resolution, and share the `/api/seller/products` mount inside the existing authenticated `/api` group.

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/api/seller/products` | GET | `page`, `limit`, `search_query`, `state` | `{ products, total, page, limit }`, each row carrying every editable field plus `createdAt`, `updatedAt`, `publishedAt`, `state` | session, active, shop | `400 PRODUCT_INVALID_QUERY`, `403 SELLER_NOT_ASSIGNED`, `403 EMAIL_NOT_CONFIRMED` |
| `/api/seller/products` | POST | name, description, quantity, price, discount?, category, currency, images?, previewImage | `201` the created row | same | `400` field validation |
| `/api/seller/products/:productId` | PATCH | any create field, plus `updatedAt` (required) | `200` the updated row | same | `404 PRODUCT_NOT_FOUND`, `409 PRODUCT_CHANGED`, `400` field validation |
| `/api/seller/products/:productId/publish` | POST | none | `200` the updated row | same | `404 PRODUCT_NOT_FOUND`, `422 PRODUCT_INCOMPLETE` |
| `/api/seller/products/:productId/withdraw` | POST | none | `200` the updated row | same | `404 PRODUCT_NOT_FOUND`, `409 PRODUCT_NOT_PUBLISHED` |

`POST /api/products` retires: the route and its `CreateProductDto` move to the seller module, and the public `/api/products` mount keeps only the three reads and the nested review routers. Two suites travel with the change and must be rewritten against the new module: the `createProduct` block of `modules/product/__tests__/product.service.spec.ts`, and the `CreateProductDto` import in `middlewares/__tests__/validateDto.spec.ts`.

**Write body rules** (both DTOs live in the seller module):

| Rule | Create | Update |
|---|---|---|
| `name`, `description`, `price`, `category`, `previewImage` | required, existing limits reused | required, same limits, `description` may not be cleared |
| `quantity` | required, 1 to `MAX_PRODUCT_QUANTITY` | required, 0 to `MAX_PRODUCT_QUANTITY` |
| `currency` | optional, default `RUB` | optional, default is the stored value |
| `discount` | optional, at least 0 | optional, null clears it |
| `images` | optional, at most 10 URLs, each `IsUrl` | same |
| `isOutOfStock`, `visibility`, `status`, `businessId`, `publishedAt` | rejected or stripped by `validateDto` | same |
| `updatedAt` | not accepted | required, an ISO datetime |

Create answers `201` (the current controller answers `200`; the new controller changes it). Edit accepts any `updatedAt` mismatch as a conflict, never only an older value, and the write is atomic:

```ts
const { count } = await prisma.product.updateMany({
  where: { id, businessId, updatedAt: new Date(dto.updatedAt) },
  data: { ...fields, isOutOfStock: fields.quantity === 0 },
});
if (count === 0) throw productChanged();
```

A `count` of 0 covers both a missing row and a stale one, so the route reads the row once afterwards to answer `404` or `409` correctly.

**Value sourcing**:

| Action | Value produced / displayed | Source |
|---|---|---|
| any seller route | the caller's shop | `Business` row where `ownerUserId = session.userId` (the same lookup `createProduct` and seller onboarding use) |
| list | the row state label | derived from the `status` and `visibility` pair |
| list | stock column | `quantity`, with `isOutOfStock` derived as `quantity === 0` |
| list | sort order | `updatedAt` desc, then `id` desc (a tiebreak, mirroring `PRODUCT_LIST_ORDER_BY`) |
| list | search match | `search_query` query parameter, trimmed, `contains` with `mode: "insensitive"` |
| list | state label and the `state` filter predicate | the three total rules in the state transitions table |
| list | paging | `parsePagination` with the shared constants, page default 1, limit default 20, cap 50 |
| list | `total` | `prisma.product.count` with the same `where` as the page and no `take` or `skip` |
| create | `businessId` | the resolved shop id |
| create | `currency` | request field, default `RUB` |
| create and edit | `quantity` bounds | `MAX_PRODUCT_QUANTITY`, the existing constant |
| create and edit | `isOutOfStock` | derived from the incoming `quantity` |
| publish | `publishedAt` | current server time, written only where it is null |
| publish | completeness verdict | the required fields of the shared DTO: name, description, quantity, price, category, currency, previewImage |
| edit | conflict verdict | the client supplied `updatedAt` compared with the stored `updatedAt` |
| publish, withdraw, edit | catalogue freshness | `invalidateLists()` plus `invalidateProducts([productId])` from the existing cache helpers; a create of a Draft needs neither, because it is not publicly reachable |
| any write | log line fields | the actor id, the product id, the shop id, the action name, and the diff of the incoming payload against the stored row |
| storefront | every string | `apps/customer/messages/en.json` and `ru.json` under a new `sellerProducts` namespace |
| storefront | the category and currency choices | the `ProductCategory` and `Currency` enums mirrored in `apps/customer/src/common/types/product.types.ts` |
| storefront | the list data and its refresh | `useSellerProducts` with the SWR key `["seller/products", { page, limit, search, state }]` |
| storefront | the writes and their refresh | `useCreateProduct`, `useUpdateProduct`, `useSellerProductState`, each revalidating the list key family with `mutate` |
| storefront | the header of the list read | the `__auth` cookie the browser already sends; the shop is never sent by the client |

**Key invariants**:

- `status` and `visibility` always move in the same statement; no write sets one without the other.
- The seller state label and the `state` filter come from the same three total rules, so no stored pair is unlabelled.
- A write body never carries `status`, `visibility`, `isOutOfStock`, `businessId` or `publishedAt`; those come from the server.
- `businessId` never changes after create.
- `isOutOfStock` is written only by the server, from `quantity`.
- `publishedAt` is written once, on the first publish, and never cleared.
- A seller request can only ever touch rows of the caller's own `businessId`.
- Server counters (`sales`, `views`, `stars`, `popularity`, `reviewCount`, `averageRating`) are not written by this feature.
- The public catalogue predicate `isDeleted = false AND visibility = Public AND status = Published` stays the single definition of reachable.

**Security model**:

- Read and write require a valid `__auth` session, an active account (`requireActiveAccount`) and a `Business` row owned by the session user.
- A foreign product answers `404 PRODUCT_NOT_FOUND`, never `403`, so the route leaks no existence information.
- No new public route is added; the public product reads stay `optionalAuth` and unchanged.
- Images are URLs typed by the seller, rendered by the buyer's browser, so the field stays a validated URL and no file is stored or served by this project.
- Every write is logged with the actor, which is the audit trail the deferred list asks for on access changes and the minimum for catalogue changes.
- Rate limiting is the existing global gateway limiter; no new limit is added.

**Configuration required**: none. No new environment variable, secret or third party credential.

**Critical test scenarios** (each maps to an acceptance criterion in Requirements):

- Happy path: a seller creates a product, sees it in the list as a Draft, edits the price, publishes it, and the public category read returns it, verifies **AC-1**, **AC-2**, **AC-5**, **AC-7**.
- Happy path: withdraw a published product, then the catalogue read misses it and the direct product read answers `404 PRODUCT_NOT_FOUND`, verifies **AC-9**.
- Failure case: a `PATCH` with a stale `updatedAt` answers `409 PRODUCT_CHANGED` and the stored row keeps its old price, verifies **AC-6**.
- Failure case: a write on a product of another shop answers the same `404` a missing id does, verifies **AC-12**.
- Failure case: withdrawing a Draft answers `409 PRODUCT_NOT_PUBLISHED`, and a repeated publish answers `200` with `publishedAt` unchanged, verifies **AC-10**, **AC-11**.
- Permission: an account with no shop answers `403 SELLER_NOT_ASSIGNED` on the list and on each write, and the page shows the refusal card, verifies **AC-13**.
- Boundary: an eleventh gallery URL and an invalid preview URL answer `400` naming the field, verifies **AC-15**.
- Boundary: a create with quantity 0 (not allowed at create) and a `PATCH` to quantity 0 flipping `isOutOfStock`, verifies **AC-14**.

## Build plan

Ordered as a Tracer Bullet: the migration and a thin end to end thread through the list read and create land first, so a seller sees a real row on a real page early; the state actions, the form and the copy thicken it afterwards.

1. [x] Add `updatedAt` and `publishedAt` to `Product` in the one schema, with a migration that backfills both from `createdAt`, then `pnpm db:generate`; satisfies **AC-1**, **AC-7**.
2. [x] Create the seller product module: the router mounted in the authenticated `/api` group, the shop resolution helper, and the paged list read with `search_query` and `state`; satisfies **AC-2**, **AC-3**, **AC-4**, **AC-13**.
3. [x] Move creation onto the new door with the shop id, the derived stock flag, the image rules, the stripped `isOutOfStock` and `visibility` fields and the `201` answer; retire `POST /api/products` and drop that mount from `app.ts`; rewrite the `createProduct` suite and the `validateDto` import; satisfies **AC-1**, **AC-14**, **AC-15**.
4. [x] Add the edit write as one atomic `updateMany` keyed on `id`, `businessId` and the client `updatedAt`, with the derived stock flag; satisfies **AC-5**, **AC-6**, **AC-15**.
5. [x] Add publish and withdraw with the whole pair write, the completeness check, the repeat rules, and the cache work (`invalidateLists()` plus `invalidateProducts` for publish, withdraw and edit); satisfies **AC-7**, **AC-8**, **AC-9**, **AC-10**, **AC-11**.
6. [x] Add the shared ownership refusal on every write and one structured log line per write; satisfies **AC-12**, **AC-18**.
7. [x] Storefront: the Products navigation entry and the `/seller/products` table with its loading, empty, failure, narrow and paging states; satisfies **AC-2**, **AC-3**, **AC-16**.
8. [x] Storefront: the `/seller/products/new` and `/seller/products/:productId/edit` pages, the form with per field errors, and the live preview card; satisfies **AC-1**, **AC-4**, **AC-5**, **AC-15**, **AC-17**.
9. [x] Storefront: the row menu with publish and withdraw, the withdraw confirmation dialog, the refusal handling, and the return to the list with search and page kept and `useSellerProducts` revalidated through the `mutate` family keys; satisfies **AC-7**, **AC-9**, **AC-11**, **AC-13**, **AC-17**.
10. [x] Both catalogues, the storefront and gateway suites, and `pnpm quality-gate`; satisfies **AC-16**, **AC-17**, remaining coverage on **AC-1** to **AC-18**.

## Consequences

**Positive**:

- A shop stops depending on the Excel seed or a hand written row, so a seller can open and run a shop alone.
- The three seller states are written as whole pairs, so the public predicate cannot read a half moved row.
- One create door and one ownership rule replace the loose `POST /api/products` behind a session check alone.
- `updatedAt` gives the list an honest sort and the edit a conflict check, both of which nothing in the product model could offer before.

**Negative / tradeoffs**:

- `discount` still changes nothing at checkout. A seller may believe a discount applies, and the screen has to say nothing about it, which is a real honesty gap recorded in Follow-up.
- Publishing on a 360 pixel screen means the table compresses to a stacked card layout, so the desktop table is not the whole screen design.
- The conflict check costs the client one field on every `PATCH` and one handling path on the form.
- Two additive columns and a backfill are still a migration on a table the catalogue reads on every page load.

**Neutral**:

- The public catalogue predicate is unchanged, so no read path moves.
- `ProductStatus.Discontinued` and `ProductVisibility.Private` gain their first writer.
- `POST /api/products` disappearing changes the API for any direct consumer outside this repository; the storefront never called it.
- The create answer moves from `200` to `201`, and the write body stops accepting `isOutOfStock` and `visibility`.
- The log volume grows by one line per catalogue write, which is the intended audit trail.

## Follow-up

- [ ] Decide a real discount rule, or remove the field: today it is stored and displayed as a number that checkout ignores.
- [ ] `Product.price` is a `Float` while every money value in the order flow is a `Prisma.Decimal`; converting the column needs its own decision and migration.
- [ ] `ProductProperty` is still not editable, and `ProductPropertyDto` is still unused. Properties need their own slice.
- [ ] A stale link to a withdrawn product answers the same `404` a missing one does, with no explanation. Decide whether a buyer facing "no longer available" page is worth a second public read, its own cache key and new copy.
- [ ] Retail search over `Product.name` uses `contains` with no index. Add a trigram index if the catalogue grows past a few thousand rows.
- [ ] The seller list has no sort control and no bulk actions; both were out of this slice on purpose.
- [ ] The staff and access audit table the deferred list asks for still does not exist; product writes log to stdout only.

## Rationale

Reasoning, the options weighed, and the current state inventory: see [rationale.md](rationale.md).
