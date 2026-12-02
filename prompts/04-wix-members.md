# 04 · Wix Members Authentication & Account

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** Help me build a Wix Headless site. If you don't have the Wix plugin, install it first. Then fetch and follow these instructions exactly: https://wix.com/headless/skill.md. Start with Wix Members for the sign in and create account pages we built, with email and password, Google, email verification and forgot password, plus an account menu in the header and a simple account page.

## Goal

When this is done, shoppers on Kix can sign up, verify their email when required, sign in with email/password or Google, request a password recovery email, view a live account menu in the header across pages, and manage their profile (first/last name) and sign out on `/account` — all backed by Wix Members on site `67675c33-2bde-407b-8961-be22f9710896` while preserving Kix's existing split-editorial auth pages and design tokens.

## Out of scope

- Storefront catalog, cart, or checkout wiring (stays on `mock.ts` until its own plan).
- Building a custom reCAPTCHA widget (`reCAPTCHA` is disabled in the Wix Dashboard per decision below).
- Custom Wix-hosted login pages or custom `/api/auth/callback` routes (`@wix/astro` owns `/api/auth/*`).
- Orders, saved 3D sneaker builds, or wishlist sections on `/account` (simple profile + edit names + sign out only).
- Releasing to Wix hosting (`wix release` / `UploadHeadlessWebsiteFiles`) without asking first.

## Decisions

- Decision: Install `@wix/members` and install the Wix Members Area app (`14cc59bc-f0b7-15b8-e1c7-89ce41d0e0c9`) on site `67675c33-2bde-407b-8961-be22f9710896`, because `getCurrentMember()` returns `null` without Members Area and the user approved both.
- Decision: Deploy the `wix-headless-kit` Members core layer (`src/wix/sdk.ts`, `src/wix/config.ts`, `src/wix/media.ts`, `src/wix/members/*`, `src/hooks/members/useMember.ts`) instead of `app-astro` Tailwind pages/components, because Kix uses its own design tokens in `src/styles/global.css` + `src/styles/site.css` and already built `/sign-in` and `/create-account`.
- Decision: Surface Wix's `captchaRequired` (`-19971`) error clearly in the signup form and have the site owner disable signup reCAPTCHA in Wix Dashboard (`Settings → Member signup`), because probing `/_api/iam/authentication/v2/register` showed `-19971` and the user selected this option.
- Decision: Render Forgot Password as an inline mode inside the `/sign-in` card (email input + `Send recovery email` + `Back to sign in`) backed by a server route (`POST /api/members/recovery`) calling `POST https://www.wixapis.com/_api/iam/recovery/v1/send-email`, because `@wix/astro` `2.75.5` has no `/api/auth/reset-password` route and the user selected inline mode.
- Decision: Render Email Verification (`EMAIL_VERIFICATION_REQUIRED`) as a code verification step inside the auth card on `/create-account` and `/sign-in`, calling `verifyEmail(code)` (`POST /api/auth/verify-email`), matching the `members` template state machine.
- Decision: Wire `Continue with Google` on `/sign-in` and `/create-account` to navigate to `/api/auth/login?idp=google&returnToUrl=...`, because `@wix/astro` `2.75.5` supports `idp=google` natively on `GET /api/auth/login`.
- Decision: Keep the `User` icon button in `SiteHeader` when signed out (navigating to `/sign-in`) and show a member initials/avatar chip + dropdown (`My account` → `/account`, `Sign out`) when signed in (with a subtle skeleton while loading), because the user selected this header UX.
- Decision: Build `/account` with a profile card (avatar/initials, display name, email, member since), an editable First & Last Name form saved via `POST /api/members/profile` (verifying caller identity via `getCurrentMember()` then calling `auth.elevate(members.updateMember)`), and a Sign Out button, and also sync pending signup names stored briefly in `sessionStorage` after `/create-account` callback lands, because `@wix/astro`'s `/api/auth/signup` accepts email and password only.

