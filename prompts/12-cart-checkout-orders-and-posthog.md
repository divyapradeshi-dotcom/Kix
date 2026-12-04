# 12 · Cart Page, Hosted Checkout, Custom Design Codes, Past Orders & PostHog Order Event

Status: done

**Request:** Build the cart page from the attached design using wix's and send shoppers to wix's hosted checkout with a thank you page at the end . @[kix/.seed/kix-assets/prompt-assets/wix-cart.png] . Let shoppers add a customized shoe to the cart with its dsign code, using the wix manage skill to add a design code field to the products. show past orders on the account page, and use the wix app skill to add a backend event that sends every paid order to posthog with its revenue also if have any quetion ask i will ans you

## Goal

When this is done, shoppers can:
1. View and manage their bag on a dedicated `/cart` page matching the `wix-cart.png` layout (line items with pastel tiles, quantity steppers, remove, order summary, promo code box, and "You Might Also Like" recommendations) and click **Checkout** to go to Wix's hosted checkout, returning to a `/thank-you` confirmation page.
2. Add a 3D-customized shoe to the cart with an automatic or saved **Design Code** stored in a `Design Code` free-text modifier on each Wix Stores Catalog V3 product, so the code travels through cart, checkout, and the final order.
3. View their past Wix eCommerce orders (order number, date, payment/fulfillment status, total, and line items including any Design Code) on `/account`.
4. Have every paid Wix order automatically tracked in PostHog via a Wix App backend event extension (`orders.onOrderApproved` / paid status check) sending revenue, currency, order ID, item count, and design codes.

## Out of scope

- Replacing Wix's hosted checkout with a custom in-app payment form.
- Inventing Shop Pay / third-party express checkout buttons, fake "Free Shipping" / "Easy Returns" promises, or star ratings on recommendation cards.
- Running `wix release --version-type major` without explicit user confirmation after build/verification.

## Decisions

- **Decision:** Omit unbacked design elements from `wix-cart.png` (Shop Pay button, static "Free Shipping" / "Easy Returns" / "Secure Checkout" trust rows, and star ratings on "You Might Also Like" cards), and display `"Calculated at checkout"` for shipping in Order Summary. **Because** `AGENTS.md` forbids faking delivery promises, ratings, or payment methods without a live Wix data source, and `cart.ts` notes delivery resolves at checkout.
- **Decision:** Add an optional `FREE_TEXT` modifier named `"Design Code"` (key `design_code`) to Catalog V3 products via `wix-manage` REST API (`GET /stores/v3/products/{id}` + `PATCH /stores/v3/products/{id}` preserving `revision`, `options`, `variantsInfo`, and existing `modifiers`). **Because** making it optional keeps standard uncustomized shoe adds working while letting customized shoes pass `customTextFields: { [modifier.key]: designCode }`.
- **Decision:** When a shopper has customized 3D zones active on the product page, use the active saved design ID if saved, or generate a deterministic compact code (e.g., `KIX-<base36-or-hex-summary>` within `maxChars`) and pass it via `product-detail-store` `setModifier(key, code)` on add-to-cart. **Because** shoppers shouldn't be forced to save a design before adding to cart, while saved designs still carry their exact ID.
- **Decision:** Read past orders on `/account` via an authenticated server endpoint `GET /api/members/orders` that verifies the current member with `members.getCurrentMember()`, then calls `auth.elevate(orders.searchOrders)()` filtered by `buyerInfo.memberId` / `buyerInfo.contactId`. **Because** `orders.searchOrders` requires `ECOM.READ_ORDERS` (an elevated scope) and must never expose another member's orders.
- **Decision:** Implement the paid-order PostHog tracker as a Wix CLI Backend Event extension (`npm run generate -- --params '{"extensionType":"EVENT","folder":"order-paid-posthog"}'`) using `orders.onOrderApproved` (checking `paymentStatus === "PAID"` or approved paid order) and posting to PostHog's HTTP `/capture/` endpoint using `process.env.PUBLIC_POSTHOG_KEY` / `process.env.POSTHOG_HOST` (or `PUBLIC_POSTHOG_HOST`) without any PII. **Because** `wix-app` requires `npm run generate` for event extensions, and `AGENTS.md` requires asking before `wix release --version-type major`.

## Context

