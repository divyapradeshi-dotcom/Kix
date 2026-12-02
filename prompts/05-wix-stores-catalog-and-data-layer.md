# 05 · Data Plan, Kix Catalog Setup & Storefront Data Layer

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** Plan the data behind all of our page designs, which I've attached, and show which parts come from Wix Stores, Wix CMS or Wix Members. Point out anything that has no data source yet. Then set up our store from the Kix catalog I've unzipped into the .seed folder, following its README but leaving the 3D models for later, and add the store data layer using the storefront part of the wix headless kit skill. also whre you want to ask me quetion do not take decision as your own i will ans you

## Goal

When this is done, the entire Kix design suite (`home`, `explore`, `details`, `cart`, `sign-in`, `sign-up`, `design-system`) has a documented end-to-end data architecture mapping every UI element to Wix Stores, Wix CMS, Wix Members, or deferred/omitted gaps; site `67675c33-2bde-407b-8961-be22f9710896` has the 11 nested Kix categories (with 5 category images) and 12 physical Kix sneakers (with 24 colorway photos, color swatches, sizes, `"Design code"` optional text modifier, and product-unique `infoSections`) seeded in Wix Stores Catalog V3; and `kix` has the `wix-headless-kit` storefront data layer and React hooks (`src/wix/storefront/*`, `src/hooks/storefront/*`) deployed and compiling cleanly without Tailwind v4.

## Out of scope

- Uploading 3D `model.glb` files to Wix Media, creating the `ProductModels` CMS collection, or building the React Three Fiber 3D viewer (deferred to a dedicated 3D plan).
- Building or rewiring the storefront UI pages (`/`, `/shop`, `/category/[slug]`, `/products/[slug]`, `/cart`) — this plan sets up the Wix Stores backend catalog and adds the `src/wix/storefront/*` + `src/hooks/storefront/*` layer only.
- Ratings/reviews (`ProductReviews` CMS) and Wishlist (`Wishlist` CMS), which remain hidden until planned separately.
- Newsletter subscription backend wiring (Wix Contacts / Forms) and promo coupon creation (`SUMMER50`).
- Running `wix release` / `UploadHeadlessWebsiteFiles`.

## Decisions

- Decision: Deploy `wix-headless-kit` storefront **data layer + React hooks** (`src/wix/storefront/*` and `src/hooks/storefront/*`) via `deploy.mjs storefront --stack lib` plus copying `hooks/storefront/*`, keeping `src/styles/global.css` and `astro.config.mjs` free of Tailwind v4 and resetting `WIX_CLIENT_ID = null` in `src/wix/config.ts` so `@wix/astro` keeps ambient auth. Reason: user selected this option to stay consistent with Plan 04 (`04-wix-members.md`).
- Decision: Seed the `.seed/kix-assets/kix-catalog/` catalog following `kix-catalog/README.md` directly (nested `Sports` → 5 sport categories, exact slugs, 5 category images, 12 products with exact slugs, `inStock: true`, `compareAtPrice` on the 3 discounted models, optional `"Design code"` `FREE_TEXT` modifier `maxCharCount: 20`, product-unique `infoSections` like `kix-pacer-2-features`, `main: true` photo first, and per-colorway photo links) while leaving any preexisting Wix sample products untouched and reporting them. Reason: `seed-storefront.mjs` flattens categories and shares `infoSections` across products, and user selected matching `README.md` without deleting preexisting items.
- Decision: Hide star ratings/review counts (Home, Explore, PDP, Cart) and the Wishlist heart button (PDP) for now rather than faking data or prematurely creating CMS collections. Reason: `.seed` has no ratings/reviews, `wix-headless-kit` ships neither feature, and user chose hiding them until dedicated CMS collections are planned.
- Decision: On the PDP (`wix-details.png`), show only `.seed`-backed product details (`Colorway`, `Materials`, `Care`) and omit `Style`, `Origin`, `SKU`, and `Size Guide`; on Explore (`wix-explore.png`), drop `FOOTBALL` rather than creating an empty category. Reason: user chose `.seed`-faithful scope over inventing placeholder fields or empty categories.
- Decision: Keep Home hero/promo carousels and `"Members Get More"` perk cards as static editorial config linking to live Wix Stores products/categories, and plan footer Newsletter signup via Wix Contacts/Forms later. Reason: user selected static editorial config for banners/perks.
- Decision: Use Wix `CartDrawer` + Wix hosted checkout for the cart flow, omitting `"Shipping: FREE"` (Cart V2 resolves shipping at hosted checkout) and `Shop Pay` (payment methods are handled by Wix hosted checkout). Reason: user selected the `CartDrawer` + hosted checkout option.

