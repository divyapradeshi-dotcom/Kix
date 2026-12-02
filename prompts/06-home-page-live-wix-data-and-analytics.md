# 06 · Home Page Live Wix Data & PostHog Analytics

Status: approved

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** Switch the home page from placeholder data to real wix data, following our data plan and the storefront part of the wix headless kit skill. the page should still match the atteched design exaclty @[kix/prompt-assets/wix-home.png] track produt and promotion clicks with posthog insturction product analytics skills

## Goal

When this is done, `/` (`src/pages/index.astro` + `src/components/home/HomeView.tsx`) renders live Wix Stores categories, products, prices, and images from site `67675c33-2bde-407b-8961-be22f9710896` (with zero mock catalog fallback), supports adding optioned sneakers (`Color`, `Size`, optional `Design code`) directly to live Wix eCommerce Cart V2 via a Kix-styled Quick-Add picker and `useCart()` slide-over drawer, navigates to real storefront URLs (`/products/[slug]`, `/category/[slug]`, `/shop`, `/account`), preserves the exact `wix-home.png` visual layout at `1440px` and `390px`, and tracks non-PII product, promotion, category, and add-to-cart interactions through `src/scripts/analytics.ts`.

## Out of scope

- Building the destination `/shop`, `/category/[slug]`, `/products/[slug]`, or info pages (links navigate to those real routes, which will be built in their own plans).
- Star ratings / review counts (kept hidden per Plan 05).
- 3D `model.glb` viewer or `ProductModels` CMS collection (deferred).
- Newsletter submission backend wiring (`SiteFooter` keeps existing client validation/toast until its Wix Contacts/Forms plan).
- Installing new npm dependencies, modifying PostHog Data Warehouse settings, or running `wix release` without asking first.

## Decisions

- Decision: Update Hero and Limited Collection promo slides to point at real seeded Kix products/categories (`kix-court-1-retro`, `kix-strap-high-lx`, `kix-summit-high`, `kix-pacer-2`, `sports`, `lifestyle`, `skate`, `running`) and hydrate their visuals from live Wix Stores product/category images (passing static editorial eyebrows/headlines/subtitles/CTA copy from config, with local `/images/shoes/*` only as non-product fallback if a remote image fails). Reason: user chose live Wix Stores images + real targets over `/images/unsplash/*` placeholders.
- Decision: Clicking the bag icon (`kix-product-bag-btn`) on any Home product card opens a compact Quick-Add Color & Size picker (backed by `useProductDetail({ slug })` + Kix `ColorDot`, `SizeChip`, `Input`, `Button` primitives) that adds the resolved variant to live Wix Cart V2 via `useCart()` and opens the Cart drawer. Reason: all 12 seeded Kix sneakers have Color + Size options (`quickAddable === false`), and user selected the Quick-Add picker over auto-adding a default variant.
- Decision: Wire `HomeView`'s cart state and `CartPreviewDrawer` to `useCart()` (live Wix eCommerce Cart V2: line items, `descriptionLines`, `compareAtLinePrice`, quantity stepper, remove line, promo code apply/remove, buyer note, subtotal/discounts/taxes-or-checkout notice, total, and `checkout()` redirect to Wix hosted checkout), omitting `"Shipping: FREE"` and `Shop Pay` per Plan 05.
- Decision: Clicking product cards, category tiles, `View All`, nav links (`MEN`, `WOMEN`, `KIDS`, `CUSTOMIZE`, `MEMBERSHIP`), and hero/promo CTAs fires PostHog tracking (`immediate: true`) and navigates to real storefront URLs (`/products/<slug>`, `/category/<slug>`, `/shop`, `/account`). Reason: user selected real route navigation over toast placeholders.
- Decision: Add typed `product_clicked`, `promotion_clicked`, `category_clicked`, and `add_to_cart_clicked` events to `AnalyticsEventMap` in `src/scripts/analytics.ts`, sending zero PII (never sending `name`, `email`, or user-typed text). Reason: PostHog MCP/plugin is not connected in this client, and user selected all 4 events through the existing `analytics.ts` wrapper.

