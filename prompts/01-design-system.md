# 01 · Interactive Design System

Status: approved

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** build the desig system exclty as shown in the attteched image it not just image i want i want working ui cliclable everytig plse remove before develop ui then strat working on my ui also if you want any quetion pls ask do not take decion in your own

## Goal

When this is done, `/` renders a pixel-accurate, fully interactive Kix Design System built from reusable CSS tokens (`src/styles/global.css`), page grid layout (`src/styles/site.css`), and shared UI primitives (`src/components/ui/` with Astro and React twins). Every element shown in the design system reference—color swatches, typography scale, primary/secondary/icon/state buttons, search/dropdown/stepper/email/password inputs, navigation bar/breadcrumbs/category pills, product card variations, angle thumbnails, color/size selectors, status badges, and 24px Lucide icons—is clickable and interactive.

## Out of scope

- Multi-page storefront routes (`/explore`, `/product/[slug]`, `/cart`, `/sign-in`, `/sign-up`).
- Wix Stores / Members / CMS backend calls or seeding (uses typed mock data in `src/data/mock.ts`).
- Live Three.js 3D shoe viewer (the `3D View` thumbnail is an interactive selector state in this showcase).
- PostHog analytics instrumentation.

## Decisions

- Decision: Remove starter/draft UI (`Hero.astro`, `Welcome.astro`, `astro.svg`, `background.svg`, `wix.svg`, `public/wix-details.png`) and reset `index.astro` before building because the user approved a clean slate.
- Decision: Use Kix brand wordmark (marked placeholder SVG) and original Kix sneaker names (`Kix Apex 1 Retro`, `Kix Stride 1 High`, `Kix Zoom Tempo`, `Kix Span II Pro`, `Kix Velocity Stride`) instead of Nike trademarks because `AGENTS.md` forbids third-party brand marks/names and the user confirmed this choice.
- Decision: Generate clean local sneaker product & thumbnail images under `public/images/shoes/` using the local image generator tool (no Wix AI credits spent) because the user selected local generated placeholder assets.
- Decision: Install `lucide-react` (requires user approval via this plan as a new dependency) for the 20 minimal 24px line icons, and use vanilla CSS design tokens in `src/styles/global.css` (no Tailwind) because the user selected `lucide-react` + `global.css` tokens.
- Decision: Build reusable UI primitives in `src/components/ui/` (both `.astro` and `.tsx` twins sharing identical `global.css` classes) and mount an interactive React showcase island on `/` (`client:load`) because `AGENTS.md` requires primitives in `src/components/ui/` and the user asked for a fully clickable working UI.
- Decision: Use font stack `"Helvetica Now Display", "Helvetica Now Text", "Helvetica Neue", Helvetica, Arial, sans-serif` for `--font-sans` and display weights because `Helvetica Now` is a commercial font not bundled locally; the specimen label still documents `Helvetica Now`.

## Context

- Files read: `kix/AGENTS.md`, `kix/package.json`, `kix/astro.config.mjs`, `kix/tsconfig.json`, `kix/src/layouts/Layout.astro`, `kix/src/pages/index.astro`, `kix/prompt-assets/wix-design-system.png`, `kix/node_modules/@wix/cli/agents/instructions.md`, `kix/node_modules/astro/package.json`, `kix/node_modules/@astrojs/react/package.json`.
- Resolved versions: `astro@5.18.2`, `@astrojs/react@4.4.2`, `react@18.3.1`, `react-dom@18.3.1`, `@wix/astro@2.75.5`, `typescript@5.9.3`.
- Design reference: `prompt-assets/wix-design-system.png` (and user-attached `media_1796112788783_ee84bf5c.jpg`).

## Approach

### 1. Design Tokens (`src/styles/global.css`)
Define all visual tokens on `:root`:
- **Colors**:
  - `--color-primary: #E10600`
  - `--color-black: #111111`
  - `--color-bg: #F7F1E9`
  - `--color-surface: #EDE3DB`
  - `--color-card: #FFFFFF`
  - `--color-text: #111111`
  - `--color-text-secondary: #6B7280`
  - `--color-success: #2F6B3A`
  - `--color-warning: #F6A21A`
  - `--color-info: #2563EB`
  - `--color-sale: #FF6B6B`
  - `--color-border: #E5E7EB`
  - Pastel tile backgrounds: `--tile-sand: #EDE3DB`, `--tile-mint: #D6ECEA`, `--tile-peach: #FBE0C3`, `--tile-pink: #FCD9DF`
  - Badge semantic surface/ink pairs for `new-release`, `discount`, `bestseller`, `limited`, `in-stock`, `customizable`
  - Interactive button states: `--btn-hover: #4B5563`, `--btn-pressed: #374151`, `--btn-disabled: #D1D5DB`