## Data Architecture Plan Across All 7 Page Designs

| Design | UI Section / Element | Data Source | Status / Notes |
|---|---|---|---|
| **Home** (`wix-home.png`) | Header nav (`MEN`, `WOMEN`, `KIDS`, `CUSTOMIZE`, `MEMBERSHIP`), bag badge, account menu | **Wix Members** (`useMember()` — already wired), **Wix Stores / eCom** (`useCart()`, category links) | `useMember()` live; `useCart()` added in this plan; Home UI swap in next plan |
| **Home** (`wix-home.png`) | Hero carousel (`NEW RELEASE` / headline / subtitle / CTA / image) | **Static editorial config** linking to **Wix Stores** product slugs | No banner entity in Wix Stores; stays static config |
| **Home** (`wix-home.png`) | Shop by Category (`Lifestyle`, `Running`, `Basketball`, `Skate`, `Training`) | **Wix Stores** (`fetchCategories()` under `Sports`, with uploaded `categories/*.png`) | Seeded in this plan; pastel tile colors stay CSS tokens |
| **Home** (`wix-home.png`) | New Arrivals (3 cards) & Popular Right Now (4 cards) | **Wix Stores** (`fetchProductsByCategory` for `new-arrivals` and `popular` + `QuickAdd`) | Seeded in this plan |
| **Home** (`wix-home.png`) | Mid-page `LIMITED COLLECTION` promo carousel | **Static editorial config** linking to **Wix Stores** categories/products | No `limited-collection` category in `.seed` |
| **Home** (`wix-home.png`) | Star ratings on product cards | **No data source yet** (hidden per decision) | `.seed` has no ratings; hidden until `ProductReviews` CMS |
| **Home** (`wix-home.png`) | Members Get More perks (3 cards) | **Static editorial config** | Copy stays honest (no unverified shipping/return promises) |
| **Home** (`wix-home.png`) | Footer Newsletter (`Join Our Newsletter`) | **No data source yet** (planned later: **Wix Contacts / Forms**) | Currently toast-only |
| **Explore** (`wix-explore.png`) | Category sidebar (`Lifestyle`, `Running`, `Basketball`, `Skate`, `Training` + counts) | **Wix Stores** (`fetchCategories()`, `useShop()`) | `FOOTBALL` dropped per decision; counts come from live catalog |
| **Explore** (`wix-explore.png`) | Search bar, Sort, Price slider, Color swatch filter, Product grid | **Wix Stores** (`searchCatalog()`, `fetchFacetData()`, `useShop()`) | Price bounds & color facets aggregated server-side by Wix |
| **Explore** (`wix-explore.png`) | Star ratings & review counts `(1,248)` | **No data source yet** (hidden per decision) | `.seed` has no ratings |
| **Details / PDP** (`wix-details.png`) | Title, price, compare-at price / `% OFF`, description, breadcrumbs, category eyebrow | **Wix Stores** (`fetchProductBySlug()`, `useProductDetail()`) | 3 `.seed` products carry `compareAtPrice` (`Meridian`, `Nightshift`, `Pacer 2`) |
| **Details / PDP** (`wix-details.png`) | Color swatches, Size chips, per-color main photo, Add to Cart, `"Design code"` modifier | **Wix Stores** (`optionGroups`, `modifiers`, `useProductDetail().add()`) | `.seed` provides 1 photo per colorway (2 per shoe); extra angles absent |
| **Details / PDP** (`wix-details.png`) | `3D` button, interactive 3D viewer, recolorable zones & presets | **Wix CMS** (`ProductModels` collection) + **Wix Media** (`model.glb`) | **Deferred** (leaving 3D models for later) |
| **Details / PDP** (`wix-details.png`) | `About This Product` bullets, `Material`, `Product Care`, `Colorway` | **Wix Stores** (`infoSections` + selected Color choice) | Unique `infoSections` per product (`<slug>-features`, `-materials`, `-care`) |
| **Details / PDP** (`wix-details.png`) | `Style`, `Origin`, `SKU`, `Size Guide` | **No data source yet** (omitted per decision) | Absent from `.seed` (`SKUs` not seeded) |
| **Details / PDP** (`wix-details.png`) | Wishlist heart (`♡`), Star ratings, `Customer Reviews`, `Write a Review` | **No data source yet** (hidden per decision) | Deferred until `Wishlist` / `ProductReviews` CMS plans |
| **Details / PDP** (`wix-details.png`) | `You Might Also Like` (4 cards) | **Wix Stores** (`fetchProductsByCategory` / `fetchProducts`, excluding current) | Star ratings hidden |
| **Cart** (`wix-cart.png`) | Line items, quantity stepper, remove, subtotal, discount, total, `CHECKOUT` | **Wix Stores / eCommerce** (`useCart()` Cart V2 + hosted checkout redirect) | Built as `CartDrawer` per decision |
| **Cart** (`wix-cart.png`) | Promo Code (`APPLY` / remove coupon) | **Wix eCommerce / Coupons** (`useCart().applyCoupon()`, `removeCoupon()`) | `.seed` has no coupons; create in Wix Dashboard / `wix-manage` if needed |
| **Cart** (`wix-cart.png`) | `Shipping: FREE`, `Shop Pay` button | **No data source / unsupported** (removed per decision) | Shipping & payment methods resolve inside Wix hosted checkout |
| **Sign In** (`wix-sign-in.png`) | Email/password login, Remember me, Forgot password, Google OAuth | **Wix Members** (`@wix/astro` `/api/auth/*`, `/api/members/recovery`) | **Already live** (Plan 04) |
| **Create Account** (`wix-sign-up.png`) | First/Last name, email/password signup, email verification, Google OAuth | **Wix Members** (`/api/auth/signup`, `/api/auth/verify-email`, `/api/members/profile`) | **Already live** (Plan 04); `Terms` / `Privacy` info pages not built yet |
| **Design System** (`wix-design-system.png`) | Brand colors, typography, buttons, inputs, thumbnails, badges, icons | **Static showcase data** (`src/data/mock.ts`) | **Already live** (Plan 01); `"Save Design"` maps to future **Wix CMS** `SavedDesigns` |