- Attached design: `kix/.seed/kix-assets/prompt-assets/wix-cart.png` (1440px desktop reference).
- Existing storefront & cart layer: `src/wix/storefront/cart.ts`, `src/wix/storefront/cart-core.ts`, `src/wix/storefront/cart-store.ts`, `src/hooks/storefront/useCart.ts`, `src/wix/storefront/product-detail-store.ts`, `src/wix/storefront/types.ts`.
- Existing UI & pages: `src/components/ui/react/CartPreviewDrawer.tsx`, `src/components/product/ProductView.tsx`, `src/components/account/AccountView.tsx`, `src/styles/global.css`, `src/styles/site.css`, `src/pages/api/members/profile.ts`.
- Skills & docs consulted: `wix-manage` (`references/stores/update-product-with-options.md`), `wix-app` (`references/BACKEND_EVENT.md`, `references/backend-event/COMMON-EVENTS.md`, `references/SECRETS.md`, `scripts/sdk-lookup.cjs` for `@wix/ecom` `orders`).
- Earlier plans: `04-wix-members.md`, `05-wix-stores-catalog-and-data-layer.md`, `09-product-page.md`, `11-3d-customizer.md`.

## Approach

- **Cart & Checkout (`/cart` + `/thank-you`):**
  - Create `src/pages/cart.astro` and `src/components/cart/CartView.tsx` using `useCart()` (`src/hooks/storefront/useCart.ts`) and `SiteHeader` / `SiteFooter`.
  - Match `wix-cart.png`: two-column desktop layout (`1fr` line items + `380px` sticky summary/promo sidebar) stacking cleanly at `390px`. Each line item shows pastel tile (`HOME_TILE_BACKGROUNDS` fallback), product name, description lines (size, color, and `Design Code` when present), `QuantityStepper`, `Remove` button, and price + struck compare-at price.
  - Order Summary shows `Subtotal (N items)`, `Shipping: Calculated at checkout`, `Discount` (when applied), `Total`, and full-width `Checkout` button calling `checkoutUrl()`.
  - Update `checkoutUrl()` in `src/wix/storefront/cart.ts` so `thankYouPageUrl` points to `${origin}/thank-you` (and `postFlowUrl` to `${origin}/cart` or `${origin}/`).
  - Create `src/pages/thank-you.astro` and `src/components/cart/ThankYouView.tsx` showing order confirmation copy, a link to `/account` (to view order status/history), and `Continue Shopping` (`/shop`).
  - Update `CartPreviewDrawer.tsx` and header bag navigation so shoppers can also open `/cart` directly (e.g., "View Full Cart" link in drawer, or bag icon option).
- **Design Code on Products & Add-to-Cart (`wix-manage` + `ProductView`):**
  - Write and run a one-time `.seed/add-design-code-modifier.mjs` script using `makeCtx` (from the existing seed helper) to inspect each Catalog V3 product (`GET /stores/v3/products/{id}`), and if it doesn't already have a `"Design Code"` `FREE_TEXT` modifier, `PATCH /stores/v3/products/{id}` to append an optional `FREE_TEXT` modifier (`name: "Design Code"`, `mandatory: false`, `freeTextSettings: { title: "Design Code", maxChars: 64 }`).
  - In `ProductView.tsx` + `customizer-utils.ts`, add `buildDesignCode(zones, zoneOrder, savedDesignId?)` so when `customActive` is true, `handleAdd()` sets the `"Design Code"` modifier value on `product-detail-store` before calling `d.add()`, passing `customTextFields` through to `addToCart`.
- **Past Orders on Account (`/account` + `/api/members/orders`):**
  - Add `src/pages/api/members/orders.ts` (`prerender = false`). It reads `members.getCurrentMember()`, returns `401` if unauthenticated, and queries `auth.elevate(orders.searchOrders)({ filter: { "buyerInfo.memberId": { $eq: id } }, sort: [{ fieldName: "_createdDate", order: "DESC" }], cursorPaging: { limit: 20 } })` (falling back to `buyerInfo.contactId` if needed), mapping safe order DTOs (order number, created date, status, paymentStatus, fulfillmentStatus, formatted total, and line items with product name, quantity, price, and description lines / design code).
  - Add an **Order History** section in `AccountView.tsx` with loading, empty, and error states.
- **Backend Event for Paid Orders (`wix-app`):**
  - Scaffold via `npm run generate -- --params '{"extensionType":"EVENT","folder":"order-paid-posthog"}'` inside `kix/`.
  - Implement `orders.onOrderApproved` (and guard on `paymentStatus === "PAID"` if present, logging/deduping by `orderId`) to POST a `order_completed` event to `${posthogHost}/capture/` with `api_key`, `distinct_id` (`buyerInfo.memberId || orderId` — never email/name), and `properties: { order_id, order_number, revenue, currency, item_count, design_codes }`.
  - Read PostHog key/host from `process.env.POSTHOG_API_KEY || process.env.PUBLIC_POSTHOG_KEY` and `process.env.PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com"`.
  - Add `checkout_started` and `thank_you_viewed` to `src/scripts/analytics.ts` `AnalyticsEventMap` for client-side funnel visibility.

## Steps