## Context

- Files read: `kix/AGENTS.md`, `kix/src/pages/index.astro`, `kix/src/layouts/Layout.astro`, `kix/src/components/home/HomeView.tsx`, `kix/src/components/ui/react/{ProductCard,CategoryCard,SiteHeader,SiteFooter,CartPreviewDrawer}.tsx`, `kix/src/styles/{global,site}.css`, `kix/src/data/mock.ts`, `kix/src/scripts/analytics.ts`, `kix/src/wix/media.ts`, `kix/src/wix/storefront/{catalog,catalog-core,cart,cart-store,types}.ts`, `kix/src/hooks/storefront/{useCart,useProductDetail}.ts`, `kix/.env.example`.
- Earlier plans built on: [02 · Home Page](./02-home-page.md), [04 · Wix Members](./04-wix-members.md), [05 · Data Plan, Kix Catalog Setup & Storefront Data Layer](./05-wix-stores-catalog-and-data-layer.md).
- Design reference: [wix-home.png](file:///c:/Users/divya/OneDrive/Desktop/Kix/kix/prompt-assets/wix-home.png).
- Live catalog note: Site `67675c33-2bde-407b-8961-be22f9710896` also contains 12 default Wix sample products outside `sports`/`new-arrivals`/`popular`. Querying `sports`, `new-arrivals`, `popular`, and `parentId === sports.id` ensures only the 12 Kix sneakers and 5 sport categories ever render on Home.

## Approach

1. **SSR Data Loading (`src/pages/index.astro`):**
   - Replace `mock.ts` catalog imports (`HOME_CATEGORIES`, `HOME_NEW_ARRALS`, `HOME_POPULAR_PRODUCTS`) with live calls to `fetchCategories()` and `fetchProductsByCategory()` in `src/wix/storefront/catalog.ts`.
   - Identify `sports`, `new-arrivals`, and `popular` categories by `slug`.
   - Derive the 5 **Shop by Category** tiles from `categories.filter(c => c.parentId === sportsCategory.id)`, sorted in design order (`lifestyle`, `running`, `basketball`, `skate`, `training`).
   - Fetch in parallel (`Promise.all` wrapped in `try/catch` so SSR never throws mid-stream):
     - `newArrivals = fetchProductsByCategory(newArrivalsCat.id, { limit: 3 })`
     - `popularProducts = fetchProductsByCategory(popularCat.id, { limit: 4 })`
     - `sportsProducts = fetchProductsByCategory(sportsCat.id, { limit: 24 })` (used to hydrate live `imageUrl` and prices/titles onto `HOME_HERO_SLIDES` and `HOME_PROMO_SLIDES` by `targetSlug`).
   - Pass `categories`, `newArrivals`, `popularProducts`, `heroSlides`, `promoSlides`, and a `fetchError` boolean to `<HomeView client:load ... />`.

2. **Editorial Slide & Static Config Cleanup (`src/data/mock.ts`):**
   - Keep `HOME_TILE_BACKGROUNDS`, `HOME_MEMBER_PERKS`, `HOME_FOOTER_COLUMNS`, `NAV_ITEMS`, and `EMPTY_CART` (renamed/aliased cleanly while preserving `/design-system` exports).
   - Update `HOME_HERO_SLIDES` and `HOME_PROMO_SLIDES` to target real seeded Kix slugs (`kix-court-1-retro`, `kix-strap-high-lx`, `kix-summit-high`, `kix-pacer-2` for Hero; `sports`, `lifestyle`, `skate`, `running` for Promo) without `/images/unsplash/*` product paths.

3. **Responsive Wix Images, Live Cart & Quick-Add Picker (`HomeView.tsx`, `ProductCard.tsx`, `CategoryCard.tsx`, `CartPreviewDrawer.tsx`, `QuickAddPickerModal.tsx`):**
   - Use `imgAttrs()` from `src/wix/media.ts` for Wix `ProductSummary` / `Category` images (with clean placeholder box when `imageUrl` is empty).
   - Replace local `useState<Cart>` in `HomeView.tsx` with `useCart()` (`src/hooks/storefront/useCart.ts`), passing `cart`, `busy`, `error`, `open`, `closeCart`, `updateQuantity`, `removeLine`, `applyCoupon`, `removeCoupon`, `setNote`, and `checkout` into `CartPreviewDrawer`.
   - Create `src/components/home/QuickAddModal.tsx` styled strictly with Kix design tokens (`--color-*`, `--radius-*`, `ColorDot`, `SizeChip`, `Input`, `Button`): opens on product card bag-button click, drives `useProductDetail({ slug })` (Color swatches swapping photo, Size chips, optional `"Design code"` modifier, `blockedReason`, `Add to Bag`), calls `d.add()`, fires `add_to_cart_clicked`, and transitions to the live `CartPreviewDrawer`.
   - Render honest empty/error states if `categories`, `newArrivals`, or `popularProducts` are empty or `fetchError` is true.
   - Route links:
     - Nav: `MEN` → `/category/men`, `WOMEN` → `/category/women`, `KIDS` → `/category/kids`, `CUSTOMIZE` → `/shop`, `MEMBERSHIP` → `/account`.
     - Category card → `/category/${category.slug}`; Product card → `/products/${product.slug}`; `View All` → `/shop` (or `/category/new-arrivals` / `/category/popular`); Hero CTA → `/products/${heroSlide.targetSlug}`; Promo CTA → `/category/${promoSlide.targetSlug}` (or `/shop` for `sports`).

4. **PostHog Analytics (`src/scripts/analytics.ts`, `HomeView.tsx`, `QuickAddModal.tsx`):**
   - Extend `AnalyticsEventMap` in `src/scripts/analytics.ts`:
     - `product_clicked`: `{ product_id: string; product_slug: string; section: 'new_arrivals' | 'popular' | 'hero'; position: number; price_label?: string; is_on_sale?: boolean }`
     - `promotion_clicked`: `{ promotion_id: string; promotion_type: 'hero' | 'limited_collection'; slide_index: number; target_slug: string; target_type: 'product' | 'category' }`
     - `category_clicked`: `{ category_id: string; category_slug: string; position: number; source: 'home_grid' | 'header_nav' | 'promo' }`
     - `add_to_cart_clicked`: `{ product_id: string; product_slug: string; section: 'new_arrivals' | 'popular'; source: 'home_quick_add_open' | 'home_quick_add_submit'; variant_id?: string }`
   - Use `track(..., { immediate: true })` before `window.location.href` navigation so `sendBeacon` delivers events reliably; verify zero PII keys (no `name`, `email`, or user-typed `Design code` value).

5. **Visual & Functional Verification:**
   - Check `npx tsc --noEmit -p tsconfig.json` and `ASTRO_TELEMETRY_DISABLED=1 npm run build`.
   - Launch dev server on `http://localhost:4321`, verify live Wix Stores data renders in HTML & DOM (all 5 categories, 3 New Arrivals, 4 Popular Right Now, USD prices, Wix Media images, zero sample products like `Baseball Cap`, zero mock `unsplash` URLs).
   - Test Quick-Add picker → real `addToCart` → `CartPreviewDrawer` line item + quantity update + remove.
   - Verify PostHog `track()` calls fire with expected event names and non-PII payloads on product, promotion, category, and add-to-cart clicks.
   - Capture screenshots at `1440x900` and `390x844` and compare side-by-side against `kix/prompt-assets/wix-home.png`, fixing any spacing/alignment regressions.

## Steps

- [ ] 1. Extend `AnalyticsEventMap` in `src/scripts/analytics.ts` with `product_clicked`, `promotion_clicked`, `category_clicked`, and `add_to_cart_clicked`. (check: `npx tsc --noEmit -p tsconfig.json`)
- [ ] 2. Update `src/pages/index.astro` and `src/data/mock.ts` to fetch live categories (`Sports` children), `New Arrivals`, `Popular`, and `Sports` hero/promo media from `src/wix/storefront/catalog.ts` with SSR error guards. (check: SSR HTML contains live Kix names and `static.wixstatic.com` URLs)
- [ ] 3. Create `src/components/home/QuickAddModal.tsx`, upgrade `CartPreviewDrawer.tsx` + `ProductCard.tsx` + `CategoryCard.tsx` for `imgAttrs()` and live `useCart()` Cart V2 state, and wire `HomeView.tsx` + `src/styles/global.css`/`site.css` (plus Analytics click tracking). (check: `npx tsc --noEmit -p tsconfig.json` and `ASTRO_TELEMETRY_DISABLED=1 npm run build`)
- [ ] 4. Verify live rendering, Quick-Add → Wix Cart V2 flow, PostHog click capture, zero horizontal overflow, and visual parity against `wix-home.png` at `1440x900` and `390x844`. (check: screenshots + live DOM/network checks)

## Files

- Create: `src/components/home/QuickAddModal.tsx`
- Change: `src/pages/index.astro`, `src/data/mock.ts`, `src/scripts/analytics.ts`, `src/components/home/HomeView.tsx`, `src/components/ui/react/ProductCard.tsx`, `src/components/ui/react/CategoryCard.tsx`, `src/components/ui/react/CartPreviewDrawer.tsx`, `src/components/ui/react/index.ts`, `src/styles/global.css`, `src/styles/site.css`

## Acceptance criteria

- WHEN `/` loads THE SITE SHALL render the 5 live Wix Stores sport categories (`Lifestyle`, `Running`, `Basketball`, `Skate`, `Training`), the 3 `New Arrivals` Kix shoes, and the 4 `Popular Right Now` Kix shoes from Wix Stores in `USD`, with no preexisting default Wix sample products or `mock.ts` product fallbacks.
- WHEN a visitor clicks a product card, hero/promo CTA, category tile, or bag button on `/` THE SITE SHALL fire the corresponding non-PII PostHog event via `track()` in `src/scripts/analytics.ts` and either navigate to the real route or open the Quick-Add picker / live `useCart()` drawer.
- WHEN a visitor selects Color & Size in the Home Quick-Add picker and submits THE SITE SHALL add the resolved variant to live Wix eCommerce Cart V2 and reflect the updated line item, subtotal, and checkout redirect in `CartPreviewDrawer`.
- WHEN `/` is compared at `1440px` and `390px` against `kix/prompt-assets/wix-home.png` THE LAYOUT SHALL match the reference hierarchy, spacing, typography, pastel tiles, and responsive stacking with zero horizontal overflow.

## Verification

- `npx tsc --noEmit -p tsconfig.json`
- `ASTRO_TELEMETRY_DISABLED=1 npm run build`
- Live dev server verification at `http://localhost:4321`:
  - `1440x900` and `390x844` screenshots compared against `wix-home.png`
  - DOM verification of live Wix Stores categories/products/images and zero `unsplash` or sample-product leakage
  - Interactive Quick-Add → Wix Cart V2 add/update/remove check
  - PostHog `track()` payload verification for product and promotion clicks (zero PII)

## Risks and open questions

- Destination pages (`/shop`, `/category/[slug]`, `/products/[slug]`) are not built yet, so clicking links from Home will route to unbuilt paths until their plans are built.
- PostHog MCP is not authorized/connected in this environment, so live PostHog dashboard event ingestion cannot be queried via MCP (only client-side `track()` / request capture can be verified locally).
- No Wix AI credits or `wix release` will be spent/run in this plan.

## Result

_Pending approval and execution._