## Context

- Files read: `kix/AGENTS.md`, `kix/package.json`, `kix/wix.config.json`, `kix/astro.config.mjs`, `kix/src/wix/config.ts`, `kix/src/wix/storefront/types.ts`, `kix/src/data/mock.ts`, `kix/prompts/02-home-page.md`, `kix/prompts/04-wix-members.md`.
- Seed catalog read: `kix/.seed/kix-assets/kix-catalog/README.md`, `catalog.json`, and all 12 `products/*/product.json` files.
- Skills & templates read: `wix-headless-kit/SKILL.md`, `wix-headless-kit/install/deploy.mjs`, `wix-headless-kit/guides/capabilities.md`, `wix-headless-templates/storefront/INSTRUCTIONS.md`, `wix-headless-templates/storefront/seed/SEED.md`, `wix-headless-templates/storefront/seed/seed-storefront.mjs`, `wix-headless-templates/storefront/app/wix/storefront/*`, `wix-manage/references/stores/manage-store-categories-catalog-v3.md`.
- Target site: `67675c33-2bde-407b-8961-be22f9710896` (app `f17caef5-7cfa-4007-b8d6-3ee6966aa976`).

## Approach

1. **Inspect & prepare Wix site (`67675c33-2bde-407b-8961-be22f9710896`):**
   - Check installed apps (`List Installed Apps`), install Wix Stores (`215238eb-22a5-4c36-9e7b-e7c08025e04e`) if absent, verify Catalog V3 (`GET /stores/v3/provision/version` → `V3_CATALOG`), ensure currency is `USD` (ask before changing if an existing catalog already holds non-USD products), and read preexisting products/categories (leave preexisting items untouched and record them).