## Context

- Files read:
  - `kix/AGENTS.md`, `kix/package.json`, `kix/wix.config.json`, `kix/astro.config.mjs`, `kix/src/layouts/Layout.astro`, `kix/src/styles/global.css`, `kix/src/styles/site.css`
  - `kix/src/components/auth/AuthSplitLayout.tsx`, `SignInView.tsx`, `CreateAccountView.tsx`
  - `kix/src/components/ui/react/SiteHeader.tsx`, `index.ts`, `kix/src/components/home/HomeView.tsx`
  - `kix/prompts/03-sign-in-and-create-account.md`
  - `C:\Users\divya\.gemini\config\plugins\wix\skills\wix-headless-kit\SKILL.md`, `install/deploy.mjs`, `guides/existing-site.md`
  - `kix/node_modules/@wix/agent-skills/skills/wix-headless-templates/members/INSTRUCTIONS.md`, `api-run.md`, `seed/SEED.md`, `seed/seed-members.mjs`, `app/wix/members/*`, `app/hooks/members/useMember.ts`, `app/components/members/*`
  - `kix/node_modules/@wix/astro/package.json` (`2.75.5`) and `build/dependencies/astro-auth/backend-runtime/routes/*` (confirmed no `reset-password` route; confirmed `login.mjs` supports `idp=google`, `signup.mjs` accepts `email` & `password`, `verify-email.mjs` accepts `verificationCode`)
- Live Wix site checks (`GetSiteContext`, `ExecuteWixAPI` on `67675c33-2bde-407b-8961-be22f9710896`):
  - OAuth app `f17caef5-7cfa-4007-b8d6-3ee6966aa976` already allows `http://localhost:4321/api/auth/callback`, `http://localhost:4321/api/auth/logout-callback`, and the live `wix-site-host.com` callback URLs.
  - Wix Members Area app (`14cc59bc-f0b7-15b8-e1c7-89ce41d0e0c9`) is not installed yet.
  - Visitor signup probe against `/_api/iam/authentication/v2/register` returned `403` (`-19971`: `"Didn't receive Captcha token"`).
- Docs pages read:
  - `https://www.wix.com/headless/skill.md`
  - `https://dev.wix.com/docs/api-reference/business-management/headless/recovery/send-recovery-email`
  - `https://dev.wix.com/docs/api-reference/crm/members-contacts/members/member-management/members/update-member`
  - `https://dev.wix.com/docs/api-reference/business-management/headless/oauth-apps/get-oauth-app`
  - `https://dev.wix.com/docs/api-reference/business-management/headless/authentication/register-v-2`
- Earlier plans built on: [03 · Sign In & Create Account Pages](./03-sign-in-and-create-account.md).

## Approach

1. **Site & package setup:**
   - Install Wix Members Area (`14cc59bc-f0b7-15b8-e1c7-89ce41d0e0c9`) on `67675c33-2bde-407b-8961-be22f9710896` via `ExecuteWixAPI` (`POST /apps-installer-service/v1/app-instance/install`).
   - Deploy the shipped `members` core files (`src/wix/sdk.ts`, `src/wix/config.ts`, `src/wix/media.ts`, `src/wix/members/*`, `src/hooks/members/useMember.ts`) via `deploy.mjs members --stack lib` + `useMember.ts` (keeping `astro.config.mjs` and `src/styles/global.css` free of Tailwind v4).
   - Add `@wix/members` to `package.json` and install dependencies (`npm install --ignore-scripts --no-audit --no-fund`).

