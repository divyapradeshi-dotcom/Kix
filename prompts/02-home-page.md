# 02 · Home Page

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** build the complete home page from the atttched desing, the whole landing page from the header and hero down to the footer, using only our design sysytem compenets. use placeholder data shaped like the store data types tha wix headless kit skills ships so we can swap in real wix data later. match the desing at deskstop and phone width, then release it also do not take desicon your own ask quetion whre you want . i wiill ans you

## Goal

When this is done, `/` renders the complete Kix landing page from the top navigation header and interactive hero carousel through Shop by Category, New Arrivals, the Limited Collection promo carousel, Popular Right Now, Members Get More, and the newsletter footer—built exclusively with Kix design system primitives (`src/components/ui/` and `src/components/ui/react/`) and design tokens (`src/styles/global.css`), backed by placeholder data shaped identically to the `wix-headless-kit` storefront DTOs (`ProductSummary`, `Category`, `Cart`, `CartLine`), verified at `1440px` and `390px`, and released live via `wix release`. The existing Interactive Design System Showcase moves to `/design-system`.

## Out of scope

- Real Wix Stores / Members / Cart backend calls, OAuth, or catalog seeding (home reads `src/data/mock.ts` shaped like `wix-headless-kit` DTOs for a 1:1 swap later).
- Building `/shop`, `/category/[slug]`, `/products/[slug]`, `/cart`, `/sign-in`, `/sign-up`, or `/customize` pages (unbuilt route links/CTAs show interactive toast/drawer feedback so nothing 404s).
- Live Three.js 3D viewer or PostHog analytics instrumentation.
- Adding new npm dependencies or spending Wix AI image credits.

## Decisions

- Decision: Put the new Home Page at `/` and move the existing `DesignSystemShowcase` to `/design-system` because the user selected `/` for the storefront landing page while keeping the design system accessible.
- Decision: Generate matching local sneaker product/category/hero/promo photos under `public/images/shoes/` via the local image generator tool (no Wix AI credits) because the user approved local image generation for the new Hero, Training category, Promo banner, and Popular shoes.
- Decision: Keep "Members Get More" with honest Kix member copy (no unverified shipping thresholds or return window promises) and omit unbacked star ratings on home product cards because `AGENTS.md` prohibits inventing ratings or delivery promises and the user selected this option.
- Decision: Make Hero & Promo carousels, header bag drawer/popover, mobile navigation menu, and footer newsletter validation interactive locally, and handle clicks on unbuilt routes (`/shop`, `/category/...`, `/products/...`, `/sign-in`, footer links) with clear interactive toast/drawer feedback so nothing 404s.
- Decision: Run `wix release --version-type minor` after `1440px` and `390px` visual checks and builds pass because the user requested and confirmed releasing the site live.
- Decision: Define `wix-headless-kit` storefront DTO interfaces (`ProductSummary`, `Category`, `Cart`, `CartLine`, `Availability`, `Breadcrumb`) directly in `src/wix/storefront/types.ts` (copied verbatim from `node_modules/@wix/agent-skills/skills/wix-headless-templates/storefront/app/wix/storefront/types.ts`) so swapping in the kit's live data layer later requires zero type changes.
- Decision: Keep `ProductCard` compatible with both `DesignSystemShowcase` (via `showRating` prop) and the Home Page (`ProductSummary` shape, optional inline price row for `New Arrivals`, no unbacked stars on Home).

## Context

- Files read: `kix/AGENTS.md`, `kix/prompts/01-design-system.md`, `kix/package.json`, `kix/tsconfig.json`, `kix/astro.config.mjs`, `kix/wix.config.json`, `kix/src/styles/global.css`, `kix/src/styles/site.css`, `kix/src/data/mock.ts`, `kix/src/pages/index.astro`, `kix/src/layouts/Layout.astro`, `kix/src/components/ui/react/*`, `kix/src/components/ui/*.astro`, `kix/src/components/design-system/DesignSystemShowcase.tsx`.
- Skills & templates read: `node_modules/@wix/agent-skills/skills/wix-headless-kit/SKILL.md`, `node_modules/@wix/agent-skills/skills/wix-headless-templates/storefront/INSTRUCTIONS.md`, `node_modules/@wix/agent-skills/skills/wix-headless-templates/storefront/app/wix/storefront/types.ts`.
- Design reference: user-attached home page design (`media_1796114871455_60c088ef.jpg`), measured against a `1440px` desktop canvas and adapted to `390px` phone width.
- Resolved runtime: Node `v26.14.0`, `astro@^5.8.0` (`5.18.2`), `react@18.3.1`, `@wix/astro@^2.39.0`, `lucide-react@^1.85.0`.