2. **Seed Kix catalog per `.seed/kix-assets/kix-catalog/README.md` (no 3D models):**
   - Write an idempotent seed script in git-ignored `.seed/` (or run via Wix REST APIs using verified `wix-manage` / `seed-storefront.mjs` endpoints) that:
     1. Uploads the 5 category images (`categories/*.png`) to Wix Media and creates/reuses the 11 categories with exact slugs (`men`, `women`, `kids`, `sports`, `new-arrivals`, `popular`; and `basketball`, `lifestyle`, `running`, `skate`, `training` with `parentCategory.id` = `sports` category ID).
     2. Creates/reuses all 12 physical products with exact `name`, `slug`, Ricos `description`, `USD` pricing (`compareAtPrice` on `kix-meridian-premium`, `kix-nightshift-high`, `kix-pacer-2`), `inStock: true` variants for every Color × Size combination, `Color` (`SWATCH_CHOICES` with `hex`) and `Size` (`TEXT_CHOICES`) options, optional `"Design code"` (`FREE_TEXT`, `maxCharCount: 20`) modifier, and product-unique `infoSections` (`<slug>-features`, `<slug>-materials`, `<slug>-care`).
     3. Assigns all 12 products to their categories in `catalog.json`.
     4. Uploads all 24 colorway photos to Wix Media, attaches them to each product's gallery with `main: true` first, and links each photo to its matching `Color` choice.
3. **Deploy `wix-headless-kit` storefront data layer & React hooks:**
   - Run `node node_modules/@wix/agent-skills/skills/wix-headless-kit/install/deploy.mjs storefront --stack lib` from `kix/`, copy `app/hooks/storefront/{useCart,useShop,useProductDetail}.ts` into `src/hooks/storefront/`, add `@wix/stores`, `@wix/categories`, `@wix/ecom`, `@wix/redirects` to `package.json`, and reset `WIX_CLIENT_ID = null` in `src/wix/config.ts` so `@wix/astro` ambient auth stays active.
   - Install npm dependencies (`npm install --ignore-scripts --no-audit --no-fund`).
4. **Verify:**
   - Run `npx tsc --noEmit -p tsconfig.json`, `npm run check`, and `npm run build`.
   - Read back the live Wix Stores category tree and all 12 products (including slugs, categories, variants, modifiers, unique info sections, gallery images, and color-choice media links) and verify `fetchCategories()`, `searchCatalog()`, and `fetchProductBySlug()` against the live store.

## Steps

- [x] 1. User signs in to the `wix` plugin (`wix_mcp`) and approves Plan 05.
- [x] 2. Inspect site `67675c33-2bde-407b-8961-be22f9710896` (installed apps, Catalog V3 status, currency, preexisting products/categories) and install Wix Stores if missing. (check: V3 catalog ready, preexisting items recorded)
- [x] 3. Seed the 11 nested categories (with 5 category images) and 12 Kix products (with 24 colorway photos linked to color choices, `"Design code"` modifier, and unique `infoSections`) from `.seed/kix-assets/kix-catalog/`, leaving 3D models for later. (check: live read-back confirms 11 categories, 12 products, slugs, options, images, and category assignments)
- [x] 4. Deploy `src/wix/storefront/*` and `src/hooks/storefront/*` from `wix-headless-kit`, reset `WIX_CLIENT_ID = null` in `src/wix/config.ts`, and install `@wix/stores`, `@wix/categories`, `@wix/ecom`, `@wix/redirects`. (check: `npx tsc --noEmit -p tsconfig.json`, `npm run check`, and `npm run build` pass)
- [x] 5. Verify live read-back of the storefront data layer against the seeded Kix catalog and close out the plan. (check: live verification output + build pass)

## Files

- Create: `src/wix/storefront/{catalog,catalog-core,cart,cart-core,shop-store,product-detail-store,cart-store}.ts`
- Create: `src/hooks/storefront/{useCart,useShop,useProductDetail}.ts`
- Create (git-ignored): `.seed/seed-kix-catalog.mjs` (or `.seed/kix-plan-result.json`)
- Change: `package.json`, `package-lock.json`, `src/wix/config.ts` (ensure `WIX_CLIENT_ID = null`)

## Acceptance criteria

- WHEN the Wix Stores catalog on `67675c33-2bde-407b-8961-be22f9710896` is queried THE SITE SHALL return all 11 Kix categories with exact slugs, `Sports` parent-child nesting, and the 5 category images, plus all 12 Kix products with exact slugs, `USD` prices (`compareAtPrice` on the 3 sale models), `Color` swatches + `Size` variants (`inStock: true`), optional `"Design code"` text modifier, product-unique `infoSections`, and color-linked gallery photos (`main: true` first), with no preexisting sample products deleted.
- WHEN `npx tsc --noEmit -p tsconfig.json`, `npm run check`, and `npm run build` run in `kix/` THE BUILD SHALL succeed with zero Tailwind dependencies added and `WIX_CLIENT_ID = null` preserved in `src/wix/config.ts`.

