# JARVIS the Helper: Copilot instructions

JARVIS the Helper is a small, mobile-first household-organizing PWA and a student template. Keep
changes focused, match existing patterns, and avoid adding dependencies or features unless requested.
Treat the running implementation as the source of truth; update documentation when behavior changes.

## Stack and architecture

- One Cloudflare Worker serves the plain HTML, CSS and JavaScript app as Static Assets.
- Cloudflare D1 stores account and feature data; schema changes use numbered SQL files in
  `migrations/`.
- `src/` handles Worker requests, authentication and shared server helpers. `public/` contains the
  browser app.
- Each enabled feature lives in `public/features/<id>/` and has a `screen.js`, `card.js` and
  `routes.js`. `public/features/config.js` is the list that drives navigation, API routes and Home
  cards.
- Use `npm run dev` for local work, `npm test` for the local Playwright suite and
  `LIVE_URL=https://your-worker.your-subdomain.workers.dev npm run test:live` only for the owner's
  own deployment.
- Use `npm run deploy` to deploy. It applies remote D1 migrations before publishing. Do not bypass
  the script with a direct deployment command.

## App behavior

- The bottom navigation has Home, Grocery, Calendar, Tasks and Medicine. Home summarizes today's
  groceries, appointments, due or overdue tasks, and expired or soon-to-expire medicine.
- "Today" is computed on the user's device. Keep dates in feature summaries consistent with that
  local date.
- The interface is mobile-first, with a centered phone-width layout on desktop, fixed bottom
  navigation, safe-area support and touch targets of at least 44 px.
- A background video has sound and playback controls. Respect reduced-motion preferences and keep
  the `HomeSweetHome.webp` still-image fallback. The video is intentionally excluded from the offline
  cache.
- The PWA caches app files and the still background image, never API responses. Keep offline status
  messages clear; household data operations require a network connection.

## Accounts and security

- Registration uses a username and four-digit PIN only; no email or phone number. New usernames are
  3–10 letters, numbers or underscores, unique without regard to case. Login accepts usernames up
  to 20 characters for existing accounts.
- PIN fields must remain masked, use `inputmode="numeric"` and be limited to four digits. Ask for
  PIN confirmation at registration.
- Never store a PIN in plain text. The server uses HMAC-SHA-256 with a per-user salt and the
  `PIN_PEPPER` Worker secret.
- Five wrong PINs lock an account for 15 minutes. Login and registration are also limited per IP.
- Session cookies are random, HttpOnly, Secure and SameSite=Strict. Keep all data access scoped to
  the authenticated user.
- Do not print, commit, or expose secrets. Never replace or delete an existing `PIN_PEPPER`; doing
  so prevents existing users from logging in.
- Keep account actions for log out, change PIN and delete account. Account deletion must cascade to
  feature data.

## Feature and database changes

- Keep each feature self-contained. Add or remove its ID in `public/features/config.js` to enable or
  disable it; disabling hides it without deleting its data.
- Add schema changes as a new sequential migration. Never edit a migration already deployed, or
  drop/empty existing user data. Feature tables must reference users with `ON DELETE CASCADE`.
- Validate input at the API boundary, use parameterized D1 statements, and return errors using the
  existing error helpers. Never trust a client-supplied user ID.
- Update directly related tests and documentation when behavior changes.

## Checks and documentation

- Run the smallest relevant Playwright test or `npm test` for behavior changes. For a live deployment,
  use only an explicitly configured `LIVE_URL` belonging to the owner; tests create disposable
  `test_<timestamp>` accounts.
- Tests check mobile layouts, navigation, account flows, data isolation, PWA caching and offline
  behavior. Preserve coverage for these invariants when changing their code.
- Keep the student setup and feature-extension guide in [Developer Notes](../Developer_Notes.md) and
  the user-facing overview in [README](../README.md) accurate.
- For a new deployment, follow
  [the Cloudflare deployment skill](skills/deploy-to-cloudflare/SKILL.md). Stop for student action
  when dashboard access or confirmation is needed.