- [x] 1. Run `wix-manage` script `.seed/add-design-code-modifier.mjs` to add optional `Design Code` `FREE_TEXT` modifier to Catalog V3 products and verify with `Get Product` read-back (check: all products have `Design Code` modifier with `mandatory: false`).
- [x] 2. Wire `Design Code` generation and `setModifier` into `src/components/product/customizer-utils.ts` and `src/components/product/ProductView.tsx` so customized shoes pass `customTextFields` to `addToCart` (check: adding a customized shoe shows `Design Code: ...` in cart line `descriptionLines`).
- [x] 3. Update `checkoutUrl()` in `src/wix/storefront/cart.ts` to use `/thank-you` as `thankYouPageUrl`, and build `src/pages/cart.astro`, `src/components/cart/CartView.tsx`, `src/pages/thank-you.astro`, `src/components/cart/ThankYouView.tsx`, plus cart styles in `src/styles/site.css` and link from `CartPreviewDrawer.tsx` (check: `/cart` renders matching `wix-cart.png` at 1440px and 390px, checkout redirects to Wix hosted checkout, `/thank-you` renders).
- [x] 4. Add `src/pages/api/members/orders.ts` and the **Order History** section in `src/components/account/AccountView.tsx` (check: `/account` shows loading, empty, or past orders with design codes for signed-in members).
- [x] 5. Scaffold and implement the Wix Backend Event extension (`npm run generate -- --params '{"extensionType":"EVENT","folder":"order-paid-posthog"}'`) to send paid orders and revenue to PostHog (check: `npm run check` and `npm run build` pass).
- [x] 6. Visual & functional verification at 1440px and 390px, then ask user before running `wix release --version-type major` to activate the backend event.

## Files

- Create: `kix/.seed/add-design-code-modifier.mjs`
- Create: `kix/src/pages/cart.astro`
- Create: `kix/src/components/cart/CartView.tsx`
- Create: `kix/src/pages/thank-you.astro`
- Create: `kix/src/components/cart/ThankYouView.tsx`
- Create: `kix/src/pages/api/members/orders.ts`
- Create: `kix/src/backend/events/order-paid-posthog/event.ts` (via `npm run generate`)
- Change: `kix/src/wix/storefront/cart.ts`
- Change: `kix/src/components/product/customizer-utils.ts`
- Change: `kix/src/components/product/ProductView.tsx`
- Change: `kix/src/components/ui/react/CartPreviewDrawer.tsx`
- Change: `kix/src/components/account/AccountView.tsx`
- Change: `kix/src/scripts/analytics.ts`
- Change: `kix/src/styles/site.css`
- Change: `kix/src/extensions.ts` (auto-updated by `npm run generate`)

## Acceptance criteria

- WHEN a shopper visits `/cart`, THE SITE SHALL render their live Wix cart matching `wix-cart.png` layout with quantity controls, item removal, promo code apply/remove, order summary with `"Calculated at checkout"` shipping, a `Checkout` button, and "You Might Also Like" product cards.
- WHEN a shopper clicks `Checkout` on `/cart` or in the bag drawer, THE SITE SHALL create a Wix redirect session and navigate to Wix's hosted checkout configured with `thankYouPageUrl` set to `${origin}/thank-you`.
- WHEN a shopper customizes a shoe in 3D and clicks `Add to Cart`, THE SITE SHALL include the shoe's Design Code in the Wix `Design Code` `FREE_TEXT` modifier (`customTextFields`) so it appears on the cart line item, checkout, and order.
- WHEN a signed-in member visits `/account`, THE SITE SHALL fetch and display their past orders from Wix eCommerce with order number, date, status, total, and line items (including any Design Code).
- WHEN a Wix order is paid/approved on the live released app, THE BACKEND EVENT SHALL send an `order_completed` event to PostHog containing `revenue`, `currency`, `order_id`, and `design_codes` without PII.

## Verification

- `npm run check` and `npm run build` in `kix/` pass with 0 errors.
- Read-back check of Catalog V3 products confirms `Design Code` optional `FREE_TEXT` modifier is present.
- Browser check of `/cart` at `1440px` and `390px` (screenshots compared against `wix-cart.png`), `/thank-you`, and `/account` order history states.
- Confirm `npm run generate` registered `order-paid-posthog` in `src/extensions.ts` and `wix build` bundles it cleanly.

## Risks and open questions

- **Wix Major Release Required:** Per `AGENTS.md` and `wix-app`, the first Backend Event extension requires `wix release --version-type major` and Dev Center permission scope `SCOPE.DC-STORES.READ-ORDERS` before live webhooks fire. We will ask the user before running `wix release`.
- **Dev Server / Hosted Checkout:** Testing a real paid order end-to-end requires completing a test checkout on the released Wix site.

## Result

_To be filled at close-out._
