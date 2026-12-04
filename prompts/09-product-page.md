# 09 · Product Page (PDP)

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "build the product page from the attached design using real wix data from the storefront part of the wix headless kit skill. include the photo gallery , color and size pickers, add to cart the details sections and the shows the 3D button and the 3D view thumbnail but keep them disabled fro now. alos where you have quetion ask me i will ans you"

Attached design: `prompt-assets/wix-details.png` (866 × 1815).

> Plan 08 was written against a different copy of this project (`SiteLayout`, `/category/[slug]`, `ProductCard.astro`). This plan ports its useful design analysis and decisions onto this repo's architecture and supersedes it for this page. `08-product.md` is left untouched.

## Goal

A shopper who clicks any sneaker card lands on `/products/<slug>` and sees that Kix shoe from Wix Stores. They can page through its real photos, open one full screen, pick a color (the photo follows) and a size, and add that exact variant to the live Wix cart; the bag drawer opens and a short inline note confirms it. Below the buy area the page shows honest store information, the Wix description with the "Features" list, the product details we actually have, a size range, shipping/returns guidance, and up to four related sneakers. The 3D button, 3D View thumbnail and wishlist heart are visible but disabled. An unknown slug answers a real 404.

## Out of scope

- Reviews, ratings, star rows, "Write a Review". No source.
- Working 3D view and wishlist. Both render disabled (user's choice).
- Quantity stepper and subscriptions/modifiers: the catalog has none; the kit's default of 1 pair per add is used.
- Size Guide and Learn More links: those pages don't exist.
- Computed "16% OFF" badge: Wix ribbons are empty and parsing formatted prices is locale-fragile; the struck compare-at price carries the sale.
- Release. Verification stays local.

## Decisions

- **Repo-fit plan first (user).** Build on `Layout.astro`, page islands (`HomeView`/`ShopView` pattern), the kit data layer, and our React primitives.
- **After Add to Cart (user): inline note + bag drawer.** On a successful `add()`, show "Added to your bag." under the button and open the existing `CartPreviewDrawer` (the cart store already sets `open: true`; calling `openCart()` makes it explicit).
- **Reviews and wishlist (user):** no reviews or stars anywhere. The heart is focusable, `aria-disabled="true"`, named "Wishlist coming soon", and does nothing.
- **Recommendations (user):** include "You Might Also Like" (≤ 4), same sport child first, then the same gender, excluding the current shoe; hidden when empty. "View All" opens that sport on `/shop`.
- **3D (request):** a white pill bottom-centre on the main photo and a last "3D View" tile in the thumbnail rail. Both are focusable, `aria-disabled="true"`, named "3D view, coming soon", and do nothing.
- **Nothing is pre-selected (kit rule).** The label reads "Color" / "Size" until a pick, then "Color: <name>" / "Size: <name>". `blockedReason` ("Choose Size") shows under the button until the variant is addable.
- **One island for the whole page.** `ProductView.tsx` (`client:load`) owns header, top section, all lower sections, related cards, footer, cart drawer and toast, like `ShopView`. This keeps one cart store, one `useProductDetail`, and reuses `ProductCard`/`QuickAddModal` without Astro/React twins.
- **Buy controls are ours, on the kit store.** Render `d.optionGroups`, call `d.selectOption`, gate on `d.canAdd`, call `d.add()`. The kit's `OptionPicker` doesn't match the design.
- **Add button stays black while blocked.** `disabled` is reserved for `d.adding`; when `!d.canAdd` the button carries `aria-disabled="true"` and the click is a no-op. This avoids the gray disabled fill the design doesn't show.
- **Policy copy is neutral, no numbers, no links.** This is design content with no data source:
  - Truck: "Shipping" / "Calculated at checkout"
  - RotateCcw: "Returns" / "According to our store policy"
  - Lock: "Secure Checkout" / "Hosted by Wix"
  - Fit & Sizing: "Available in sizes {first} to {last}." (real Size choices); hidden when there is no Size option.
  - Shipping & Returns: "Shipping is calculated at checkout. Returns follow our store policy."
- **Product Details only shows rows with data.** Colorway (selected color, else all color choices joined with " · "), Material (Materials section, plain text), Product Care (Care section, plain text), plus one row per other info section. Style/SKU and Origin are dropped: every variant's `sku` is null (checked on four products) and Origin has no source.
- **Main photo is square.** Every Wix photo is 1024 × 1024; the design's portrait frame would crop the shoe. Thumbnails keep a 0.92 tile ratio with `object-fit: cover` (≈ 4% crop).
- **Description split.** `descriptionHtml` is `<p>` blocks. The first renders under the price; the rest render in About This Product. Merchant HTML renders as HTML, per the kit contract (Wix rich text allows only `p`, `br`, `strong`, `em`).
- **Feature list.** The "Features" info section, one item per `<p>`, as plain text. Every row uses one `Check` icon rather than icons guessed from the words.
- **Related cards use a new `wide` card variant.** The design's recommendation photos are landscape (≈ 1.41) with the bag tile; `ProductCard` gets an optional `variant?: 'grid' | 'wide'` that only changes the media ratio. Clicking opens the PDP; the bag opens the existing `QuickAddModal` with `section="related"`.
- **Also fix the remaining `/category/*` 404s.** MEN/WOMEN/KIDS in the header and footer of Home, Shop and PDP, and the home promo CTAs, point at `/shop?category=<id>` using ids fetched on the server. Product tiles now resolve because this page exists.
- **Analytics.** Add `product_viewed` (once per load) and widen `add_to_cart_clicked` / `product_clicked` for the product page and related cards. No personal data.

## Context

- Skills: `wix-headless-kit` storefront (PDP rules: gallery, option groups, `canAdd`, `blockedReason`, `add()`), read in the earlier plan; the installed kit code is the source of truth.
- Code read: `src/wix/storefront/product-detail-store.ts`, `src/hooks/storefront/useProductDetail.ts`, `src/wix/storefront/types.ts`, `src/wix/storefront/catalog.ts`, `src/wix/media.ts`, `src/components/home/QuickAddModal.tsx`, `src/components/shop/ShopView.tsx`, `src/components/ui/react/{Button,ColorDot,SizeChip,ProductCard,SiteHeader,SiteFooter,CartPreviewDrawer}.tsx`, `src/layouts/Layout.astro`, `src/pages/{index,shop}.astro`, `src/scripts/analytics.ts`, `src/styles/{global,site}.css`, `src/data/mock.ts`.
- Live data (probed with `/api/product-diag`, a temporary route deleted in step 1): 12 Sports sneakers; 2 photos each (1024²); Options Color (2) + Size (10, 7 for Mini Court); 20 variants (14 for Mini Court); all `sku` null; `compareAtPrice` "$220.00" on Nightshift High; ribbons empty; info sections Features/Materials/Care; main category All Products.
- Builds on 07 (shop route, URL-scoped filters, `QuickAddModal`, tile tones), 06 (`track()`), 05 (catalog layer).

## The design

Canvas 866px wide, read as a 1440px page (×1.663). Values below are estimates at 1440, tuned in the screenshot loop.

- **Header** shared, 68px, MEN active. **Container** max 1440px, 48px side padding, 28px top.
- **Top grid:** thumbnail rail ≈ 116px · main photo flexible (≈ 680px square) · buy column ≈ 460px; 44px column gaps.
- **Rail:** 6 tiles in the design; we render the 2 real photos + the disabled 3D tile. ≈ 116 × 126px (0.92), 12px apart, 6px radius, `object-fit: cover`, 2px black border on the active tile.
- **Main photo:** 6px radius, product image's own light background, `object-fit: contain`; expand button (Maximize) top-right ≈ 40px; prev/next round white ≈ 48px, vertically centered, hidden for one photo; disabled 3D pill bottom-centre (≈ 116 × 48px, white, pill radius, Rotate3d + "3D").
- **Buy column:** eyebrow "Men's Shoe" 14px; name 44px display uppercase, weight 800, line-height 1.05; price 40px weight 700, compare 20px struck gray; description 16px/1.6 gray; labels 14px weight 700; swatches 44px round with 14px gaps and the existing 2px ring on the active one; size grid 5 columns, 10px gaps, 48px pills; Add to Cart 56px black with a bag icon, heart 56 × 56 white outlined beside it; blocked/status line 13px.
- **Perk strip** (43px under the photo): 3 equal cards, 16px gaps, 24px padding, `--surface-subtle`, 28px outline icon, 14px title, 13px gray line.
- **Dividers:** 1px `--color-border`, 48px above/below each lower section.
- **About This Product:** two columns (≈ 55/45) split by a 1px vertical rule; heading 32px; paragraph 16px/1.6 gray; right column one `Check` + text per feature, 16px gray, 20px apart.
- **Product Details:** left heading + 2-column table (label ≈ 30%, value 70%, 14px, 1px row borders); right "Fit & Sizing" and "Shipping & Returns", each with a 28px icon, 20px heading, 14px gray copy.
- **Customer Reviews:** omitted.
- **You Might Also Like:** heading 32px + "View All" right; 4 cards, 24px gaps, landscape media (1.41), name 11px uppercase, price 13.5px, no stars.
- **Footer** shared.

## Approach

**Data flow.**

```
src/pages/products/[slug].astro   (SSR, output: "server")
  allSettled: fetchProductBySlug(slug) · fetchCategories()
  null product  → 404 page (status 404, logged)
  pick sport child / gender from product.categoryIds
  allSettled: fetchProductsByCategory(sportId, 5) · fetchProductsByCategory(genderId, 5)
  merge sport first, dedupe, drop current, take 4
  pure helpers in src/components/product/product-content.ts:
    splitDescription, stripHtml, featureItems, infoText, sizeRange
  nav helper in src/data/nav.ts: buildNavHrefs (shared with Home and Shop)
  <Layout title description image>
    <ProductView client:load
      product eyebrow summaryHtml aboutHtml features material care sizeRange
      related relatedViewAllHref navHrefs />
  </Layout>

ProductView
  useProductDetail({ initial: product })
  useCart()                         → header count, drawer
  gallery state: activeIndex · photoOverride · lightbox
  render: SiteHeader | top grid | perk strip | About | Details | Related | SiteFooter
          CartPreviewDrawer · QuickAddModal (related) · toast
```

**Owners.** Catalog/photos/variants/prices/categories: Wix Stores via the kit. Add: Wix eCommerce via `cart-store`. Rendering: our primitives. Analytics: PostHog via `track()`.

**Gallery sync.** `main = photoOverride ?? d.imageUrl ?? gallery[activeIndex]`. A thumbnail/arrow sets `photoOverride`; when `d.imageUrl` changes to a value whose `mediaKey()` matches a gallery item, an effect clears the override and selects that index, so a color pick moves the photo and every photo stays reachable.

**New tokens (`:root`).** `--text-pdp-price: 2.5rem` (40px), `--leading-pdp-price: 2.75rem`, `--text-pdp-compare: 1.25rem`, `--text-pdp-eyebrow: 0.875rem`, `--color-scrim: rgb(17 17 17 / 80%)`. Everything else reuses existing tokens (`--text-page-title`, `--text-h2`, `--text-body`, `--radius-sm`, `--color-border`, `--color-text-secondary`, `--surface-subtle`, `--tile-*`).

**Analytics additions.**

```
product_viewed: { product_id; product_slug; price_label; is_on_sale }
product_clicked.section: + "related"
add_to_cart_clicked.section: + "product" | "related"
add_to_cart_clicked.source: + "product_page_submit"
                              | "related_quick_add_open" | "related_quick_add_submit"
```

**Nav hrefs.** `buildNavHrefs(categories)` returns `{ MEN, WOMEN, KIDS }` → `/shop?category=<id>` (or `/shop` when absent). Passed to Home, Shop and the PDP; footer handlers use the same map.

## Steps

- [x] 1. Delete the temporary `src/pages/api/product-diag.ts`; restart the dev server so the new route is picked up. (check: `/api/product-diag` is 404, `/shop` still 200)
- [x] 2. Add the `product_viewed` event and widen the product/add unions in `analytics.ts`; extend `QuickAddModal`'s `section` to `related`. (check: `npx tsc --noEmit`)
- [x] 3. Add `src/components/product/product-content.ts` with pure helpers (split/strip/features/info text/size range) and `src/data/nav.ts` for nav hrefs. (check: type-check; sanity output via the page)
- [x] 4. Add `src/pages/products/[slug].astro`: SSR product + categories + related, 404 status and page, Layout props. (check: `/products/kix-nightshift-high` 200; `/products/nope` 404)
- [x] 5. Add `ProductView.tsx` shell: header, top grid, buy column, add/status, perk strip, sections, related, footer, drawer, toast. (check: page renders all sections)
- [x] 6. Add the gallery subcomponent: rail, main frame, arrows, expand `<dialog>` lightbox, 3D pill + 3D tile. (check: thumbs/arrows switch photos; Escape closes)
- [x] 7. Add `variant="wide"` to `ProductCard` and wire related cards (select → PDP, bag → QuickAdd `related`). (check: card grid is landscape, bag opens the picker)
- [x] 8. Add PDP tokens/primitives to `global.css` and layout/breakpoints to `site.css` (desktop 3-column top; ≤ 1023px stacked gallery + info; ≤ 767px one column, thumbnails row, buy row in flow, 2-column related). (check: no horizontal overflow at 1440/390)
- [x] 9. Extend `Layout.astro` with optional `image`/`type` for `og:image`; product page passes its own. (check: meta tags in view-source)
- [x] 10. Fix the remaining `/category/*` links: pass `navHrefs` to HomeView and ShopView, use it in header/footer handlers, keep home promo CTAs on `/shop?category=<id>`. (check: MEN/WOMEN/KIDS open a filtered `/shop`, no 404)
- [x] 11. Run `npx tsc --noEmit -p tsconfig.json` and `npm run build`. (check: both pass)
- [x] 12. Verify at 1440 × 900 and 390 × 844: color pick changes photo, size enables Add, add opens the drawer, count updates, 3D/heart are inert, lightbox works, related navigates, no console errors beyond the known members 403 / Wix app 404. Screenshot both widths and list differences from the design. (check: evidence in the report)

## Files

- Create: `src/pages/products/[slug].astro`, `src/components/product/ProductView.tsx`, `src/components/product/ProductGallery.tsx`, `src/components/product/product-content.ts`, `src/data/nav.ts`, `prompts/09-product-page.md`.
- Change: `src/components/ui/react/ProductCard.tsx`, `src/components/home/QuickAddModal.tsx`, `src/components/home/HomeView.tsx`, `src/components/shop/ShopView.tsx`, `src/pages/index.astro`, `src/pages/shop.astro`, `src/layouts/Layout.astro`, `src/scripts/analytics.ts`, `src/styles/global.css`, `src/styles/site.css`, `prompts/README.md`.
- Delete: `src/pages/api/product-diag.ts` (temporary diagnostic).

## Acceptance criteria

- WHEN a shopper opens `/products/<slug>` THE SITE SHALL show the real Wix name, price, compare-at price, photos, colorways and sizes.
- WHEN they pick a color THE SITE SHALL show that colorway's linked photo and label with the chosen name.
- WHEN a size and color are chosen THE SITE SHALL enable Add to Cart for the resolved in-stock variant.
- WHEN the add succeeds THE SITE SHALL show "Added to your bag.", open the bag drawer, and update the header count.
- WHEN the shopper clicks the 3D pill, 3D thumbnail or heart THE SITE SHALL do nothing and expose a coming-soon name.
- WHEN a slug is unknown or its read fails THE SITE SHALL answer HTTP 404 and offer "See all sneakers".
- WHEN the page loads THE SITE SHALL send one `product_viewed` event with no personal data.
- WHEN the viewport is 390px THE SITE SHALL stack in the order photo → name/price → color/size → add → description, with no horizontal overflow.
- WHEN MEN/WOMEN/KIDS is clicked on Home, Shop or the PDP THE SITE SHALL open `/shop?category=<id>`, not a 404.

## Verification

- `npx tsc --noEmit -p tsconfig.json` and `npm run build` (paste output).
- Open `/products/kix-nightshift-high` at 1440 × 900: screenshot; check title, "$189.00" / "$220.00", 2 thumbnails + 3D tile, 2 swatches, 10 sizes, add flow.
- Open the same URL at 390 × 844 with device emulation: screenshot; check the stacked order, add row in flow under the size grid, and no horizontal scroll.
- Click Lifestyle on the home grid, then a card → PDP; complete color + size → add → drawer shows the line; remove it.
- Open `/products/not-a-shoe`: expect 404 and the fallback page.
- Check the console for errors; only the known sitewide members 403 and Wix `AppId … Client 404` are acceptable.

## Risks and open questions

- `fetchProductBySlug` swallows read failures into `null`, so an outage also answers 404. Same accepted trade-off as the category page.
- The design's 6-thumbnail rail becomes 3 tiles because the catalog has 2 photos per shoe. This is a data difference, not a missing feature.
- The design's 16% OFF badge is replaced by the struck compare-at price (ribbons are empty).
- The site has no returns/size-guide page; the policy copy is intentionally neutral.
- Dev-server restart may be required after the new route lands.

## Result

Built on the kit data layer. `/products/<slug>` renders the live Wix name, price/compare price, gallery, color and size groups; a color pick swaps to that variant's linked photo; Add to Cart opens the bag drawer and confirms inline; the 3D pill, 3D tile and heart are inert; related cards open PDPs and their bag buttons open the `related` QuickAdd; MEN/WOMEN/KIDS no longer hit `/category/*`.

Deviations from the plan:
- **Nav helper location:** `buildNavHrefs` lives in `src/data/nav.ts`, not in `product-content.ts`, because Home and Shop also need it. Its `NavHrefs` also carries `NEW_ARRIVALS` / `POPULAR`, so the two Home "View All" rows (still `/category/*`) now open the matching `/shop` category too. Approach and Files updated above.
- **Mobile buy row is not sticky.** Pinned to the viewport it overlapped the content below the size grid; the mobile page now keeps it in flow directly under the sizes. Step 8 and Verification updated.
- **"Lifestyle" is not the sport child for Nightshift High.** The shoe sits in Basketball, so "View All" points at `/shop?category=700cd130…`; the sport list only contained the current shoe, so the gender list supplied all four recommendations (`Kix Summit High`, `Kix Sandlot Suede`, `Kix Pacer 2`, `Kix Drill TR`). This is the intended fallback.
- **Remaining design differences are data or decisions:** 6 thumbnails → 2 photos + 3D tile; 5 swatches → 2; 3-line description → 1 line; reviews/ratings, the 16% OFF badge, Size Guide and Learn More links are out of scope; the perk copy is neutral. Product Details shows 3 rows (Colorway, Material, Product Care) because every variant SKU is null and Origin has no source.

Verification:
- `npx tsc --noEmit -p tsconfig.json` → no output (pass).
- `npm run build` → `Complete!` (server + client built; only the pre-existing >500 kB chunk warning and Node built-in externalization warnings).
- `/api/product-diag` → 404, `/shop` → 200, `/products/kix-nightshift-high` → 200, `/products/not-a-shoe` → 404 with "This sneaker doesn't exist." + "See all sneakers".
- 1440 × 900: content width 1407, no horizontal overflow; 647 px square frame; 2 gallery thumbs + 3D tile; 2 swatches; 10 size pills; 4 related cards. Screenshot: `%TEMP%\opencode\pdp-final-1440.png`.
- 390 × 844: content width 375, no horizontal overflow; order is photo → thumbnails → name/price → color → size → add/status → description. Screenshot: `%TEMP%\opencode\pdp-final-390.png`.
- Color pick → `Color: Black / Crimson` and the linked photo; size pick → `aria-disabled` removed; add → "Added to your bag.", drawer with 1 line at $189.00, header badge 1; remove → badge gone. 3D pill/tile/heart → no navigation, `aria-disabled="true"`, "3D view, coming soon" / "Wishlist coming soon". Lightbox opens with the current photo and closes by button and Escape. Arrows and thumbnail clicks switch photos.
- Related card → `/products/kix-summit-high`; related bag → QuickAdd with Color + Size → toast "Added Kix Summit High to bag"; View All → basketball on `/shop`. MEN on the PDP → 6 men's sneakers; WOMEN on Home → 5 women's sneakers; footer Men → 6; Home New Arrivals / Popular View All → 3 / 4 sneakers.
- OG: `og:type=product` and the product image are present.
- Console: only the known members 403 and Wix `AppId … Client 404`, plus local-dev `frog.wix.com` connection-refused telemetry.

Lessons:
- `QuickAddModal` re-reads the product by slug, so it works from summary cards on any page; only the `section` prop had to be widened.
- `ProductCard`'s root click and nested bag button (with `stopPropagation`) needed no change beyond the `wide` media ratio.
- The PDP needs a dev-server restart after the route lands; without it URLs 404 while the rest of the site still works.
- The thumbnail's active border now follows the photo actually shown (`mediaKey(mainSrc)`), not "no override": after any manual photo click the old rule left every tile unmarked.