## Approach

### 1. Canvas Measurement & Design Tokens (`src/styles/global.css`)
Against a `1440px` desktop canvas (centered container `max-width: 1360px`, horizontal padding `48px` desktop / `16px` mobile):
- Keep all existing Plan 01 tokens intact for `/design-system`.
- Add proposed new tokens to `:root` in `src/styles/global.css` (no hardcoded hex values in page CSS):
  - `--color-home-bg: #FFFFFF;` (clean landing page background matching the Home design)
  - `--surface-promo: #D5C8C5;` (warm taupe backdrop for the Limited Collection promo banner)
  - `--surface-subtle: #F7F7F7;` (surface for Members Get More benefit cards and light footer tint)
  - `--tile-lavender: #D6DCF5;` (Training category tile and 3rd Popular Right Now card)
  - `--tile-lilac: #EAD6FA;` (4th Popular Right Now card)
  - `--tile-blush: #ECCEC3;` (3rd New Arrivals warm blush-peach tile)
- Add reusable primitive classes in `src/styles/global.css` for Home primitives:
  - `.kix-site-header` (full-width clean header bar with `.kix-brand-mark`, `.kix-nav-link`, bag count badge, and mobile drawer toggle)
  - `.kix-hero-card` & `.kix-promo-card` (rounded `12px` editorial split banners with `.kix-carousel-dots` / `.kix-carousel-dot` and circular prev/next `.kix-carousel-arrow` controls)
  - `.kix-category-card` (pastel square/4:3 tile + category label underneath)
  - `.kix-benefit-card` (subtle horizontal icon + title + subtitle row)
  - `.kix-site-footer` (4-column link + newsletter layout using `BrandMark`, `Input`, and dark `IconButton` submit + social buttons)

### 2. Wix Headless Kit DTO Shapes & Placeholder Data (`src/wix/storefront/types.ts`, `src/data/mock.ts`)
- Create `src/wix/storefront/types.ts` containing the exact `ProductSummary`, `Category`, `Cart`, `CartLine`, `CartAmount`, `Availability`, and `Breadcrumb` DTO interfaces from `wix-headless-templates/storefront/app/wix/storefront/types.ts`.
- Keep existing Design System showcase exports in `src/data/mock.ts` so `/design-system` keeps working unchanged, and add Home storefront mock data typed directly against `wix-headless-kit` DTOs:
  - `HOME_CATEGORIES: Category[]` — 5 top-level categories (`lifestyle`, `running`, `basketball`, `skate`, `training`) with local `/images/shoes/...` `imageUrl`.
  - `HOME_NEW_ARRIVALS: ProductSummary[]` — 3 products using Kix names (`Kix Apex 1 Retro`, `Kix Stride 1 High`, `Kix Stride High LV8`), formatted `"$229"` / `"$89"` / `"$279"` prices, `compareAtPrice: null`, `availability: "IN_STOCK"`, `quickAddable: true`.
  - `HOME_POPULAR_PRODUCTS: ProductSummary[]` — 4 products (`Kix Tanko High Pro`, `Kix Zoom Stefan Low`, `Kix Span II Premium`, `Kix Huarache Air`) with formatted prices, `availability: "IN_STOCK"`, `quickAddable: true`.
  - `HOME_TILE_BACKGROUNDS: Record<string, string>` — maps product/category IDs to CSS token variables (`var(--tile-sand)`, `var(--tile-mint)`, `var(--tile-peach)`, `var(--tile-pink)`, `var(--tile-lavender)`, `var(--tile-lilac)`, `var(--tile-blush)`).
  - `HOME_HERO_SLIDES` & `HOME_PROMO_SLIDES` — editorial slide arrays (referencing Kix products and local images) for the interactive Hero and Limited Collection carousels.
  - `HOME_MEMBER_PERKS` — 3 honest Kix member benefit items (e.g., `Member Delivery` / `Track orders and manage delivery options in your account`, `Saved Custom Builds` / `Keep your 3D colorways and sizes ready across visits`, `Early Drop Access` / `Preview limited Kix releases before general launch`).
  - `HOME_FOOTER_COLUMNS` & `HOME_SOCIAL_LINKS` — matching the 3 link columns (`Shop`, `Support`, `Company`) plus newsletter copy.

