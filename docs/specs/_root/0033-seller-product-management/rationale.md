# 0033. Seller product management: rationale

## Context

The seller area reads orders and nothing else. A shop's products today come from `packages/Astrum-db/prisma/seedFromExcel.ts` or from an operator editing rows: the only create route in the gateway is `POST /api/products`, mounted behind the session check alone, with no screen anywhere in the storefront reaching it. A seller who joins through the onboarding flow (spec 0008) ends up owning an empty shop with no way to fill it.

The product model already carries the fields a catalogue needs: name, description, quantity, price, discount, currency, category, images, preview image, and three state bearing columns, `status`, `visibility` and `isDeleted`. The public catalogue reads through a single predicate built from two of them, `visibility = Public AND status = Published AND isDeleted = false`. So the seller feature is less about new data than about giving the existing columns a seller facing writer, and about making sure that writer keeps the pair consistent.

Two forces shape the design. First, the gateway has one convention for a seller scoped surface: a route group inside the authenticated `/api` mount, a shop resolved from `Business.ownerUserId`, and coded refusals the storefront branches on. Second, the catalogue is served from a Redis cache with a lists epoch, so any write that a buyer should see must invalidate through the existing helpers rather than wait for a TTL.

The consequence of not deciding this is the state the repository sits in now: the seller feature cannot be used by a real shop without a developer, and the loose create route is a write path with no ownership rule and no screen.

> ⚠️ Premise note: two things in this feature rest on weaker ground than the rest, and both are recorded rather than papered over. The seller state machine rides on two independently writable enum columns, so nothing at the database level stops a future writer from setting one without the other; this spec makes the pair write one statement by convention and leaves a check constraint and a derived state column to a later decision. And `discount` is stored, editable and displayed while checkout charges `product.price` only, so a seller can set a discount that does nothing. The spec keeps that behaviour (changing it would alter money on a live path) and writes the gap into Follow-up, because a spec that silently keeps a misleading field is worse than one that names it.

## Options considered

### Option 1: Extend the existing product module and the public router

Add `PATCH`, the list read and the two state routes to `apps/api-astrum/src/modules/product`, mounted under `/api/products`, keeping public and seller paths in one router.

**Pros**:
- Product code stays in one folder; the existing `CreateProductDto`, service and cache helpers are reused without moving a file.
- One less module to register in `app.ts`.

**Cons**:
- The public mount is `optionalAuth`, so every seller route would need its own session and shop guards inside a router that otherwise serves guests, which is exactly the kind of mixed boundary the gateway avoids elsewhere.
- The seller ownership rule would live beside the catalogue reads, and a future public route could inherit it by accident.
- The route table stops reading as "public catalogue" for anyone scanning `app.ts`.

### Option 2: A dedicated seller product module with a new router (chosen)

A new `apps/api-astrum/src/modules/seller-product/` holding routes, controller, service and DTOs, mounted at `/api/seller/products` inside the existing authenticated `/api` group beside seller orders and onboarding. The three seller states are written as whole pairs of `status` and `visibility`, with two new timestamps.

**Pros**:
- The session, active account and shop guards apply at the mount, matching every other seller route in the project.
- Ownership is one helper used by all five routes, and a foreign row answers the same `404` a missing one does.
- Public reads stay untouched, so the catalogue cache path is not re reasoned.
- The state pair is written in one place, which is the cheapest available guard against a half moved row.

**Cons**:
- A new module, and `CreateProductDto` moves out of the product folder, so the old import paths change.
- Two additive columns and a backfill migration, where a no schema option existed.
- The public product module and the seller product module both talk to `Product`, so a later reader must know which one owns writes (this one).

### Option 3: A new publish state column with its own enum

Add `Product.publishState` and leave `status` and `visibility` as they are, so one column carries the seller state.

**Pros**:
- One field to read and write, and the seller state cannot drift.
- The public predicate would need one extra clause, but only once.

**Cons**:
- Three columns would then describe one thing, and the seed, the legacy rows and the seller flow would each have to agree about which one wins.
- The public predicate and every existing read would have to change in the same migration, widening the blast radius of what is otherwise an additive feature.
- `visibility` and `status` would keep their current meaning for seed rows and lose it for seller rows, which is the ambiguity this option set out to remove.

### Option on state storage inside Option 2

