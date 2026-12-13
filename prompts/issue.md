# Login Feature Debugging & Profile Section Development

Please thoroughly inspect my existing website and complete the following tasks.

## 1. Verify and Fix the Login Feature

First, investigate why the Login feature is not working.

Check the complete authentication flow:

- Login page UI and form functionality.
- Email and password authentication.
- Login button functionality.
- Form validation and error messages.
- Backend API and database integration.
- Authentication provider configuration.
- Session management and token handling.
- Redirect after successful login.
- Logout functionality.
- Protected routes and authentication persistence.
- Forgot password functionality, if available.
- Registration and sign-up integration.

Identify the actual root cause of every issue and fix it.

Ensure:
- Users can successfully log in with valid credentials.
- Invalid credentials display appropriate error messages.
- Users remain logged in after refreshing the page.
- Unauthenticated users cannot access protected pages.
- Users are redirected appropriately after login.
- Logout properly terminates the session.
- No dummy authentication or hardcoded credentials are used.

## 2. Verify Whether the Profile Section Exists

Inspect the complete project and determine whether the Profile section has already been developed.

Check:
- Profile page and routing.
- Profile navigation entry.
- Authentication integration.
- User data retrieval.
- Profile editing functionality.
- Database integration.
- User-specific information.

Do not consider a static UI or placeholder as a completed profile section.

## 3. Build the Profile Section If Missing or Incomplete

If the Profile section does not exist or is incomplete, develop it.

Include:

- User profile image/avatar.
- Full name.
- Email address.
- Relevant account information.
- Edit Profile functionality.
- Update profile image functionality, if supported.
- Editable user details.
- Save Changes and Cancel buttons.
- Form validation.
- Loading, success, and error states.
- Integration with the existing authentication and database.

Important:
- Display the currently authenticated user's actual information.
- Save profile updates permanently.
- Ensure users can only view and update their own profiles.
- Connect the Profile section to the existing login system.

## 4. Maintain the Existing Website Design

Follow the existing website's design system completely.

- Maintain the existing colors, typography, spacing, buttons, cards, and shadows.
- Reuse existing components.
- Match the existing navbar, footer, and page layouts.
- Make the Profile section look like a natural part of the website.
- Do not introduce an unrelated dashboard design.
- Ensure responsive layouts for desktop, tablet, and mobile.

## 5. Test the Complete Authentication Flow

Test the following scenarios:

1. New user registration.
2. Login with valid credentials.
3. Login with invalid credentials.
4. Empty form submission.
5. Session persistence after refresh.
6. Accessing protected pages without login.
7. Redirecting after successful login.
8. Profile information loading.
9. Editing and saving profile details.
10. Logout functionality.
11. Accessing the profile after logout.

Fix all issues discovered during testing.

## 6. Final Requirements

Before implementation, inspect the complete project structure and understand the existing architecture.

Do not rewrite unrelated components or damage existing features.

Do not use dummy data or fake API responses.

Actually implement the required functionality instead of only suggesting changes.

Run the available lint, type-check, tests, and production build.

At the end, provide a report explaining:
- Why the Login feature was not working.
- Root causes and fixes.
- Whether the Profile section existed previously.
- What profile functionality was implemented.
- Files modified.
- Tests performed and their results.

**Final Goal:** A fully functional Login and authentication system connected to a complete, responsive Profile section that matches the overall design of my existing website.