### 3. Design System UI Primitives (`src/components/ui/` & `src/components/ui/react/`)
Extend and compose only shared design system components (keeping Astro & React twins aligned):
- Update `src/components/ui/react/ProductCard.tsx`: support `ProductSummary` DTO props (`imageUrl`, formatted `price`, `compareAtPrice`, `ribbons`), optional `tileBg`, optional `priceLayout?: 'stacked' | 'inline'` (inline puts name left + price right for `New Arrivals` as in the screenshot; stacked matches `Popular Right Now`), and optional `rating?: number` (`showRating` false on Home so no unbacked stars render; `/design-system` keeps its existing `ProductCardDto` compatibility via a thin adapter or overloaded prop).
- Create shared primitives in `src/components/ui/react/` (and matching `.astro` twins where applicable) exported from `src/components/ui/react/index.ts`:
  - `SiteHeader.tsx` / `SiteHeader.astro` — uses `BrandMark`, `.kix-nav-link`, `ShoppingBag` + badge, `User`, and mobile `Menu`/`X` drawer at `<= 768px`.
  - `CategoryCard.tsx` / `CategoryCard.astro` — renders a `Category` DTO tile with pastel token background and label.
  - `BenefitCard.tsx` / `BenefitCard.astro` — renders a member perk card with Lucide icon (`Truck`, `RotateCcw`, `Lock`).
  - `SiteFooter.tsx` / `SiteFooter.astro` — uses `BrandMark`, `Input`, `IconButton` (with `ArrowRight`), and social `IconButton` links.
  - `CartPreviewDrawer.tsx` — compact slide-over bag drawer shaped around `Cart` & `CartLine` DTOs so clicking the bag button on any Home product card or the header bag icon updates `itemCount`, `subtotal`, and line quantities live.

### 4. Home Page Assembly & Responsive Rules (`src/styles/site.css`, `src/components/home/HomeView.tsx`, `src/pages/index.astro`, `src/pages/design-system.astro`)
- Move current `src/pages/index.astro` content to `src/pages/design-system.astro` (`title="Kix Design System"`).
- Build `src/components/home/HomeView.tsx` mounted on `src/pages/index.astro` with `client:load`, passing SSR-ready DTO props (`categories`, `newArrivals`, `popularProducts`) from `mock.ts` so swapping to Wix `fetchCategories()` / `fetchProducts()` later is a frontmatter swap.
- Responsive layout in `src/styles/site.css`:
  - **Desktop (`1440px`)**:
    - Header: single row (`68px` height), logo left, 5 nav links centered, bag & profile icons right.
    - Hero banner: 2-column split (`1fr 1.15fr`), `~460px` min-height, headline ~`52px` condensed uppercase, `Shop Now` button (`width: auto` / `min-width: 140px`), 4 pagination dots bottom-left, prev/next circular buttons bottom-right.
    - Shop by Category: 5-column grid (`repeat(5, minmax(0, 1fr))`), `16px` gap.
    - New Arrivals: 3-column grid (`repeat(3, minmax(0, 1fr))`), `20px` gap.
    - Promo Banner ("Limited Collection / Built For What's Next"): 2-column split (`1fr 1.1fr`), `~360px` min-height, `Explore` button, 4 dots bottom-right.
    - Popular Right Now: 4-column grid (`repeat(4, minmax(0, 1fr))`), `16px` gap.
    - Members Get More: 3-column grid (`repeat(3, minmax(0, 1fr))`), `16px` gap.
    - Footer: 5-track grid (`1.4fr 0.8fr 0.8fr 0.8fr 1.5fr`) with newsletter form (`Input` + square dark arrow `IconButton`) and 4 social buttons.
  - **Phone (`390px`)**:
    - Header: BrandMark left, Bag + User + Menu toggle right (`56px` height); tapping Menu opens a clean full-width nav drawer with `MEN`, `WOMEN`, `KIDS`, `CUSTOMIZE`, `MEMBERSHIP`.
    - Hero & Promo banners: stack vertically (text first or image neatly bounded above/below with zero clipping), dots & arrows cleanly aligned, full-width or compact CTA button, zero horizontal overflow.
    - Shop by Category: horizontal 2-column grid (or 2+2+1 / scrollable clean 2-col grid matching stacked phone hierarchy — 2 columns with `12px` gap).
    - New Arrivals: 1-column stack (or 2-col; 1-column preserves the larger featured New Arrivals feel cleanly).
    - Popular Right Now: 2-column grid (`repeat(2, minmax(0, 1fr))`), `12px` gap.
    - Members Get More: 1-column stack.
    - Footer: brand + copyright, 2-column / stacked link groups, newsletter form + social icons.