- **Typography**:
  - `--font-sans`: `"Helvetica Now Display", "Helvetica Now Text", "Helvetica Neue", Helvetica, Arial, sans-serif`
  - Scale tokens (`font-size / line-height`): Display `56px / 64px`, H1 `40px / 48px`, H2 `32px / 40px`, H3 `24px / 32px`, Body `16px / 24px`, Small `14px / 20px`, Caption `12px / 16px`.
- **Radii, Borders, Shadows, Motion**:
  - `--radius-xs: 4px`, `--radius-sm: 6px`, `--radius-md: 8px`, `--radius-lg: 12px`, `--radius-xl: 16px`, `--radius-pill: 9999px`
  - `--transition-fast: 150ms cubic-bezier(0.2, 0, 0, 1)`

### 2. Layout Grid (`src/styles/site.css`)
- Desktop (`1440px`): Centered canvas (`max-width: 1400px`, padding `24px 32px`), 3 rows matching the design sheet proportions:
  - Row 1 (`grid-template-columns: 1.2fr 1.05fr 0.95fr 0.95fr`): Brand Colors, Typography, Buttons, Input Fields.
  - Row 2 (`grid-template-columns: 1.05fr 1.95fr`): Navigation, Product Card Variations.
  - Row 3 (`grid-template-columns: 1.35fr 0.95fr 0.8fr 0.9fr`): Thumbnails, Selectors, Badges, Icons.
- Mobile (`390px`): All row grids collapse cleanly to `1fr`, product cards wrap `2` per row (`1fr 1fr`), thumbnails wrap `3` per row, swatches/icons keep clean alignment with zero horizontal overflow.

### 3. Reusable Primitives (`src/components/ui/`)
Shared CSS classes in `global.css`, implemented as React twins (`src/components/ui/react/`) and matching Astro primitives (`src/components/ui/`):
- `Button` (variants: `primary`, `secondary`, `outline`, `state-preview`; trailing chevron + optional leading icon)
- `IconButton` (variants: `outline`, `solid-dark`, `active-toggle`)
- `Input` (search with icon & clear button, text/email, password with show/hide eye toggle)
- `Select` (styled dropdown with `ChevronDown` icon)
- `QuantityStepper` (`-` / value / `+` with bounds)
- `Badge` (`new-release`, `discount`, `bestseller`, `limited`, `in-stock`, `customizable`, plus card corner `NEW` / `16% OFF`)
- `CategoryPill` (active `#111111` / inactive surface)
- `ColorSwatch` (large palette swatch & small selector swatch with double-ring active state)
- `SizeChip` (grid size option with selected `#111111` state)
- `ProductCard` (pastel tile, optional corner badge, floating dark bag button, title, price/compareAtPrice, 5-star rating)
- `ThumbnailSelector` (angle thumbnail tile with bottom label & selected ring)
- `BrandMark` (marked placeholder Kix geometric wordmark)

### 4. Interactive Showcase (`src/components/design-system/DesignSystemShowcase.tsx`)
Mounted on `src/pages/index.astro` with `client:load`, wiring live state across cards:
- Clicking a **Brand Color** copies hex to clipboard and shows feedback.
- Clicking a **Typography** scale row previews/highlights that type token.
- **Buttons**: `Add to Cart` adds to live header bag count; `Shop Now` triggers navigation feedback; Heart/Share/Bookmark/Bag icon buttons toggle liked/saved/shared states; state pills (`Default`, `Hover`, `Pressed`, `Disabled`) let users test/inspect states; `Save Design` toggles saved confirmation.
- **Input Fields**: Search filters/highlights matching products; Size dropdown and selectors stay synced; Quantity stepper increments/decrements; Email validates format; Password toggles visibility.
- **Navigation**: Nav items (`MEN`, `WOMEN`, `KIDS`, `CUSTOMIZE`, `MEMBERSHIP`), breadcrumbs, and category pills (`All`, `Running`, `Basketball`, `Skate`, `Training`, `Lifestyle`) all switch active state; Bag icon opens/toggles a compact cart summary toast/popover showing added items.
- **Product Card Variations**: Clicking the bag button increments the bag count; clicking a card highlights it as selected.
- **Thumbnails**: Clicking `Side`, `Front`, `Back`, `Top`, `Bottom`, or `3D View` switches active view.
- **Selectors**: Color dots and Size grid (`7`–`12`) update active selection (synced with Size dropdown).
- **Badges & Icons**: Clicking any badge or 24px icon copies/displays its token or Lucide icon name.