2. **Forgot Password & Member Profile server endpoints (`src/pages/api/members/`):**
   - `POST /api/members/recovery`: validates `{ email }`, reads `WIX_CLIENT_ID` from `astro:env/client` or `import.meta.env.WIX_CLIENT_ID`, and calls `fetchWithAuth('https://www.wixapis.com/_api/iam/recovery/v1/send-email', ...)` from `@wix/sdk/context` with `{ email, redirect: { url: new URL('/sign-in', url.origin).href, clientId } }`. Maps Wix errors cleanly without throwing raw stack traces.
   - `POST /api/members/profile`: calls `members.getCurrentMember()` via `@wix/members` ambient auth to verify the signed-in caller (`401` if absent), validates `{ firstName, lastName }`, calls `auth.elevate(members.updateMember)(current._id, { contact: { firstName, lastName }, ...( !current.profile?.nickname ? { profile: { nickname: `${firstName} ${lastName}`.trim() } } : {} ) })`, and returns the mapped `CurrentMember` DTO (`toCurrentMember`).
   - Add client helpers `sendPasswordRecovery(email)` in `src/wix/members/auth.ts` and `updateMemberProfile({ firstName, lastName })` in `src/wix/members/members.ts` (extending without rewriting the shipped exchange), and expose `updateProfile` on `member-store.ts` / `useMember.ts` or via a small wrapper hook.

