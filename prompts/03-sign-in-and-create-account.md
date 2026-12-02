# 03 · Sign In & Create Account Pages

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** Build the sign in and create account pages from the two attached designs using our design system components. Include field validation, loading and error states, the password visibility toggle and the Continue with Google button, and make both pages work on phones. Don't connect real sign in yet. also do not take desiocin your own ans me quetions i will ans you

## Goal

When this is done, `/sign-in` and `/create-account` render Kix's Sign In and Create Account pages matching the two attached designs on both desktop (`1440px`) and phone (`390px`) viewports. Both pages compose Kix design system primitives (`SiteHeader`, `BrandMark`, `Input`, `Button`, plus new reusable `Checkbox` and `GoogleGIcon` primitives), feature client-side field validation, independent password visibility toggles, simulated loading (`900ms`) and auth error/success states, and a `Continue with Google` button—without wiring real Wix Members authentication yet. Clicking the account (`User`) icon in the header on `/` navigates to `/sign-in`.

## Out of scope

- Real Wix Members `/api/auth/login`, `/api/auth/signup`, OAuth redirects, `updateMember`, or Send Recovery Email integration.
- Dedicated `/forgot-password`, `/terms`, or `/privacy` routes (those links trigger non-destructive inline/toast feedback).
- Creating `/shop`, `/products/[slug]`, or `/customize` pages.
- PostHog analytics events or installing new npm packages.

## Decisions

- Decision: Serve the pages at `/sign-in` and `/create-account`, and wire the Header `User` icon on `/` and auth pages to `/sign-in`, because the user selected this option.
- Decision: Add a subtle Sign In ↔ Create Account switcher link below each card's Google button, and show inline/toast feedback when clicking `Forgot password?`, `Terms of Service`, or `Privacy Policy`, because the user selected this option.
- Decision: Reuse existing local studio sneaker photos (`public/images/unsplash/studio-box-sneaker.jpg` for Create Account and `public/images/unsplash/cream-gum-sneaker.jpg` for Sign In) instead of generating new images or using Nike reference shoes, because `AGENTS.md` forbids third-party brand designs and the user selected reusing `public/images/unsplash/`.
- Decision: Simulate a `900ms` loading state on submit and `Continue with Google`, transitioning to a demo success banner on valid inputs and a simulated auth error banner when submitting `error@kix.store` (plus an inline preview message on `Continue with Google`), because real auth is deferred and the user selected this behavior.
- Decision: Reuse existing tokens in `src/styles/global.css` (`--color-card`, `--color-black`, `--color-primary`, `--color-success`, `--color-border`, `--color-text`, `--color-text-secondary`, `--surface-subtle`, `--radius-lg`, `--radius-sm`, `--radius-xs`, `--shadow-card`) and add only `--color-error-bg: #FFF5F5;` and `--color-success-bg: #EDF7ED;` for form alert banners so zero hex colors live outside `global.css`.
- Decision: On `390px` phones, stack the editorial hero compactly above the form card (`min-height: 220px` visual banner + centered form card below) with zero horizontal overflow so the brand visual stays intact while keeping inputs immediately accessible.

## Context

- Files read: `kix/AGENTS.md`, `kix/package.json`, `kix/astro.config.mjs`, `kix/src/styles/global.css`, `kix/src/styles/site.css`, `kix/src/data/mock.ts`, `kix/src/layouts/Layout.astro`, `kix/src/pages/index.astro`, `kix/src/components/home/HomeView.tsx`, `kix/src/components/design-system/DesignSystemShowcase.tsx`, `kix/src/components/ui/react/*`, `kix/prompts/02-home-page.md`.
- Design references: user-attached Create Account (`media_1796120849616_34323659.jpg`) and Sign In (`media_1796120884650_24bd7263.jpg`), measured against a `1440px` desktop canvas and adapted to `390px` phone width.
- Existing images inspected: `public/images/unsplash/studio-box-sneaker.jpg` and `public/images/unsplash/cream-gum-sneaker.jpg`.

## Approach

### 1. Tokens & Reusable Primitives (`src/styles/global.css`, `src/components/ui/react/`)
- Add auth alert background tokens (`--color-error-bg`, `--color-success-bg`) and reusable primitive styles to `src/styles/global.css`:
  - `.kix-btn.is-loading` / disabled spinner support (reusing `--btn-disabled-bg` / `--color-card` contrast cleanly while keeping the primary button dark with subtle opacity during submission).
  - `.kix-field`, `.kix-field-label`, `.kix-field-error` for consistent labeled form fields and accessible error text (`role="alert"` / `aria-invalid`).
  - `.kix-checkbox-row`, `.kix-checkbox-box`, `.kix-checkbox-input` for custom accessible checkboxes matching the rounded-square black-checked style in the Sign In screenshot.
  - `.kix-auth-divider` for the `OR` horizontal rule between primary CTA and `Continue with Google`.
  - `.kix-auth-alert`, `.kix-auth-alert--error`, `.kix-auth-alert--success`, `.kix-auth-alert--info` for top-of-form submission feedback banners.
  - `.kix-inline-link` for underlined secondary links (`Forgot password?`, `Terms of Service`, `Privacy Policy`, and the bottom account switcher link) since Tailwind/base reset removes underlines.
