Implement the PostHog analytics events shown in my PostHog implementation report in the existing Kix project.

First, inspect the existing codebase, especially:
- AGENTS.md
- posthog-warehouse-report.md
- src/scripts/
- auth-form.ts
- account.ts
- member-store.ts
- package.json
- Existing Wix Members authentication implementation.

Do not rewrite existing authentication logic or break any working Wix functionality.

## 1. Implement these six PostHog events

Add the following events with the exact event names and trigger conditions:

1. `member_sign_in_completed`
   - Fire when the sign-in form successfully completes and returns a successful redirect result.
   - Include both email/password login and Continue with Google login.
   - Do not fire for failed login attempts.

2. `member_registration_submitted`
   - Fire when create-account submission succeeds.
   - Include successful outcomes such as email verification, pending approval, or redirect.
   - Do not fire when registration fails.

3. `email_verification_completed`
   - Fire when the user enters a valid email verification code and Wix accepts it.

4. `password_reset_requested`
   - Fire when the forgot-password request succeeds and the reset email is sent.
   - Never include the user's email address in event properties.

5. `profile_name_updated`
   - Fire when a user's name is successfully saved on the account page.
   - Never include the actual name in event properties.

6. `member_sign_out_requested`
   - Fire when the user clicks the sign-out button, before the logout request executes.

## 2. Centralized analytics implementation

Create or update:

`src/scripts/analytics.ts`

Requirements:
- Use `posthog-js` for browser analytics.
- Implement one centralized `track()` wrapper.
- Keep all event tracking calls inside this wrapper.
- Pin PostHog `defaults` to a dated value supported by the installed SDK.
- Configure `before_send` to mask `$referrer`.
- Handle missing PostHog configuration gracefully.
- Analytics failures must never interrupt authentication, navigation, or other UI operations.
- Avoid duplicate event tracking.
- Do not initialize PostHog multiple times.

## 3. Privacy and security requirements

The previous implementation report identified privacy violations. Fix them.

- Never send email addresses, names, passwords, verification codes, phone numbers, or user-typed text to PostHog.
- Do not include personal information in event properties.
- Do not send authentication tokens, API keys, or session data.
- Do not send Wix member email or name through `identify()`.
- If user identity is needed, use the Wix member ID as the pseudonymous identifier, subject to the project's privacy requirements.
- Avoid unnecessary personal data collection.
- Follow the existing AGENTS.md analytics conventions.

## 4. PostHog logs (not events)

Implement structured diagnostic logging for authentication outcomes, but keep logs separate from analytics events.

Use these log messages:

- `authentication flow completed` (info)
- `authentication flow rejected` (warn)

Use appropriate structured fields:
- `auth_flow`: sign-in, create-account, forgot, or email_verification.
- `outcome`: redirect, verify-email, pending-approval, or sent for successful flows.
- For rejected flows, use the error category such as wrong-credentials, email-taken, invalid-email, weak-password, reset-required, captcha, bad-code, code-expired, or unknown.

Never log passwords, tokens, verification codes, emails, names, or other sensitive information.

## 5. Environment configuration

Inspect the existing environment configuration.

- Add the required PostHog environment variable placeholders if missing.
- Use the appropriate public environment variable for the PostHog project key and host.
- Never expose secret API keys in frontend code.
- Update `.env.example` if it exists.
- Do not overwrite existing environment values.

## 6. Testing and verification

After implementation:

1. Verify all six events fire under their specified conditions.
2. Verify failed authentication does not trigger success events.
3. Verify Google sign-in is tracked.
4. Verify email verification and password reset tracking.
5. Verify profile name update and sign-out tracking.
6. Verify no PII is sent to PostHog.
7. Verify analytics failures never block the UI.
8. Run the existing build, type checks, and relevant tests.
9. Fix any errors introduced by your changes.

## 7. Final report

When finished, provide:

- All files created or modified.
- The implementation details of each of the six events.
- The exact trigger condition for every event.
- The event properties being sent.
- Privacy and security measures implemented.
- Any environment variables I need to configure.
- Build and test results.
- Any remaining manual setup steps in PostHog.

IMPORTANT:
- Work with the existing project architecture.
- Reuse the existing Wix Members authentication functions.
- Do not replace Wix authentication with another authentication provider.
- Do not modify the existing Wix Data Warehouse configuration.
- Do not invent successful test results.
- Implement the changes in the project, not just explain how to implement them.