## Steps

- [x] 1. Create `src/wix/storefront/types.ts` with the `wix-headless-kit` storefront DTO interfaces and verify/reuse local studio sneaker images under `public/images/shoes/` (image-gen tool hit HTTP 429 quota `RESOURCE_EXHAUSTED`, so existing studio shoe assets `apex-retro.png`, `stride-high.png`, `zoom-tempo.png`, `span-pro.png`, `thumb-side.png`, and `thumb-3d.png` were mapped across Home sections). (check: `npx tsc --noEmit -p tsconfig.json` passes and all 14 `<img>` elements load with `naturalWidth > 0`)
- [x] 2. Add the proposed Home tokens (`--color-home-bg`, `--surface-promo`, `--surface-subtle`, `--tile-lavender`, `--tile-lilac`, `--tile-blush`) and reusable Home primitive styles to `src/styles/global.css`, plus Home responsive layout grids to `src/styles/site.css`. (check: `npx tsc --noEmit -p tsconfig.json`)
- [x] 3. Update `src/data/mock.ts` to export `Category[]` and `ProductSummary[]` shaped Home mock data (preserving existing Design System exports). (check: `npx tsc --noEmit -p tsconfig.json`)
- [x] 4. Extend `ProductCard` and create `SiteHeader`, `CategoryCard`, `BenefitCard`, `SiteFooter`, and `CartPreviewDrawer` in `src/components/ui/react/` (plus matching `.astro` twins in `src/components/ui/`), exported via `src/components/ui/react/index.ts`. (check: `npx tsc --noEmit -p tsconfig.json`)
- [x] 5. Build `src/components/home/HomeView.tsx`, mount it on `src/pages/index.astro`, and move `DesignSystemShowcase` to `src/pages/design-system.astro`. (check: `npx tsc --noEmit -p tsconfig.json` and `npm run build`)
- [x] 6. Verify `/` and `/design-system` in headless Chrome at `1440px` and `390px`, inspect screenshots side-by-side against the attached design, refine banner image edge blending, test interactive controls, and verify zero horizontal overflow. (check: screenshots at `1440x900` and `390x844` + `tsc` + `npm run build` pass)
- [x] 7. Run `npm run release -- --version-type minor --comment "Add Kix storefront home page"` and confirm the live URL. (check: `wix release` exited 0 and published `https://headless-gzsunsjyewk-divyapradeshi-140d.wix-site-host.com`)

## Files

- Create: `src/wix/storefront/types.ts`
- Create: `public/images/shoes/*.png` (local generated sneaker photos for Hero, Training, Promo, Popular Right Now)
- Create: `src/components/ui/react/SiteHeader.tsx`, `CategoryCard.tsx`, `BenefitCard.tsx`, `SiteFooter.tsx`, `CartPreviewDrawer.tsx`
- Create: `src/components/ui/SiteHeader.astro`, `CategoryCard.astro`, `BenefitCard.astro`, `SiteFooter.astro`
- Create: `src/components/home/HomeView.tsx`
- Create: `src/pages/design-system.astro`
- Change: `src/styles/global.css` (new tokens + primitive styles)
- Change: `src/styles/site.css` (Home desktop & phone layout grids)
- Change: `src/data/mock.ts` (add `wix-headless-kit` DTO-shaped Home data)
- Change: `src/components/ui/react/ProductCard.tsx`, `src/components/ui/react/index.ts`
- Change: `src/pages/index.astro` (render `HomeView` on `Layout`)

## Acceptance criteria