- Update `src/components/ui/react/Button.tsx`: add optional `loading?: boolean` and `loadingLabel?: string` props (renders a spinning `Loader2` icon from `lucide-react`, sets `disabled={disabled || loading}`, and sets `aria-busy={loading || undefined}`).
- Create `src/components/ui/react/Checkbox.tsx`: accessible custom checkbox twin supporting `checked`, `onChange`, `invalid`, `disabled`, and rich `children` label (for inline links like Terms/Privacy).
- Create `src/components/ui/react/GoogleGIcon.tsx`: official 4-color Google `G` SVG icon (`18x18`), explicitly permitted by `AGENTS.md` Brand rules.
- Export `Checkbox` and `GoogleGIcon` from `src/components/ui/react/index.ts`.

### 2. Split Auth Layout & Views (`src/components/auth/`, `src/styles/site.css`)
- Create `src/components/auth/AuthSplitLayout.tsx`:
  - Renders `SiteHeader` (`NAV_ITEMS`, bag drawer support, `User` icon linking to `/sign-in`, nav links routing to `/`).
  - Renders a 2-column split container (`.auth-split`: `grid-template-columns: 1.06fr 0.94fr` on desktop `>= 960px`, single-column stack below `960px`).
  - Left editorial panel (`.auth-hero`): full-bleed studio image (`/images/unsplash/studio-box-sneaker.jpg` on Create Account; `/images/unsplash/cream-gum-sneaker.jpg` on Sign In) with a soft light top scrim so the condensed uppercase display headline (`JOIN A BIGGER SNEAKER CULTURE` / `SNEAKERS MOVE CULTURE FORWARD`) and concise subcopy maintain strong contrast, matching both screenshots.
  - Right panel (`.auth-form-pane`): `--surface-subtle` backdrop centering `.auth-card` (`kix-panel` surface, `max-width: 420px`, `padding: 32px`, `border-radius: var(--radius-lg)`).
- Create `src/components/auth/SignInView.tsx`:
  - Fields: `Email` (`Enter your email`), `Password` (`Enter your password` + `Eye`/`EyeOff` toggle).
  - Row: `Remember me` (`Checkbox`, defaults to `true`) on the left, `Forgot password?` button-link on the right (shows inline info notice / toast).
  - Submit validation: required & valid email format; required password (min 6 chars). Shows inline per-field errors on submit or blur after touch, focusing/announcing errors cleanly.
  - Simulated submit (`900ms` loading state): `error@kix.store` triggers `.kix-auth-alert--error`; any other valid email triggers `.kix-auth-alert--success` confirming demo sign-in.
  - `OR` divider + `Continue with Google` (`Button` `variant="outline"` `showChevron={false}` `className="kix-btn--center"` `leadingIcon={<GoogleGIcon />}`), with `900ms` loading state -> `.kix-auth-alert--info` noting Google OAuth will be connected with Wix Members.
  - Bottom switcher link: `New to Kix? Create an account` -> `/create-account`.
- Create `src/components/auth/CreateAccountView.tsx`:
  - Fields: 2-column `First name` & `Last name` (`kix-field` inputs), `Email address`, `Password` (`Eye`/`EyeOff` toggle), `Confirm password` (`Eye`/`EyeOff` toggle).
  - Terms `Checkbox`: `I agree to the Terms of Service and Privacy Policy.` with interactive legal links showing a concise toast/inline notice.
  - Submit validation: required first & last name; valid email; password >= 8 chars with at least 1 letter and 1 number; confirm password matches; terms checkbox must be checked.
  - Simulated submit (`900ms` loading state): `error@kix.store` triggers `.kix-auth-alert--error`; any other valid payload triggers `.kix-auth-alert--success` confirming demo account creation.
  - `OR` divider + `Continue with Google` + bottom switcher link (`Already have an account? Sign in` -> `/sign-in`).

### 3. Pages & Home Wiring (`src/pages/`, `src/components/home/HomeView.tsx`)
- Create `src/pages/sign-in.astro` (`title="Sign In — Kix"`) mounting `<SignInView client:load />`.
- Create `src/pages/create-account.astro` (`title="Create Account — Kix"`) mounting `<CreateAccountView client:load />`.
- Update `src/components/home/HomeView.tsx` so clicking the Header `User` icon (`onOpenProfile`) navigates to `/sign-in`.

## Steps