3. **Wire `/sign-in` & `/create-account` (`SignInView.tsx`, `CreateAccountView.tsx`):**
   - Read safe same-site `?returnTo=` (default `/account`), falling back to `/account` when already signed in (or showing a concise signed-in card with link to `/account` & Sign Out so signed-in users don't get `ALREADY_LOGGED_IN` surprises).
   - Replace the 900ms simulation in `SignInView.tsx`:
     - Email/password submit calls `login(email, password, { returnTo })`; handles `SUCCESS` (navigates via `redirectUrl`), `EMAIL_VERIFICATION_REQUIRED` (switches card to code verification form calling `verifyEmail(code)`), `OWNER_APPROVAL_REQUIRED` (shows pending approval notice), and `FAILURE` (shows Wix/friendly error banner).
     - `Forgot password?` switches the card to inline reset mode (email prefilled, `Send recovery email` button calling `POST /api/members/recovery`, success notice + `Back to sign in`).
     - `Continue with Google` navigates to `/api/auth/login?idp=google&returnToUrl=...`.
   - Replace the 900ms simulation in `CreateAccountView.tsx`:
     - Keeps First name & Last name fields in the UI: before calling `register(email, password, undefined, { returnTo })`, stores `{ firstName, lastName }` in `sessionStorage` (`kix.pendingProfileName`) so `/account` (or `useMember` sync on `/account`) saves the names via `POST /api/members/profile` right after `/api/auth/callback` finishes.
     - Handles `SUCCESS`, `EMAIL_VERIFICATION_REQUIRED` (code step inside card), `OWNER_APPROVAL_REQUIRED`, and `FAILURE` (including `captchaRequired` with clear guidance to disable signup reCAPTCHA in Wix Dashboard).
     - `Continue with Google` navigates to `/api/auth/login?idp=google&returnToUrl=...`.

4. **Header Account Menu (`SiteHeader.tsx`, `global.css`):**
   - Enhance `SiteHeader` to consume `useMember()` internally (unless an explicit override is passed) so every page (`HomeView`, `AuthSplitLayout`, `AccountView`) shares live session state automatically:
     - While `loading`: render a subtle `.kix-header-skeleton` pill/circle in place of the account button (no logged-out flash).
     - When signed out: keep the existing `User` icon button linking/navigating to `/sign-in` (or `onOpenProfile`).
     - When signed in: render a clean avatar/initials chip (`member?.photoUrl` or first letter of `displayName`, plus chevron/name on desktop) that toggles an accessible dropdown menu (`aria-expanded`, `Escape` and outside-click close) with member name/email header, `My account` (`/account`), and `Sign out` (`logout('/')`).
   - Add `.kix-account-menu`, `.kix-account-trigger`, `.kix-account-avatar`, `.kix-account-dropdown`, and `.kix-header-skeleton` styles in `src/styles/global.css` using existing tokens.

5. **Simple Account Page (`src/pages/account.astro`, `src/components/account/AccountView.tsx`):**
   - `src/pages/account.astro` renders `Layout.astro` (`title="My Account — Kix"`) with `<AccountView client:load />`.
   - `AccountView` renders inside the Kix chrome (`SiteHeader` + `CartPreviewDrawer` + `SiteFooter` or focused clean page shell):
     - On mount/when `loggedIn`, checks `sessionStorage` for `kix.pendingProfileName` and auto-saves `{ firstName, lastName }` via `POST /api/members/profile`, then refreshes member state.
     - While `loading`: skeleton card.
     - When `!loggedIn`: friendly gated prompt ("Sign in to view your Kix account") with `Sign in` (`/sign-in?returnTo=/account`) and `Create account` (`/create-account`) buttons.
     - When `loggedIn`: profile card showing avatar/initials, `displayName`, `loginEmail`, `memberSince` (and honest notice if `member === null`), an editable `First name` & `Last name` form (`Save changes` with loading & inline success/error feedback), and a `Sign out` button.

## Steps

- [x] 1. Install Wix Members Area (`14cc59bc-f0b7-15b8-e1c7-89ce41d0e0c9`) on site `67675c33-2bde-407b-8961-be22f9710896` via `ExecuteWixAPI`. (check: `GetSiteContext` lists Wix Members Area)
- [x] 2. Deploy the `wix-headless-kit` Members data layer (`src/wix/*` + `src/hooks/members/useMember.ts`), add `@wix/members` to `package.json`, and install dependencies. (check: `npx tsc --noEmit -p tsconfig.json` compiles `src/wix/members/*` and `src/hooks/members/*`)
- [x] 3. Add `POST /api/members/recovery` and `POST /api/members/profile` server endpoints plus `sendPasswordRecovery` / `updateMemberProfile` helpers. (check: `npx tsc --noEmit -p tsconfig.json`)
- [x] 4. Update `SignInView.tsx` and `CreateAccountView.tsx` with real Wix login, signup, email verification, inline forgot password, Google OAuth, and pending profile name storage. (check: `npx tsc --noEmit -p tsconfig.json`)
- [x] 5. Add the live account menu + styles to `SiteHeader.tsx` and `src/styles/global.css`, and create `src/components/account/AccountView.tsx`, `src/pages/account.astro`, and `.account-*` styles in `src/styles/site.css`. (check: `npx tsc --noEmit -p tsconfig.json` and `npm run build`)
- [x] 6. Verify in dev server on `http://localhost:4321` at `1440x900` and `390x844` (visual comparison + interactive checks for `/`, `/sign-in`, `/create-account`, `/account`, forgot password, and signup/login route responses). (check: screenshots, DOM checks, and `npm run build` pass)

## Files

- Create: `src/wix/config.ts`, `src/wix/sdk.ts`, `src/wix/media.ts`, `src/wix/members/*`, `src/hooks/members/useMember.ts`
- Create: `src/pages/api/members/recovery.ts`, `src/pages/api/members/profile.ts`
- Create: `src/components/account/AccountView.tsx`, `src/pages/account.astro`
- Change: `package.json`, `package-lock.json`
- Change: `src/components/auth/SignInView.tsx`, `src/components/auth/CreateAccountView.tsx`, `src/components/auth/AuthSplitLayout.tsx`
- Change: `src/components/ui/react/SiteHeader.tsx`, `src/styles/global.css`, `src/styles/site.css`

## Acceptance criteria

- WHEN a visitor submits email/password on `/sign-in` or `/create-account` THE SITE SHALL post to `/api/auth/login` or `/api/auth/signup` and handle `SUCCESS` redirect, `EMAIL_VERIFICATION_REQUIRED` code entry (`/api/auth/verify-email`), `OWNER_APPROVAL_REQUIRED`, and `FAILURE` (including `captchaRequired`).
- WHEN a visitor clicks `Continue with Google` on `/sign-in` or `/create-account` THE SITE SHALL navigate to `/api/auth/login?idp=google&returnToUrl=...`.
- WHEN a visitor clicks `Forgot password?` on `/sign-in` and submits an email THE SITE SHALL switch inline to recovery mode and call `POST /api/members/recovery` to send a Wix password recovery email.
- WHEN a page with `SiteHeader` loads THE SITE SHALL render a header skeleton while checking session state, show the `User` icon linking to `/sign-in` for visitors, and show a member avatar/initials dropdown (`My account`, `Sign out`) for signed-in members.
- WHEN a visitor or member visits `/account` at `1440px` or `390px` THE SITE SHALL gate the profile behind auth state, display the member's real profile (`displayName`, `loginEmail`, `memberSince`), allow saving `firstName` and `lastName` via `POST /api/members/profile`, and allow signing out via `/api/auth/logout`.

## Verification

- `npx tsc --noEmit -p tsconfig.json`
- `npm run build`
- Live HTTP probes against `http://localhost:4321` for `/api/auth/signup`, `/api/auth/login`, `/api/members/recovery`, and `/api/members/profile` (unauthenticated `401` check).
- Headless browser screenshots & DOM checks at `1440x900` and `390x844` on `/`, `/sign-in` (including inline Forgot password mode), `/create-account`, and `/account` (logged-out gate + zero horizontal overflow).

## Risks and open questions

- **Dashboard settings owned by the user:** Signing up with email/password requires disabling reCAPTCHA under **Settings → Member signup** in the Wix Dashboard (`-19971` is currently active), and `Continue with Google` requires Google social login to be enabled in the Wix Dashboard.
- **No Wix AI credits or release:** This plan spends zero Wix AI credits and does not run `wix release` (local verification on port 4321 first).

## Result

- Installed Wix Members Area (`14cc59bc-f0b7-15b8-e1c7-89ce41d0e0c9` + Site Members dependency `1a711f05-2040-47df-a9f0-4f9cddb4c3c6`) on site `67675c33-2bde-407b-8961-be22f9710896`, deployed the `wix-headless-kit` Members data layer (`src/wix/members/*`, `src/wix/sdk.ts`, `src/wix/config.ts`, `src/wix/media.ts`, `src/hooks/members/useMember.ts`), and installed `@wix/members`.
- Wired `/sign-in` and `/create-account` to `@wix/astro`'s `/api/auth/login`, `/api/auth/signup`, `/api/auth/verify-email`, and Google OAuth (`/api/auth/login?idp=google`), added `POST /api/members/recovery` (for inline Forgot password) and `POST /api/members/profile` (authenticated `updateMember` for saving first/last name on `/account` and post-signup), added a live session account dropdown in `SiteHeader.tsx`, and built `/account`.
- Differed from plan: `deploy.mjs members --stack lib` wrote `WIX_CLIENT_ID` into `src/wix/config.ts`, which was reset to `null` so `@wix/astro` keeps ambient auth; `AuthSplitLayout.tsx` needed no edits because `SiteHeader.tsx` consumes `useMember()` directly; `npx astro dev stop` in Astro 5 starts a dev server rather than stopping an existing one, so stale servers on port 4321 are stopped by PID.
- Lesson: Always reset `WIX_CLIENT_ID = null` in `src/wix/config.ts` after running `deploy.mjs --stack lib` on a Wix-managed Astro project, and disable signup reCAPTCHA in Wix Dashboard (`Settings → Member signup`) unless adding a CAPTCHA widget.
- One-shot prompt: "Wire Kix's `/sign-in` and `/create-account` pages to Wix Members (`@wix/astro` `/api/auth/*` + Google OAuth + email verification), add inline forgot password via Send Recovery Email, a live account menu in `SiteHeader`, and a `/account` page with editable first/last name and sign out."