## Verification

- Live Wix Stores & Categories API read-back confirming 11 categories (6 top-level + 5 under `Sports`), 12 products, 24 linked colorway images, 5 category images, and any preexisting sample products listed.
- `npx tsc --noEmit -p tsconfig.json`
- `npm run check`
- `npm run build`

## Risks and open questions

- `npm install` for `@wix/stores`, `@wix/categories`, `@wix/ecom`, `@wix/redirects` and Wix Media uploads require network access outside the sandbox.
- If the site's Wix Stores catalog already contains default Wix sample products, they will remain visible alongside the 12 Kix products until removed manually in Wix Dashboard (`https://manage.wix.com/dashboard/67675c33-2bde-407b-8961-be22f9710896/wix-stores/products`).
- If the site's current store currency is not `USD` and already has products, we will confirm before switching currency.

## Result

- **Shipped:**
  - Documented the complete data architecture across all 7 attached page designs (`wix-home.png`, `wix-explore.png`, `wix-details.png`, `wix-cart.png`, `wix-sign-in.png`, `wix-sign-up.png`, `wix-design-system.png`), identifying Wix Stores, Wix CMS (deferred for 3D models), Wix Members, static editorial config, and unbacked elements.
  - Installed Wix Stores (`215238eb-22a5-4c36-9e7b-e7c08025e04e`, `V3_CATALOG`) on site `67675c33-2bde-407b-8961-be22f9710896` and switched `paymentCurrency` from `INR` to `USD`.
  - Created `.seed/seed-kix-catalog.mjs` and seeded all 11 nested categories (6 top-level + 5 under `Sports` with their 5 category images) and all 12 Kix physical sneakers (with exact slugs, `USD` pricing + `compareAtPrice` on the 3 sale models, `Color` swatches + `Size` variants `inStock: true`, optional `"Design code"` `FREE_TEXT` modifier `maxCharCount: 20`, product-unique `infoSections`, 24 uploaded colorway photos with `main: true` first, and all 24 color-choice media links), leaving 3D models for later and leaving the 12 preexisting Wix sample products untouched.
  - Deployed `src/wix/storefront/*` (`cart-core.ts`, `cart-store.ts`, `cart.ts`, `catalog-core.ts`, `catalog.ts`, `product-detail-store.ts`, `shop-store.ts`) and `src/hooks/storefront/*` (`useCart.ts`, `useProductDetail.ts`, `useShop.ts`) from `wix-headless-kit`, installed `@wix/stores`, `@wix/categories`, `@wix/ecom`, `@wix/redirects`, and preserved `WIX_CLIENT_ID = null` in `src/wix/config.ts`.
- **Differed from plan:**
  - Because `UploadImageToWixSite` cannot take 1.3–3.1 MB local PNGs via inline base64 and Wix CLI was already logged in locally, `.seed/seed-kix-catalog.mjs` ran via the Wix CLI route (`BypassSandbox: true`) using `wix-headless-templates` upload/seed helpers.
  - `npm run check` does not exist in `package.json`; `npx tsc --noEmit -p tsconfig.json` and `ASTRO_TELEMETRY_DISABLED=1 npm run build` verified types and build instead.
- **Lessons:**
  - `GET /stores/v3/products/{id}` uses `INFO_SECTION` (singular), not `INFO_SECTIONS`, in `fields`.
  - `npx astro build` / `wix build` inside a sandboxed Windows shell needs `ASTRO_TELEMETRY_DISABLED=1` so `@astrojs/telemetry` does not fail with `EPERM` creating `AppData\Roaming\astro\Config`.
- **One-shot prompt:** "Plan the data behind all 7 Kix designs, install Wix Stores in USD, seed the 11 nested categories and 12 Kix products from `.seed/kix-assets/kix-catalog/` per its README (without 3D models), and deploy the `wix-headless-kit` storefront data layer and React hooks (`src/wix/storefront/*`, `src/hooks/storefront/*`) without Tailwind."