- [x] 1. Add auth tokens and shared primitive styles (`.kix-field`, `.kix-checkbox`, `.kix-auth-divider`, `.kix-auth-alert`, `.kix-inline-link`, `.kix-btn.is-loading`) to `src/styles/global.css`, and add responsive `.auth-split`, `.auth-hero`, `.auth-form-pane`, and `.auth-card` layout rules (`1440px` + `390px`) to `src/styles/site.css`. (check: `npx tsc --noEmit -p tsconfig.json`)
- [x] 2. Extend `src/components/ui/react/Button.tsx` with `loading` support, create `Checkbox.tsx` and `GoogleGIcon.tsx`, and export them from `src/components/ui/react/index.ts`. (check: `npx tsc --noEmit -p tsconfig.json`)
- [x] 3. Create `src/components/auth/AuthSplitLayout.tsx`, `src/components/auth/SignInView.tsx`, and `src/components/auth/CreateAccountView.tsx` with full field validation, password visibility toggles, loading states, simulated error/success alerts, and `Continue with Google`. (check: `npx tsc --noEmit -p tsconfig.json`)
- [x] 4. Create `src/pages/sign-in.astro` and `src/pages/create-account.astro`, and update `onOpenProfile` in `src/components/home/HomeView.tsx` to navigate to `/sign-in`. (check: `npx tsc --noEmit -p tsconfig.json` and `npm run build`)
- [x] 5. Start the dev server on `http://localhost:4321`, inspect `/sign-in` and `/create-account` in headless Chrome at `1440x900` and `390x844`, compare screenshots against both attached designs, test validation, password toggle, loading/error/success states, and verify zero horizontal overflow. (check: screenshots + interactive checks + `npm run build` pass)

## Files

- Create: `src/components/ui/react/Checkbox.tsx`, `src/components/ui/react/GoogleGIcon.tsx`
- Create: `src/components/auth/AuthSplitLayout.tsx`, `src/components/auth/SignInView.tsx`, `src/components/auth/CreateAccountView.tsx`
- Create: `src/pages/sign-in.astro`, `src/pages/create-account.astro`
- Change: `src/styles/global.css`, `src/styles/site.css`
- Change: `src/components/ui/react/Button.tsx`, `src/components/ui/react/index.ts`
- Change: `src/components/home/HomeView.tsx`

## Acceptance criteria

- WHEN a shopper visits `/sign-in` or `/create-account` at `1440px` or `390px` THE SITE SHALL render the two-column editorial split (stacked cleanly on mobile) with zero horizontal overflow and all components styled from `global.css` tokens.
- WHEN a shopper clicks the Account (`User`) icon in the Home header THE SITE SHALL navigate to `/sign-in`, and the switcher links SHALL navigate between `/sign-in` and `/create-account`.
- WHEN a shopper submits empty or invalid fields (bad email, short/weak password, mismatched confirm password, unchecked Terms) THE SITE SHALL display inline field errors and mark invalid inputs without submitting.
- WHEN a shopper toggles any password eye icon THE SITE SHALL toggle that field between masked (`password`) and plain text (`text`) and update its accessible label.
- WHEN a shopper submits valid credentials or clicks `Continue with Google` THE SITE SHALL show a `900ms` loading state, show an inline error alert for `error@kix.store`, and show a demo success/preview alert otherwise without calling real Wix Members auth.

## Verification

- `npx tsc --noEmit -p tsconfig.json`
- `npx astro check`
- `npm run build`
- Headless browser verification at `1440x900` and `390x844` on `/sign-in` and `/create-account`: visual comparison against the two attached designs, DOM assertions for validation errors, password toggle, loading/error/success banners, and `scrollWidth <= clientWidth`.

## Risks and open questions

- None — real Wix Members auth integration is intentionally deferred and no new dependencies or Wix AI credits are required.

## Result

- Shipped `/sign-in` and `/create-account` using Kix design system primitives (`SiteHeader`, `Input`, `Button`, `Checkbox`, `GoogleGIcon`, `CartPreviewDrawer`) and tokens in `src/styles/global.css` + `src/styles/site.css`, plus Header `User` icon navigation from `/` to `/sign-in`.
- Differed from plan: `npx astro check` could not run without installing `@astrojs/check` (skipped to avoid adding unapproved dependencies), so type verification used `npx tsc --noEmit -p tsconfig.json` + `npm run build`. On desktop Create Account (`studio-box-sneaker.jpg`), added `.auth-hero--offset` bottom alignment with a top studio mask so the headline sits over clean studio background without overlapping the upper sneaker, and on `<= 960px` stacked the editorial copy cleanly above the sneaker photo for crisp mobile readability.
- Lesson: Keep portrait studio photos offset below top-left editorial copy or stacked above/below on phones so headline/subcopy never collide with shoe details.
- One-shot prompt: "Build `/sign-in` and `/create-account` from the two designs using Kix design system primitives, with field validation, password visibility toggles, 900ms loading states, simulated error (`error@kix.store`) and success alerts, Continue with Google, switcher links, `public/images/unsplash/` studio photos, phone stacking, and Header account icon wiring to `/sign-in`—without connecting real Wix auth yet."
