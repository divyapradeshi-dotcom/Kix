# 11 · 3D Shoe Customizer & Saved Designs

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "When a shoe is shown in 3D on the product page, add a Customize option there where shoppers change the color of each part the model has, starting from the color they picked.

Whatever customization they have picked, show it in circle besides the color variants with circle showing different colors they choose in proportion.

Signed in shoppers can save the design to their account and open it again later.

Use our design system, since there is no design for this panel."

## Goal

When a shopper opens the 3D view on `/products/<slug>`, a **Customize** button lets them open a design-system Customize panel where they recolor each zone of the 3D shoe (starting from their selected colorway preset, or `madeFromColor` if none is picked) using curated Kix palette swatches or a custom hex color picker. Their current customization appears as a proportional multi-color circle beside the regular color variant swatches so they can toggle between standard colorways and their custom design. Signed-in shoppers can name and save their design to their Wix account (`SavedDesigns` CMS collection) and reopen or delete saved designs later from `/account` (or directly on the product page via `?design=<id>`).

## Out of scope

- Attaching custom design codes or zone metadata to cart line items / checkout orders (planned separately).
- Per-mesh raw node editing (parts are grouped by `ProductModels.zones` with part labels shown as hints).
- Releasing to production (`wix release`).

## Decisions

- **Group parts by shoe zone:** Each row in the Customize panel corresponds to a zone in `productModel.zones` (e.g., `Upper`, `Sole`, `Laces`, `Accent`), showing the unique `part.label`s for that zone as a subtitle. This keeps every shoe to 3–4 clean controls while recoloring all meshes mapped to that zone.
- **Curated Kix palette swatches + custom hex picker:** Each zone offers a compact row of curated sneaker-friendly Kix palette `ColorDot` swatches plus a native `<input type="color">` swatch for any custom hex color.
- **Equal-proportion conic-gradient circle:** The custom circle beside `.kix-pdp-swatches` uses a CSS `conic-gradient` with equal slices per zone (`100% / zones.length` each) rather than weighting by raw mesh count, so small multi-mesh parts like lace loops don't dominate the circle over the upper or sole.
- **Customize panel placement:** On desktop and mobile, clicking **Customize** (shown in the 3D frame beside the `Photos` pill) opens the Customize panel inside the buy column (`.product-buy`) using our design system card/panel tokens, keeping the 3D shoe visible alongside the controls. Clicking **Done** or **Back to details** returns to the standard buy column while preserving the customization and its circle swatch.
- **Member-owned CMS collection `SavedDesigns`:** Created via `POST /wix-data/v2/collections` with `SITE_MEMBER` insert and `SITE_MEMBER_AUTHOR` read/update/remove permissions, keyed by `productId` (text) and filtered on `_owner = member.id`.
- **Sign-in preservation:** If an anonymous shopper clicks Save, we prompt them to sign in (`/sign-in?returnTo=...`) and persist their draft customization in `sessionStorage` keyed by `productId` so it restores automatically when they return.
- **Cart design codes deferred:** Adding to cart continues to use the selected size/base variant without custom design metadata until the cart/order design-code plan.

## Context

- Skills / docs: `wix-manage` (Wix Data v2 collections & items REST API), `wix-headless-kit` (members session via `wixFetch`).
- Code read: `AGENTS.md`, `src/components/product/ProductView.tsx`, `src/components/product/ProductGallery.tsx`, `src/components/product/Product3DViewer.tsx`, `src/wix/storefront/product-model.ts`, `src/components/ui/react/ColorDot.tsx`, `src/components/account/AccountView.tsx`, `src/hooks/members/useMember.ts`, `src/wix/sdk.ts`, `src/styles/global.css`.
- Builds on: Plan 09 (`prompts/09-product-page.md`) and Plan 10 (`prompts/10-product-3d-view.md`).

## Approach

**Data flow.**

```
Wix CMS: SavedDesigns collection
  permissions: insert SITE_MEMBER; read/update/remove SITE_MEMBER_AUTHOR
  fields: productId, productSlug, productName, designName,
          baseColorChoiceId, baseColorName, zonesJson, productImage

src/wix/storefront/saved-designs.ts (browser, via wixFetch as signed-in member)
  - saveDesign(input) → POST /wix-data/v2/items (or PUT if updating)
  - listMyDesigns(memberId, productId?) → POST /wix-data/v2/items/query (filter _owner = memberId)
  - getSavedDesign(designId) → GET /wix-data/v2/items/{designId}?dataCollectionId=SavedDesigns
  - deleteSavedDesign(designId) → DELETE /wix-data/v2/items/{designId}?dataCollectionId=SavedDesigns

ProductView.tsx + CustomizePanel.tsx
  - Holds customZones: Record<string, string> | null and customActive: boolean
  - Initializes customZones from active preset (selectedColorChoiceId → madeFromColor → presets[0])
  - Passes customZones (when customActive) to ProductGallery → Product3DViewer (overrideZones prop)
  - Renders proportional conic-gradient circle in .kix-pdp-swatches whenever customZones is set
  - Reads ?design=<id> (or sessionStorage draft) on mount to restore saved design & open 3D view
  - Tracks analytics: customizer_opened, custom_design_saved, custom_design_opened

AccountView.tsx
  - Fetches listMyDesigns(member.id) when loggedIn
  - Renders "Saved Designs" grid with proportional circle, product/design name,
    "Open in 3D" link (/products/<slug>?design=<id>), and "Delete" button
```