Two columns (chosen): Draft writes `Draft`/`Draft`, Published writes `Published`/`Public`, Withdrawn writes `Discontinued`/`Private`. The public predicate already needs both columns, so the row reads truthfully at every moment and `Discontinued` and `Private` gain their first writer. The runner up was `status` alone with `visibility` pinned to `Public`, which writes less but leaves a column that no longer means anything for seller products.

## Rationale

The deciding force is the gateway's own convention: a seller surface lives in the authenticated `/api` group with the shop resolved once, and the project already has three examples of that shape (seller orders, onboarding, staff). Option 1 would put the same rule inside an `optionalAuth` router, which is the one arrangement where a guest facing mount and an owner scoped write share a table. Option 3 is cleaner in isolation but pays for it by making three columns describe one state and by touching the public predicate, which every catalogue page reads; for a feature whose whole point is to stop depending on hand edited rows, widening the read path is the wrong trade.

Reusing the existing pair also means the catalogue stops showing a withdrawn product with no new query code: the predicate already enforces both columns, so a half written pair would fail closed (the product disappears) rather than leak. That failure direction is the safe one, and it is why the pair is written in one statement rather than as two independent updates.

Two timestamps are the only schema change because the screen needs an honest sort and the edit needs a conflict signal. `createdAt` cannot serve either: a product edited after three months would sort as the oldest. `publishedAt` answers a question a seller will ask (when did this go live) and is written once so a re publish does not rewrite history.

The route placement also settles the old `POST /api/products`: once the seller module owns creation, leaving the session only route in place would keep a second door with no ownership rule, and nothing in this repository calls it. Retiring it is a breaking change only for a direct API consumer outside the repository, which the spec records as a neutral consequence.

## Current state inventory

What this feature builds on, read from the repository on 2026-11-28.

| Thing | Where it is today | What this feature does with it |
|---|---|---|
| `Product` model | `packages/Astrum-db/prisma/schema.prisma` | adds `updatedAt` and `publishedAt`, writes no other column |
| Public catalogue predicate | `PUBLIC_PRODUCT_WHERE` in `modules/product/constants/product.constants.ts` | reused unchanged |
| `POST /api/products` | `modules/product/product.routes.ts`, `requireSession` and `requireActiveAccount` only | retired, creation moves to the seller module |
| `CreateProductDto` | `modules/product/dto/create-product.dto.ts` | moves to the seller module, gains the image cap and the gallery rule, drops `isOutOfStock` and `visibility`, and makes `currency` optional with default `RUB` |
| Create answer | `product.controller.ts` answers `200` | the new controller answers `201` |
| Tests bound to the old door | `product.service.spec.ts` create block, `validateDto.spec.ts` DTO import | rewritten against the seller module |
| `ProductPropertyDto` | same file | untouched, still unused |
| Shop resolution | `prisma.business.findUnique({ where: { ownerUserId } })` in `ProductService.createProduct` | extracted and reused by every seller route |
| Refusal codes | `PRODUCT_ERROR_CODES` in the product constants | extended with `PRODUCT_CHANGED`, `PRODUCT_NOT_PUBLISHED`, `PRODUCT_INCOMPLETE` |
| Cache invalidation | `invalidateLists()` and the product version key in `plugins/cache` | reused on every seller write |
| Pagination | `common/helpers/pagination.ts` with `DEFAULT_PAGE_SIZE` and `MAX_PAGE_SIZE` | reused for the product list |
| Structured logging | `common/helpers/logger.ts` | one line per seller write |
| Seller navigation | `apps/customer/src/features/layout/Navbar/index.tsx`, one entry for `/seller/orders` | gains a Products entry |
| Seller pages | `app/(content)/seller/orders/page.tsx`, `features/pages/SellerOrders` | a sibling `seller/products` route and feature folder |
| Client data layer | SWR hooks under `apps/customer/src/hooks/seller/` | new product hooks beside them |
| Form stack | `react-hook-form` with `@hookform/resolvers` and `zod` | the seller form uses what the checkout form already uses |
| UI primitives | shadcn components under `apps/customer/src/components/ui/` | table, form, input, select, textarea, dialog, alert dialog, dropdown menu, sonner |
| Copy | `apps/customer/messages/en.json` and `ru.json` | a new `sellerProducts` namespace in both |
| Money at checkout | `priceLines` in `modules/order/helpers/order-lines.helpers.ts` reads `product.price` only | unchanged; confirms `discount` has no effect at payment |
