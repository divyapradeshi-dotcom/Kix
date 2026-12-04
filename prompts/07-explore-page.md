# 07 · Explore (Shop) Page

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** @wix-explore.png  Build the explore page from the attached design using real Wix data from the storefront part of the wix headless kit skill.

Include the category list with counts, price and color filters, search and the product grid, and keep the chosen filters in the page address so a filtered view can be shared. if you have any quetion ask me i will ans you do not take desioion your own

## Goal

When this is done, `/shop` is the Kix Explore page: the site header, a "SNEAKER'S" rail listing the five real Wix Sports categories with live product counts, a PRICE range slider and COLOR swatches built from Wix facets, a search box scoped to the chosen category, and a 3-column product grid of the 12 live Kix sneakers (name + price, bag button opening the Quick-Add picker). Categories, price, color and search all filter server-side through `searchCatalog()` via the kit's `useShop()` store, and every selection is mirrored into the page address (`?category=&min=&max=&choice=&q=`) so a filtered view can be shared and reloaded. The page includes the same cart drawer and footer as home, matches the design at 1440px and 390px, and never shows ratings, mock products or non-sneaker sample products.

## Out of scope

- Building `/category/[slug]`, `/products/[slug]` or `/cart` pages. Product cards and (until those plans land) bag links point at the real routes; the rail does not link to category pages.
- Ratings/review counts, wishlist/heart, size filter, availability filter, and a sort control (the brief names price and color only; ratings and wishlist stay hidden per plan 05).
- 3D viewer/customizer, CMS model collections, catalog or seed changes, newsletter backend.
- New npm dependencies, new PostHog event names (only type unions are widened), and `wix release` (ask first).

## Decisions

- Decision: Page URL is `/shop` because the home page already routes CUSTOMIZE and every "View All" to `/shop` (plan 06), and the kit's shop page lives at `/shop`.
- Decision: The page opens on all Sports sneakers, not a preselected category. The rail lists the five real Sports children; the heading reads `12 SNEAKERS` until one is picked, then `N <CATEGORY> SNEAKERS`. Reason: user chose all-first; the design's preselected Lifestyle is the same layout with one row active.
- Decision: The rail lists only the five Sports children (Lifestyle, Running, Basketball, Skate, Training) with real counts; Football is absent because the catalog has no Football category/product (plan 05 decision). Reason: user choice + no invented or empty categories.
- Decision: Search is scoped to the selected category and applied on Enter or the black search button (not on every keystroke). Reason: user choice; also avoids a Wix request per keystroke.
- Decision: No sort control (Wix default order), exactly like the design; no availability or size filter. Reason: user choice + brief names price and color only.
- Decision: The page ends with the shared site footer. Reason: user choice; the design screenshot is cropped before it.
- Decision: "Load more" appears only when `hasMore` is true (page size 24; the catalog has 12 shoes today, so it stays hidden). Reason: user choice.
- Decision: Use the shipped `useShop()` / `createShopStore()` and `searchCatalog()` / `fetchFacetData()` / `fetchCategories()`; do not reimplement filtering or URL sync. The store already writes `sort/min/max/stock/q/choice/category` to the address and adopts it on load.
- Decision: Small additive extension to our copy of `shop-store.ts`: optional `initialFacets` and `initialPriceRange` seeds, so the SSR HTML renders the filled sidebar (no empty panel flash) while `start()` still revalidates the facets. No filtering rule changes. (The store replaces them with the freshly fetched facets.)
- Decision: Build our own filter panel with Kix primitives instead of the kit's shipped `FilterPanel.tsx`: it is not deployed in this project, styles from Tailwind theme tokens we don't define, and includes sort/availability controls the brief excludes. Our panel reproduces its contracts (price bounds from `priceRange`, one group per facet, pressed state from `selectedChoiceIds`, clear action) using `ColorDot`, `Button`, `Input`, tokens.
- Decision: The rail switches the listing live via `setActiveCategoryId` (the kit explicitly allows a live scope switch on `/shop`) and the store writes `?category=<id>`. Rail items are not links to `/category/[slug]` yet because those pages are separate future plans.
- Decision: Merge every Color-named swatch facet into ONE "COLOR" group by name, because options are created per product in the seed and Wix may return one facet id per product. If the live facets share a single Color id, choices are multi-select (OR); if each product has its own id, the group is single-select (a new pick replaces the old) because the store ANDs distinct facets and would otherwise return zero products. Verified against live facets in step 2 and recorded in the report.
- Decision: Tile pastel backgrounds for all 12 products come from the existing tile tokens (extend `HOME_TILE_BACKGROUNDS` to the remaining five slugs). This is presentation config, not product data; if a real photo's own background clashes at verification, change the mapping or render the photo unblended.
- Decision: The bag button reuses `QuickAddModal` from home (live `useProductDetail` + `useCart`), with the section union widened to include `shop`; add-to-cart and product clicks reuse the existing typed analytics events with the same widening.
- Decision: Active header nav is CUSTOMIZE (the nav item that opens `/shop`), not MEN as drawn, because the listing mixes men's, women's and kids' shoes. The active rail row is the real category state.
- Decision: Heading count is the live result count (`shop.total`) so it updates with category/search/price/color; rail counts are the categories' own product counts and do not change with filters.
- Decision: Layout `title`/`description` come from the page; add `og:title`, `og:description`, `og:type` to `Layout.astro` from the same props (sitewide, no new fields).
- Decision: Price slider labels are formatted in USD with `Intl.NumberFormat` from the numeric `priceRange` (the seeded store is USD; the DTO carries no currency code).