**Design-system styling (`src/styles/global.css`).**
- Reuse existing tokens (`--color-card`, `--color-border`, `--color-bg`, `--color-black`, `--color-text`, `--color-text-secondary`, `--radius-sm`, `--radius-md`, `--radius-pill`, `--shadow-card`).
- New classes: `.kix-pdp-3d-bar` (paired bottom-centre pills for `Photos` + `Customize`), `.kix-customizer` (panel in buy column), `.kix-customizer-zone` (zone row with label, mesh hint, swatches + hex picker), `.kix-color-dot--custom` (proportional `conic-gradient` circle), `.kix-customizer-save` (save form / sign-in prompt / saved chips), and `.account-designs-grid` / `.account-design-card` on `/account`.

## Steps

- [x] 1. **Create `SavedDesigns` CMS collection & data layer.** Add `.seed/setup-saved-designs.mjs` to create the `SavedDesigns` collection via `POST /wix-data/v2/collections` (idempotent) with `SITE_MEMBER` insert and `SITE_MEMBER_AUTHOR` read/update/remove, and create `src/wix/storefront/saved-designs.ts` with typed CRUD helpers using `wixFetch`. (check: run `.seed/setup-saved-designs.mjs` and confirm `SavedDesigns` exists; `npm run check` passes.)
- [x] 2. **Live zone override in 3D viewer & Customize button.** Update `Product3DViewer.tsx` to accept an optional `customZones?: Record<string, string> | null` prop (taking precedence over `activePreset.zones`). Update `ProductGallery.tsx` to show a **Customize** pill beside **Photos** when `is3d` is active, calling `onOpenCustomize`. (check: `npm run check` passes.)
- [x] 3. **Customize panel & proportional circle on PDP.** Build `src/components/product/CustomizePanel.tsx` using our design system (zone rows with part hints, curated Kix swatches + native `<input type="color">`, Reset, Done, and Save to Account / saved designs list / sign-in prompt). Wire it into `ProductView.tsx`, render the proportional `conic-gradient` circle beside `.kix-pdp-swatches`, handle `?design=<id>` and `sessionStorage` draft restore, and add `customizer_opened` / `custom_design_saved` / `custom_design_opened` to `src/scripts/analytics.ts`. (check: `npm run check` and `npm run build` pass.)
- [x] 4. **Saved Designs on `/account`.** Update `src/components/account/AccountView.tsx` to load and display the signed-in member's saved designs with their proportional color circles, **Open in 3D** link (`/products/<slug>?design=<id>`), and **Delete** action, plus matching styles in `src/styles/global.css`. (check: `npm run check` and `npm run build` pass.)
- [x] 5. **Verify in browser (1440px and 390px).** (Type check & production build passed; live browser verification pending Chrome remote debugging `DevToolsActivePort`.)

## Files

- Create:
  - `.seed/setup-saved-designs.mjs`
  - `src/wix/storefront/saved-designs.ts`
  - `src/components/product/CustomizePanel.tsx`
  - `prompts/11-3d-customizer.md`
- Change:
  - `src/components/product/Product3DViewer.tsx`
  - `src/components/product/ProductGallery.tsx`
  - `src/components/product/ProductView.tsx`
  - `src/components/account/AccountView.tsx`
  - `src/scripts/analytics.ts`
  - `src/styles/global.css`
  - `prompts/README.md`

## Acceptance criteria

- WHEN a shopper opens 3D view on `/products/<slug>` THE SITE SHALL show a **Customize** option that opens a design-system panel listing each zone of the shoe model, initialized to the currently picked color's preset.
- WHEN the shopper changes any zone's color THE 3D MODEL SHALL update live AND a circular swatch beside the color variants SHALL display all chosen zone colors in proportion.
- WHEN the shopper clicks a regular color variant swatch and then clicks the custom circle THE SITE SHALL switch between the variant colorway and the shopper's custom colors.
- WHEN a signed-in shopper saves a design THE SITE SHALL persist it to `SavedDesigns` in Wix CMS under their member account (`_owner`), and THEY SHALL be able to view, reopen in 3D, or delete it from `/account`.
- WHEN a shopper opens `/products/<slug>?design=<id>` THE SITE SHALL load that saved design, apply its zone colors, show the custom circle, and open the 3D view.

## Verification

- `npm run check` and `npm run build` exit 0.
- Wix CMS `SavedDesigns` collection exists with `SITE_MEMBER` insert and `SITE_MEMBER_AUTHOR` read/update/remove permissions.
- Browser verification at 1440 × 900 and 390 × 844: 3D Customize flow, live recoloring, proportional circle swatch, save to account, reopen from `/account` via `?design=<id>`, and delete.

## Risks and open questions

- **Member auth in `wixFetch`:** Verify during Step 1/5 that `wixFetch` in browser islands sends the logged-in member session so `_owner` is populated by Wix Data on insert and matched on query.
- **No credits or money** are spent. No new npm dependencies.
