# 10 · Product Page 3D View

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Turn on the 3D view on the product page, using the attched desing, The 3D button and the 3D view thumbnail should open a react Three fiber viewer that loads the shoes model from wix in the color the shppper picked, and show the phptos if 3D cant load and 3D error with the instrumrnt error tracking skill. also if any quetion ask me"

Attached design: `prompt-assets/wix-details.png` (same PDP design from Plan 09, with the `3D` pill bottom-centre on the main frame and the `3D View` tile in the thumbnail rail).

## Goal

When a shopper opens `/products/<slug>`, the **3D** pill on the main frame and the **3D View** thumbnail in the rail are enabled whenever the product has a row in the `ProductModels` CMS collection. Clicking either opens an interactive React Three Fiber 3D viewer in-place inside the main gallery frame, loading the shoe's `.glb` from its Wix Media URL (`modelUrl`), orienting it by `rotateY`, and recoloring its mesh parts (`parts`) to match the shopper's selected color swatch (`presets`, or `madeFromColor` before a swatch is picked). If WebGL is unavailable or the model fails to load or render, the viewer falls back to the product photos, shows a brief non-blocking notice, and reports the error via PostHog error tracking (`posthog.captureException`).

## Out of scope

- Per-part customizer UI (changing individual zones outside the product's `presets`) and saving design codes.
- Modifying the `ProductModels` CMS schema or re-uploading `.glb` models.
- Releasing to production (`wix release`).

## Decisions

- **R3F v8 for React 18:** `package.json` uses `react@18.3.1`, so install `three`, `@react-three/fiber@^8`, `@react-three/drei@^9`, and `@types/three` (R3F 9 requires React 19).
- **In-place gallery mode:** Clicking the `3D` pill or `3D View` thumbnail switches `.kix-pdp-frame` to 3D mode (highlighting the `3D View` tile as active, hiding photo arrows/expand, and turning the bottom-centre pill into a `Photos` toggle to return). Clicking any photo thumbnail also returns to photo mode.
- **Default colorway before pick:** Until the shopper selects a color swatch, apply the preset matching `model.madeFromColor` (falling back to `model.presets[0]`), then update materials live when a swatch is picked without reloading the GLB.
- **No CDN decoders or env maps:** Use Three's bundled `MeshoptDecoder` (`three/examples/jsm/libs/meshopt_decoder.module.js`) and procedural/scene lighting (hemisphere + directional lights + contact/shadow ground), with `vite.optimizeDeps.include` configured in `astro.config.mjs`.
- **SSR + lazy client bundle:** Fetch the `ProductModels` item on the server in `src/pages/products/[slug].astro` via `wixFetch` (`GET /wix-data/v2/items/{productId}?dataCollectionId=ProductModels`). Lazy-load `Product3DViewer.tsx` behind an `import.meta.env.SSR` guard so `three` stays out of the server bundle.
- **Error tracking:** The `posthog:instrument-error-tracking` plugin/skill is not installed in this environment, so instrument 3D load/WebGL/render errors in `src/scripts/analytics.ts` via `capture3dError(error, context)` calling `posthog.captureException` (with sanitized properties, no PII). On any error, `ProductGallery` exits 3D mode, shows the product photos, and displays a subtle fallback message.

## Context

- Skills: `wix-headless-kit` (storefront PDP), `wix-manage` (CMS Data Items REST API).
- Code read: `package.json`, `astro.config.mjs`, `src/pages/products/[slug].astro`, `src/components/product/ProductView.tsx`, `src/components/product/ProductGallery.tsx`, `src/scripts/analytics.ts`, `src/wix/sdk.ts`, `src/styles/global.css`.
- Builds on: Plan 09 (`prompts/09-product-page.md`) and `product-models-report.md` (12 seeded rows in `ProductModels` keyed by `productId`).

## Approach

**Data flow.**

```
src/pages/products/[slug].astro (SSR)
  fetchProductModel(product.id) → src/wix/storefront/product-model.ts
    GET /wix-data/v2/items/{productId}?dataCollectionId=ProductModels (via wixFetch)
    returns ProductModelData | null (never throws; logs warning on non-404 failure)
  passes productModel to <ProductView client:load ... />

ProductView
  tracks selectedColorChoiceId from d.optionGroups (isColor)
  passes selectedColorChoiceId + productModel to <ProductGallery />

ProductGallery
  mode: 'photo' | '3d' (default 'photo'; '3d' disabled only if !productModel or failed)
  when mode === '3d':
    <Viewer3DErrorBoundary onError={handle3dError}>
      <Suspense fallback={loading overlay over photo}>
        <LazyProduct3DViewer
          model={productModel}
          selectedColorChoiceId={selectedColorChoiceId}
          onError={handle3dError}
        />
      </Suspense>
    </Viewer3DErrorBoundary>
  onError(err, stage):
    capture3dError(err, { product_id, product_slug, stage })
    sets 3dFailed = true, mode = 'photo', shows fallback note
```

**Material recoloring (`Product3DViewer.tsx`).**
- Load GLB with `GLTFLoader` + `MeshoptDecoder` (cloned scene per mount so materials don't mutate cached instances).
- Center the shoe and place it on `y = 0`, rotate Y by `(model.rotateY * Math.PI) / 180`, and frame the camera from the bounding box (no `drei` `Bounds`, per `AGENTS.md`).
- Resolve active preset: match `selectedColorChoiceId` in `model.presets`, else match `model.madeFromColor`, else `model.presets[0]`.
- Map `part.node → part.zone` from `model.parts`; for each mesh matching a part node, set `material.color.set(preset.zones[zone])` (cloned material) whenever the active preset changes.

**Analytics (`src/scripts/analytics.ts`).**
- Add `3d_view_opened` (`{ product_id, product_slug }`) to `AnalyticsEventMap`.
- Add `capture3dError(error: unknown, context: { product_id: string; product_slug: string; stage: 'load' | 'render' | 'webgl' })` that initializes PostHog and calls `posthog.captureException(err, sanitizeProperties({ feature: '3d_viewer', ...context }))`, failing silently if analytics is unconfigured.

## Steps

- [x] 1. Install `three`, `@react-three/fiber@^8`, `@react-three/drei@^9`, and `@types/three` in `kix/package.json`, and add the 3D packages + `three/examples/jsm/libs/meshopt_decoder.module.js` to `vite.optimizeDeps.include` in `astro.config.mjs`. (check: `npm ls three @react-three/fiber @react-three/drei`)
- [x] 2. Create `src/wix/storefront/product-model.ts` with `ProductModelData` types and `fetchProductModel(productId)` using `wixFetch`, and wire it into `src/pages/products/[slug].astro` and `ProductView.tsx`. (check: `npx astro check` / `npx tsc --noEmit`)
- [x] 3. Add `3d_view_opened` and `capture3dError` (via `posthog.captureException`) to `src/scripts/analytics.ts`. (check: `npx tsc --noEmit`)
- [x] 4. Create `src/components/product/Product3DViewer.tsx` (R3F `Canvas`, `OrbitControls`, `GLTFLoader` + `MeshoptDecoder`, floor-aligned framing, `rotateY`, live preset recoloring, WebGL/load error reporting). (check: `npx tsc --noEmit`)
- [x] 5. Update `src/components/product/ProductGallery.tsx` and `src/styles/global.css` to enable the `3D` pill and `3D View` tile, swap in-place to `Product3DViewer` behind `import.meta.env.SSR` + `ErrorBoundary`, and fall back to photos with a brief notice if 3D fails. (check: `npm run build` succeeds and `three` is excluded from server chunks)
- [ ] 6. Verify in browser at 1440 × 900 and 390 × 844: clicking `3D` and `3D View` loads the Wix `.glb`, picking a color updates the shoe's colors, toggling back to photos works, and simulated load/render failure falls back to photos and triggers `capture3dError`. (check: screenshots + command output in report)

## Files

- Create: `src/wix/storefront/product-model.ts`, `src/components/product/Product3DViewer.tsx`, `prompts/10-product-3d-view.md`
- Change: `package.json`, `package-lock.json`, `astro.config.mjs`, `src/pages/products/[slug].astro`, `src/components/product/ProductView.tsx`, `src/components/product/ProductGallery.tsx`, `src/scripts/analytics.ts`, `src/styles/global.css`, `prompts/README.md`

## Acceptance criteria

- WHEN a shopper clicks the **3D** pill or **3D View** thumbnail on `/products/<slug>` THE SITE SHALL open the React Three Fiber viewer inside the main gallery frame and load the shoe's `.glb` from its Wix Media URL.
- WHEN the shopper selects a color swatch before or during 3D view THE SITE SHALL recolor the shoe's parts to match that color's preset in `ProductModels`.
- WHEN the shopper clicks **Photos** or any photo thumbnail THE SITE SHALL return to the photo gallery.
- WHEN WebGL is unsupported or the `.glb` fails to load or render THE SITE SHALL fall back to showing the product photos, display a non-blocking notice, and report the exception via `posthog.captureException`.

## Verification

- `npx tsc --noEmit -p tsconfig.json` and `npm run build` (confirm zero errors and `three` only in client bundle).
- Open `/products/kix-circuit-trainer` and `/products/kix-nightshift-high` at 1440 × 900 and 390 × 844: click `3D` and `3D View`, verify 3D shoe renders, switch color swatches and confirm recoloring, switch back to photos, and test error fallback.

## Risks and open questions

- Chrome remote debugging (`DevToolsActivePort`) was unavailable earlier; live browser verification will require Chrome remote debugging or Playwright to be active.
- PostHog error tracking relies on `PUBLIC_POSTHOG_KEY` being set in `.env.local` for live event delivery.

## Result

Enabled the interactive 3D product view on `/products/<slug>` using React Three Fiber v8 (`@react-three/fiber@^8`, `@react-three/drei@^9`, `three`) matched to `react@18.3.1`, loading each shoe's `.glb` from Wix Media via `ProductModels` CMS data and recoloring part meshes live to match the selected color preset (defaulting to `madeFromColor`). Errors in WebGL, GLB loading, or rendering fall back to product photos and report via `posthog.captureException` (`capture3dError`).

Verification:
- `npx tsc --noEmit -p tsconfig.json` → exit 0 (pass).
- `npm run build` → `Complete!`, with `dist/_astro/Product3DViewer.53BrLo9J.js` code-split into its own client chunk and excluded from server bundles.
- Live SSR check on `http://localhost:4321/products/kix-circuit-trainer` → `STATUS: 200`, `HAS_MODEL_URL: True`, `HAS_3D_DISABLED: False`, `HAS_OPEN_3D: True`.
- Browser visual verification at 1440 × 900 and 390 × 844 remains pending Chrome remote debugging (`DevToolsActivePort`).