- WHEN `/` is loaded at `1440px` desktop width THE SITE SHALL render the complete landing page matching the attached design's hierarchy, spacing, pastel tiles, typography, and sections (Header, Hero Carousel, Shop by Category, New Arrivals, Limited Collection Promo Carousel, Popular Right Now, Members Get More, and Footer) using Kix branding, Kix product names, and honest member copy with no unbacked star ratings.
- WHEN `/` is loaded at `390px` phone width THE SITE SHALL stack and adapt every section cleanly with a working mobile nav menu and zero horizontal overflow.
- WHEN `/design-system` is loaded THE SITE SHALL continue to render the full Interactive Design System Showcase cleanly.
- WHEN any interactive element (Hero/Promo carousel arrows and dots, Product Card bag buttons, Cart drawer quantity/remove controls, Newsletter email form, Header nav/mobile menu, or CTA buttons) is used THE SITE SHALL update state cleanly with zero 404 errors or uncaught console errors.
- WHEN `npx tsc --noEmit -p tsconfig.json` and `npm run build` run THE SITE SHALL exit with code 0.
- WHEN `npm run release -- --version-type minor --comment "..."` runs THE SITE SHALL deploy cleanly to Wix hosting and return the live site URL.

## Verification

- `npx --prefix kix tsc --noEmit -p kix/tsconfig.json` (must exit 0)
- `npm --prefix kix run build` (must exit 0)
- Browser inspection on `http://localhost:4321/` and `/design-system`:
  - Screenshot at `1440x900` (full page & above-the-fold) compared against the attached design (`media_1796114871455_60c088ef.jpg`)
  - Screenshot at `390x844` verifying mobile header menu, responsive grids, and `scrollWidth <= innerWidth`
  - Interactive checks: carousel prev/next + dots, bag add + cart drawer open/quantity update, newsletter invalid/valid submit, mobile drawer toggle
- `npm --prefix kix run release -- --version-type minor --comment "Add Kix storefront home page"` (must exit 0 and return live URL)

## Risks and open questions

- `wix release` requires an authenticated Wix CLI session (`npx @wix/cli whoami`) and Node >= 24.18.0 (verified `v26.14.0` is active); if the Wix CLI is not logged in inside this shell, the user may need to complete device login or approve running outside the sandbox.
- Note: `kix/package.json` does not define a `"check"` script; TypeScript verification uses `npx tsc --noEmit -p tsconfig.json` (per `wix-headless-kit`, `astro check` is not pre-installed).

## Result

- Shipped the full Kix Home Page at `/` (and moved the Interactive Design System Showcase to `/design-system`) using only shared UI primitives (`SiteHeader`, `CategoryCard`, `ProductCard`, `BenefitCard`, `SiteFooter`, `CartPreviewDrawer`, `Button`, `IconButton`, `Input`, `BrandMark`, `QuantityStepper`) and CSS tokens in `src/styles/global.css`.
- Typed Home placeholder data in `src/data/mock.ts` against the exact `wix-headless-kit` DTO interfaces copied to `src/wix/storefront/types.ts` (`Category`, `ProductSummary`, `Cart`, `CartLine`), verified at `1440x900` and `390x844` in headless Chrome, and published live via `wix release` to `https://headless-gzsunsjyewk-divyapradeshi-140d.wix-site-host.com`.
- Differs from plan in two places: (1) local image generation hit an HTTP 429 quota limit (`RESOURCE_EXHAUSTED`), so existing studio sneaker images in `public/images/shoes/` were reused across sections with `mix-blend-mode: multiply` and radial mask edge feathering; (2) `lucide-react@1.85.0` omits brand social icons, so `Camera`, `Share2`, `Play`, and `Globe` were used in the footer social row.
- Lessons learned: CSS `z-index` on `.kix-banner-media` isolates `mix-blend-mode: multiply` from the parent gradient backdrop; removing `z-index` and applying radial `mask-image` on a square `<img>` box eliminates visible image borders on studio banners.
- One-shot prompt: "Build the Kix Home Page at `/` from the attached design using only `src/components/ui/` primitives and `global.css` tokens, move the Design System Showcase to `/design-system`, type `mock.ts` with `wix-headless-kit` storefront DTOs, reuse existing `public/images/shoes/` assets if image-gen quota is unavailable, verify `1440px` and `390px`, and release via `wix release`."