## Steps

- [ ] 1. Install `lucide-react` in `kix/` and verify `npm run check` works. (check: `npm --prefix kix ls lucide-react` and `npm --prefix kix run check`)
- [ ] 2. Generate clean local sneaker images for the 4 product cards and 6 thumbnail angles under `public/images/shoes/` (no Wix credits spent). (check: verify all 10 image files exist and render cleanly)
- [ ] 3. Create `src/styles/global.css` with all design tokens and primitive styles, and `src/styles/site.css` with desktop (1440px) and mobile (390px) layout grids, imported in `src/layouts/Layout.astro`. (check: `npm --prefix kix run check`)
- [ ] 4. Create `src/data/mock.ts` with typed design tokens, navigation items, 4 Kix product variations, and 6 thumbnail views. (check: `npm --prefix kix run check`)
- [ ] 5. Build reusable UI primitives in `src/components/ui/` (Astro) and `src/components/ui/react/` (React twins sharing `global.css` classes). (check: `npm --prefix kix run check`)
- [ ] 6. Build `src/components/design-system/DesignSystemShowcase.tsx` and mount it in `src/pages/index.astro`. (check: `npm --prefix kix run check` and `npm --prefix kix run build`)
- [ ] 7. Visually inspect `/` in a browser at `1440px` and `390px`, test every clickable interaction, compare screenshots against `prompt-assets/wix-design-system.png`, and fix any visual or interactive gaps. (check: screenshots at 1440px & 390px + `npm run check` + `npm run build` pass)

## Files

- Create: `src/styles/global.css`
- Create: `src/styles/site.css`
- Create: `src/data/mock.ts`
- Create: `src/components/ui/*.astro` (`BrandMark`, `Button`, `IconButton`, `Input`, `Select`, `QuantityStepper`, `Badge`, `CategoryPill`, `Swatch`, `SizeChip`, `ProductCard`, `ThumbnailTile`)
- Create: `src/components/ui/react/*.tsx` (React twins for all UI primitives)
- Create: `src/components/design-system/DesignSystemShowcase.tsx`
- Create: `public/images/shoes/*.png` (4 product card shoes + 6 thumbnail angle shots)
- Change: `package.json`, `package-lock.json` (add `lucide-react`)
- Change: `src/layouts/Layout.astro` (import `global.css` and `site.css`, set title/meta)
- Change: `src/pages/index.astro` (render `DesignSystemShowcase`)

## Acceptance criteria

- WHEN `/` is loaded on desktop (`1440px`) THE SITE SHALL display all 10 design system cards in the exact 3-row layout, colors, spacing, typography hierarchy, and proportions of the design sheet (with Kix branding and original Kix product names).
- WHEN `/` is loaded on mobile (`390px`) THE SITE SHALL stack all sections cleanly with zero horizontal overflow.
- WHEN any interactive control (color swatch, type scale row, button, icon button, search input, size dropdown, quantity stepper, email/password input with eye toggle, nav item, breadcrumb, category pill, product card bag button, thumbnail view, color/size selector, badge, or 24px icon) is clicked or edited THE SITE SHALL respond with visible state updates.
- WHEN `npm run check` and `npm run build` run THE SITE SHALL exit with code 0 and zero TypeScript/Astro errors.

## Verification

- `npm --prefix kix run check` (must exit 0)
- `npm --prefix kix run build` (must exit 0)
- Browser verification via dev server on `http://localhost:4321/`:
  - Screenshot at `1440x900` compared side-by-side with `prompt-assets/wix-design-system.png`
  - Screenshot at `390x844` verifying stacked mobile layout and no horizontal overflow
  - Interactive click/type checks across all 10 cards (clipboard/toast feedback, bag count increment, password toggle, dropdown/stepper, tabs/pills, selectors)

## Risks and open questions

- `Helvetica Now` is a commercial typeface not included in the repo; fallback uses `"Helvetica Now Display", "Helvetica Now Text", "Helvetica Neue", Helvetica, Arial, sans-serif`.
- Installing `lucide-react` modifies `package.json` and `package-lock.json` (approved via plan).

## Result

_Pending implementation._
