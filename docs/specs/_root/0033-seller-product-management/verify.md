# Verify: seller product management · spec 0033 · updated 2026-11-28
_Steps derived from spec 0033 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual

- Sign in as a confirmed seller and open `/seller/products` → a table with preview image, name, category, price, stock, state and actions; the navigation shows a Products entry beside Sales → AC-16
- Sign in as an account with no shop and open `/seller/products` → a refusal card with a link to `/seller/onboarding`, and every seller product call answers `403 SELLER_NOT_ASSIGNED` → AC-13
- Open `/seller/products/new` from the list → the URL keeps the current `page`, `search` and `state` → AC-17
- Create a product with name, description, quantity 2, price, category, currency, one preview URL and two gallery URLs → the answer is `201`, the row appears as Draft, `isOutOfStock` is false, `businessId` is the caller's shop → AC-1
- Type part of a name in the search field → the list narrows on a case insensitive match, the page resets to 1, and a search longer than 100 characters answers `400 PRODUCT_INVALID_QUERY` naming `search_query` → AC-3
- Pick each state tab (`All`, Draft, Published, Withdrawn) → the list shows only rows whose `status` and `visibility` pair maps to that state, and an unknown `state` value answers `400 PRODUCT_INVALID_QUERY` → AC-3
- Read the stored `updatedAt` of two products → the list orders newest `updatedAt` first, `id` desc breaks a tie → AC-2
- Check the page footer on a shop with more than 20 products → `total`, `page` and `limit` agree with the rows, an empty shop answers an empty page rather than an error → AC-2
- Open the edit page from a loaded row → every field is already filled with no second request for the product → AC-4
- Edit the price and save → the row shows the new price, `updatedAt` moves, and a placed order still shows its own stored price and product snapshot → AC-5
- Open the same product in two tabs, save in the first, then save the stale form in the second → `409 PRODUCT_CHANGED`, nothing is written, the first value stays → AC-6
- Publish a complete draft → state becomes Published, `publishedAt` is set once, and the catalogue, the category page and the search return it on the next read → AC-7
- Publish a seeded row whose `description` is null → `422 PRODUCT_INCOMPLETE` naming `description`, and the row keeps its state → AC-8
- Publish an already published product → `200`, no change, `publishedAt` unchanged → AC-11
- Withdraw a published product → state becomes Withdrawn; the catalogue, the category page and the search stop returning it; a direct product page answers `404 PRODUCT_NOT_FOUND`; a cart line and order history stay → AC-9
- Withdraw a draft → `409 PRODUCT_NOT_PUBLISHED` → AC-10
- Withdraw an already withdrawn product → `200`, no change → AC-11
- With a second seller account, write on the first seller's product id and on a missing id → both answer the same `404 PRODUCT_NOT_FOUND` body, and the row is untouched → AC-12
- Edit a product's quantity to 0 → `isOutOfStock` flips to true; the product may still publish and reads as out of stock on the catalogue; a `PATCH` that carries `isOutOfStock` is ignored for it → AC-14
- Submit an eleventh gallery URL or an invalid preview URL → `400` naming the field, and no file upload path exists → AC-15
- On a 360 pixel screen, the table becomes stacked cards; a loading shop shows the skeleton; a failed read shows the failure block with retry; an empty shop shows the empty card → AC-16
- Save a new or edited product with an invalid field → a per field error is shown, and the live preview card mirrors name, price, image and stock as you type → AC-17
- After a successful save, land back on `/seller/products` with the search text and page kept, and the list revalidated → AC-17
- Watch the gateway log during create, edit, publish and withdraw → one structured line per write with the actor id, product id, shop id, action and changed field names, never the whole body → AC-18

## Commands

- `pnpm db:generate` → Prisma client regenerated without error → AC-1, AC-7
- `pnpm --filter @astrum/db exec prisma migrate deploy` → reports no pending migration → AC-1
- `docker exec astrum-db psql -U greedyghoster -d astrum-db -c "SELECT column_name FROM information_schema.columns WHERE table_name='Product' AND column_name IN ('updatedAt','publishedAt');"` → both columns exist → AC-1
- `pnpm quality-gate` → exit 0 with the gateway and storefront suites green → AC-1 to AC-18
- `pnpm build` → exit 0 and the routes `/seller/products`, `/seller/products/new` and `/seller/products/[productId]/edit` are listed → AC-16, AC-17
- `curl -i http://localhost:3580/api/seller/products` → `401` with the session code, since the route sits behind `authenticateToken` → AC-13

## Acceptance-criteria coverage

- AC-1 … covered by create step and migration command · AC-2 … list ordering, total and empty shop steps · AC-3 … search and state tab steps · AC-4 … edit page prefill step · AC-5 … price edit step · AC-6 … two tab conflict step · AC-7 … publish step and cache freshness · AC-8 … incomplete publish step · AC-9 … withdraw step · AC-10 … withdraw draft step · AC-11 … repeated publish and withdraw steps · AC-12 … second seller step · AC-13 … no shop and unauthenticated command steps · AC-14 … quantity zero step · AC-15 … invalid image steps · AC-16 … 360 pixel and state steps · AC-17 … form, preview and return steps · AC-18 … log line step