## Context

- Files read: `kix/AGENTS.md`; `src/pages/index.astro`; `src/layouts/Layout.astro`; `src/components/home/{HomeView,QuickAddModal}.tsx`; `src/components/ui/react/{SiteHeader,SiteFooter,ProductCard,ColorDot,Input,index}.ts`; `src/components/ui/react/index.ts`; `src/wix/storefront/{catalog,catalog-core,shop-store,types}.ts`; `src/hooks/storefront/useShop.ts`; `src/wix/{media,money}.ts`; `src/scripts/analytics.ts`; `src/styles/{global,site}.css`; `src/data/mock.ts`; `.seed/seed-result.json`, `.seed/kix-assets/kix-catalog/catalog.json`, `.seed/seed-kix-catalog.mjs`; `prompts/{02-home-page,05-wix-stores-catalog-and-data-layer,06-home-page-live-wix-data-and-analytics}.md`.
- Skills & docs read: `node_modules/@wix/agent-skills/skills/wix-headless-kit/SKILL.md`; `wix-headless-templates/storefront/INSTRUCTIONS.md` (useShop + shop-page skeleton + FilterPanel contract); `wix-headless-templates/shared/DESIGN.md`.
- Design reference: `prompt-assets/wix-explore.png` (1056×1402 canvas → ×1.364 for a 1440px desktop, so ~331px square tiles, ~240px rail, ~75px page title; all estimated values re-measured during verification).
- Earlier plans: 02 (home layout/primitives), 05 (data plan: ratings hidden, Football dropped, Explore uses searchCatalog/useShop), 06 (live home data, cart, Quick-Add, analytics).
- Live catalog: site `67675c33-2bde-407b-8961-be22f9710896`; 11 categories (5 under Sports), 12 Kix sneakers, USD, Color (swatch) + Size options, 24 colorway photos; 12 unrelated Wix sample products exist outside Sports and must never render.
- Resolved runtime: Astro 5.18.2, React 18.3.1, `@wix/astro` 2.39.x, `lucide-react` 1.85.0.

## Approach

1. **Page (`src/pages/shop.astro`, SSR).** Fetch `fetchCategories()`, find `Sports` by slug and its five children; `searchCatalog({ categoryId: sports.id, limit: 24 })` for the SSR seed; `fetchFacetData({ categoryId: sports.id })` for the sidebar; `fetchCategoryCounts(childIds)` when `productCount` is null. Everything in one guarded `try/catch`: on failure the island still mounts and renders its own error state (never truncate the response). Pass `initialProducts`, `initialCategories` (Sports children), `initialCategoryId: sports.id`, `initialFacets`, `initialPriceRange`, `sportsId`. Render `<ShopView client:load …>` inside `Layout` with the page title/description.
2. **Island (`src/components/shop/ShopView.tsx`).** `useShop({ initialProducts, initialCategories, initialCategoryId, pageSize: 24 })`, plus `useCart()` for the header bag/drawer and a `quickAdd` state. Compose `SiteHeader` (nav → real routes, active CUSTOMIZE, bag count) and `SiteFooter` (existing newsletter validation) exactly as `HomeView` does. Layout: `.shop-page` → header, `.shop-layout` grid (`rail | main`), footer. Main column: `<h1>` (count + `SNEAKERS`, uppercase), search form, grid of `ProductCard` with `priceLayout="inline"`, `showRating={false}`, `tileBg` from the map, `onSelect` → `/products/<slug>` (track + navigate), `onAddToBag` → Quick-Add. States: skeleton cards when `products === null`; current grid dimmed + `aria-busy` while `loading`; honest empty/no-results with a "Clear filters" action; error with `retry()`; "Load more" button only when `hasMore`.
3. **Rail (`ShopRail` inside `ShopView`).** "SNEAKER'S" label; one button per Sports child: uppercase label, `(count)`, `aria-pressed`, red 3px left bar + bold when active, gray otherwise. Clicking a row calls `setActiveCategoryId(id)`; clicking the active row again calls `setActiveCategoryId(null)` (back to all sneakers — no extra "All" row, per the user's choice). Mobile: horizontal scroll chips row.
4. **Filters (`src/components/shop/ShopFilters.tsx`).** "FILTER" heading, then PRICE (two numeric labels + dual-handle slider, bounds `priceRange`, step 1, commit on the native `change`, clamp low ≤ high, `setFilters({ ...filters, minPrice, maxPrice })`), then COLOR (merged swatch group from `facets.filter(isColor)` with `ColorDot`, `aria-label` = name + count, pressed state from `selectedChoiceIds`, tooltip via `title`), and a small "Clear" text button when `hasActiveFilters` (clears filters + facet choices, keeps category per store contract). Mobile: "Filters" toggle revealing the same panel above the grid (bottom sheet or inline; choose the simpler inline accordion).
5. **Price primitive (`src/components/ui/react/RangeSlider.tsx`).** Two overlaid native `<input type="range">` with one visual track, keyboard accessible, `aria-label`s. Thumb movement updates local state for the labels; the store is updated only on the native `change` event (per AGENTS' React-island gotcha), so dragging does not fire a request per step. Export from `ui/react/index.ts`. React-only (interactive surface; no Astro twin needed).
6. **URL state.** Rely on the store: `category` (id), `min`, `max`, `choice=kind:facetId:choiceId`, `q`; written with `replaceState` after each change, adopted on `start()`. Search submit calls `setFilters({ ...filters, search: value })`; clearing the box and submitting removes `q`. No custom URL code, except the page reading `Astro.url` only for SEO/title defaults (not for filtering).
7. **Colors.** Merge same-named swatch facets by name; keep a map choiceId → facetId for toggle semantics. Multi-select when every merged choice shares one facet id; single-select (toggle old off, toggle new on) otherwise. Selecting a color toggles `toggleChoice(choiceId)`. Counts come from the facet choices.
8. **Analytics.** Widen `product_clicked.section` and `add_to_cart_clicked.section` with `shop`, `add_to_cart_clicked.source` with `shop_quick_add_open | shop_quick_add_submit`, `category_clicked.source` with `shop_rail`; call `track(..., { immediate: true })` before navigation. No new events, no PII, no search text sent.
9. **Styles.** `global.css`: proposed tokens `--text-page-title: 4.5rem` (72px, estimate from the 1056 canvas), `--leading-page-title: 4.75rem`, and primitive styles used only by the shop (`.shop-rail`, `.shop-category`, `.shop-search`, `.shop-filter-*`, `.shop-range`, `.shop-grid`? No: sizes/grids belong in `site.css`; only color/type/radius/spacing-value styles and reusable primitives go in `global.css`). Concretely: tokens + `.shop-category` / `.shop-search-btn` visual states in `global.css`; layout (rail width, 3-column grid, gaps, stacking, breakpoints 1024/640) in `site.css` using `.shop-page`, `.shop-layout`, `.shop-main`, `.shop-grid`, `.shop-rail`, `.shop-filters`. Reuse `.home-container` width/padding and the product card tokens; no hardcoded hex values outside tokens.
10. **Images.** `ProductCard` already uses `imgAttrs` (responsive Wix URLs, lazy, alt = product name). Tile backgrounds from the extended map; placeholder box when `imageUrl` is empty.

## Steps

- [x] 1. Add `--text-page-title`/`--leading-page-title` to `global.css`, extend the tile-background map in `mock.ts` to all 12 slugs, and add `RangeSlider` to `ui/react` + `index.ts`. (check: `npx tsc --noEmit -p tsconfig.json`)
- [x] 2. Add optional `initialFacets`/`initialPriceRange` to `shop-store.ts`; verify live categories carry `productCount` (temporary SSR read or a dev page) and, only if null, add `fetchCategoryCounts(ids)` to `catalog.ts` using `countProducts` + `catalogFilter`; confirm live facet shape (one Color facet id vs per-product ids) and pick multi- vs single-select accordingly. (check: tsc passes; note the live facet/count shape in the plan Result)
- [x] 3. Create `src/pages/shop.astro` with the guarded SSR reads, SEO props, and island mount. (check: dev `/shop` view-source contains the 12 Kix names, prices, 5 category names and `static.wixstatic.com` URLs, and no sample products such as "Baseball Cap")
- [x] 4. Build `ShopView`, `ShopFilters` and the shop layout/styles (rail, search, H1, price, color, grid, states, load-more, mobile stacking). (check: `npx tsc --noEmit -p tsconfig.json` and `ASTRO_TELEMETRY_DISABLED=1 npm run build`)
- [x] 5. Wire Quick-Add (`QuickAddModal` section `shop`), cart drawer, header bag count, footer, analytics unions and tracking. (check: add a sneaker from `/shop` → drawer shows the line and the header count increments)
- [x] 6. Verify against the design at 1440×900 and 390×844 (screenshots), fix spacing/type/rail/grid differences, and check no horizontal overflow; test loading/empty/no-results/error states, URL sharing (reload a filtered URL), keyboard focus order and the price slider's native `change` commit. (check: screenshots + console clean + every state exercised)
- [x] 7. Close out: fill `## Result`, set `Status: done`, update the index, propose AGENTS edits, and ask about release. (check: plan + README updated; no release without approval)

## Files

- Create: `src/pages/shop.astro`
- Create: `src/components/shop/ShopView.tsx`
- Create: `src/components/shop/ShopFilters.tsx`
- Create: `src/components/ui/react/RangeSlider.tsx`
- Change: `src/components/ui/react/index.ts`
- Change: `src/styles/global.css` (page-title tokens + shop visual primitives)
- Change: `src/styles/site.css` (shop layout, grids, breakpoints)
- Change: `src/data/mock.ts` (tile backgrounds for the remaining 5 product slugs)
- Change: `src/wix/storefront/shop-store.ts` (optional initial facets/price range seeds)
- Change: `src/wix/storefront/catalog.ts` (only if `productCount` is null: new `fetchCategoryCounts`)
- Change: `src/components/home/QuickAddModal.tsx` (section union `shop`, source strings)
- Change: `src/scripts/analytics.ts` (section/source unions only)
- Change: `src/layouts/Layout.astro` (og:title/og:description/og:type from existing props)
- Change: `prompts/README.md`

## Acceptance criteria

- WHEN `/shop` loads THE SITE SHALL render the header, the "SNEAKER'S" rail with the five real Sports categories and their counts, a PRICE slider bounded by the live catalog prices, COLOR swatches from the live facets, the result-count heading and a search box.
- WHEN a category row is clicked THE SITE SHALL filter through Wix without a page reload, bold that row, update the heading count, and write `?category=<id>` to the address.
- WHEN price, color or search changes THE SITE SHALL query Wix across the whole Sports scope, update the grid, and write `min`/`max`/`choice`/`q` to the address.
- WHEN a shared or reloaded filtered URL opens THE SITE SHALL apply the same category, price, color and search selections and show the same results.
- WHEN filters match nothing THE SITE SHALL show an honest no-results state with a clear action, distinct from the loading and error states.
- WHEN Wix reads fail THE SITE SHALL show an error state with Retry instead of an empty or broken page.
- WHEN more than 24 products match THE SITE SHALL offer Load more and append without duplicates.
- WHEN the bag button on a tile is clicked THE SITE SHALL open the Kix Quick-Add picker and add the chosen variant to the live cart; the drawer and header count SHALL update.
- THE SITE SHALL NOT render star ratings, review counts, wishlist controls, a sort control, availability or size filters, mock products, or non-sneaker sample products on `/shop`.
- THE PAGE SHALL match the design at 1440px and 390px with no horizontal overflow and a single `h1`.

## Verification

- `npx tsc --noEmit -p tsconfig.json`; `ASTRO_TELEMETRY_DISABLED=1 npm run build`.
- Start `npm run dev` (port 4321) and open `/shop`; confirm in view-source: 12 Kix product names, USD prices, Wix image URLs, 5 categories, no sample products.
- Browser screenshots at 1440×900 and 390×844, compared with `prompt-assets/wix-explore.png`; list and fix every difference (rail width, title size, grid gaps, tile size, search box).
- Click each category, then a price range, then colors, then search; after each, confirm the grid and heading change and the address gains/removes the matching params. Reload the copied URL and confirm the same view (expect the kit's brief default-page paint before the client applies the URL).
- Test: 0-result search, clearing filters, Load more (hidden at 12), a failed read (simulate by blocking the network or an invalid scope), Quick-Add from a tile, cart quantity/remove.
- Keyboard: tab order through nav → rail → search → price → swatches → cards; `aria-pressed` on rail/swatches; slider labels announced.
- Report evidence: command output, screenshots, the shared URL used, the live facet/count shape, and the console being clean.

## Risks and open questions

- Color facet ids may be per product: if so the merged COLOR group is single-select; multi-select would return zero products because the store ANDs distinct facets. Verified in step 2.
- Category counts may be null on the seeded categories; fallback adds up to 5 count requests per SSR load (still under the 20-subrequest limit, run in parallel).
- Real counts (single digits) are much smaller than the design's 632; the layout must stay stable with 1–2 digit counts.
- Real product photos have their own studio backgrounds; pastel tiles may clash. The tile map is presentation, adjustable after the screenshot comparison.
- The design's sizes are estimated from a 1056px canvas; title, search and tile sizes are re-measured at 1440px during verification.
- A shared filtered link briefly shows the default first page before `useShop` adopts the URL and re-queries (shipped kit behavior). SSR-filtered HTML would need a custom server URL parser; not in this plan.
- `initialFacets`/`initialPriceRange` is a small addition to the kit's store copy; close-out records it for future kit merges.
- `/products/[slug]` is still unbuilt, so tile/card navigation 404s until its own plan; the rail does not link to `/category/[slug]` for the same reason.
- No release in this plan; the live site is unchanged until the user asks.

## Result

**Shipped.** `/shop` renders the Kix header (CUSTOMIZE active), the SNEAKER'S rail with the five live Sports categories and their counts, PRICE and COLOR from the live facets, the result-count heading, a search box, and the 12 live sneakers in a 3-column grid with inline price and a Quick-Add bag button. Category, price, color and search filter server-side through `useShop()` / `searchCatalog()` and are mirrored in the address (`category`, `min`, `max`, `choice`, `q`); a shared URL reproduces the same view after the kit's brief default paint. The page has loading/dimmed, empty/no-results, error/Retry and Load-more paths, the home footer and cart drawer, and Quick-Add adds to the live cart (drawer line, header badge and remove verified). Analytics reuses the typed catalog events with the `shop` section/source strings.

**Live data shape (step 2).** Sports `971c33e9-37c2-4b4b-823a-63ef86e4adc1` with 12 products; all five children carry `productCount` (Lifestyle 4, Running 2, Basketball 2, Skate 2, Training 2), so no `fetchCategoryCounts` fallback was added. Exactly one Color facet (`1d926bdc-e161-4690-85c8-5e1dea5bde4c`) with 24 choices and counts, so COLOR is one merged group with OR (multi-select) semantics; a Size facet exists and stays hidden. `priceRange` is `{ min: 69, max: 229 }` USD. The temporary `src/pages/api/diag.ts` used to capture this was deleted after the run.

**Differed from the plan.**
- The page title is `--text-page-title: 2.75rem` (44px), not the planned 4.5rem. The design's condensed display face is not in the installed font stack; measured in Helvetica, `4 LIFESTYLE SNEAKERS` is 594px at 44px (648px at 48px) and the 428px search box sits beside it in a 1056px main column. 44px is the largest size where every category heading stays on one line.
- The active rail marker is a 2px bar in the text color, per the design, not the plan's red 3px bar.
- A text search counts `products.length`, because Wix `countProducts` applies the structured filter but not free-text `q` (`shop.total` stayed 12 while the grid showed 1); the heading now says `1 SNEAKER` and handles the singular.
- Clicking the active rail row resets to the Sports scope (`sportsId`), not `null`: `setActiveCategoryId(null)` widened beyond the page's scope and left `?category=` in the address; it now returns to `12 SNEAKERS` with a clean URL.
- In the error state the heading is `SNEAKERS` (no false `0`) and the filter panel/toggle are hidden when no facet data remains, instead of a FILTER heading with nothing under it.
- Mobile: the rail is one horizontally scrolling chip row and product name/price stack in the 2-column grid.

**Verified.** `npx tsc --noEmit -p tsconfig.json` and `npm run build` pass; screenshots at 1440×900/1000 and 390×844/2200 compared with `wix-explore.png` with no horizontal overflow (`scrollWidth` 1425/390); category, price (`?min=100&max=229`, 10 products), color (`?choice=…`, 1 product), search (`?q=tempo`), Clear, shared-URL reload, 0-result search, Quick-Add → cart → remove, mobile filters toggle, and a blocked-network error → Retry → recovery were all exercised. Keyboard focus reaches the rail, slider (native labels) and cards; `aria-pressed` is on rail rows and swatches. Console errors are only the sitewide members probe 403 (`/members/v1/members/my`) and Wix's `AppId … Client 404` blob message, both reproduced unchanged on `/`.

**Not exercised.** Load more cannot be reached with today's 12 products (page size 24); it uses the kit's `hasMore`/`loadMore` and a loading Button. The skeleton is only reachable if the SSR seed fails while the client query succeeds; a successful SSR always paints products (the point of the `initialFacets`/`initialPriceRange` seeds). Analytics events were type-checked and wired, not inspected in PostHog.

**Lessons.**
- Test React islands only after hydration; the first category clicks fired before hydration and silently did nothing in dev.
- A long-running Astro dev server can serve stale Vite optimized deps (504) and fail island hydration after file changes; restart it before treating that as a code bug.
- The kit's store clears facets and `priceRange` when a query fails, so an error UI must not rely on them.
- The design file is 1055×1491 (the plan estimated 1056×1402); the scale is still ×1.365.

**One-pass prompt.** "Build /shop from wix-explore.png: live Wix Sports categories with counts, price/color filters, category-scoped search and URL-persisted filters, using the wix-headless-kit storefront layer and our Kix primitives."

