# JARVIS the Helper: Developer Notes

JARVIS the Helper is a small, mobile-first PWA for groceries, appointments, tasks and a medicine
cabinet. This repository is designed to be copied as a starting point for your own household app.

**Live demo:** [https://jarvis-the-helper.hashim-hilal-0eb.workers.dev/](https://jarvis-the-helper.hashim-hilal-0eb.workers.dev/)

## Publish your own copy

You need a GitHub account, a Cloudflare account and a GitHub Codespace. No email service, API token
or manual database setup is required for the first deployment.

### 1. Create your repository

1. On GitHub, choose **Use this template** → **Create a new repository**. If that option is not
   available, fork the repository.
2. Choose a repository name and create it.
3. Open your new repository and confirm its page shows your GitHub account or organization.

### 2. Prepare Cloudflare

1. [Create a Cloudflare account](https://dash.cloudflare.com/sign-up), if you do not already have
   one.
2. Confirm the email address using Cloudflare's confirmation message.
3. In the Cloudflare dashboard, open **Workers & Pages**. If prompted, choose a `workers.dev`
   subdomain for your account.

### 3. Open a Codespace

In your repository, select **Code** → **Codespaces** → **Create codespace on main**. Wait for the
editor and terminal to finish loading.

### 4. Deploy the app

**Recommended: use the deployment skill.** Open Copilot Chat in Agent mode and run
`/deploy-to-cloudflare`. Follow its prompts; it will stop when you need to complete a step in the
Cloudflare dashboard. If the command is not offered, ask Copilot to read
`.github/skills/deploy-to-cloudflare/SKILL.md` and follow it.

**Or deploy from the terminal:**

```sh
npm install
npx wrangler login --device --browser=false
npm run deploy
```

Open the address printed by Wrangler. The first deployment creates the `jarvis-home` D1 database,
applies the SQL migrations, creates the `PIN_PEPPER` secret once and deploys the Worker with its
static app files. Later deploys apply new migrations before publishing. The deployment script does
not replace an existing `PIN_PEPPER`.

Create an account on your new app to check it. Usernames are 3–10 letters, numbers or underscores;
choose and keep your four-digit PIN safe because it cannot be reset.

### 5. Enable automatic deployment

In Cloudflare, connect your Worker to the GitHub repository under the Worker **Settings** → **Build**
settings. Choose GitHub and your repository, then set:

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Build command | Leave empty |
| Deploy command | `npm run deploy` |
| Root directory | `/` |
| Builds for non-production branches | Off |

Cloudflare Workers Builds supplies the build token. Make sure that token has **Account → D1 → Edit**
permission so the deployment can apply migrations. Do not paste credentials into source files,
commits or chat.

To confirm automatic deployment, make a small visible change, commit and push it to `main`, and
check the Worker deployment history. Reload your app and confirm the change is live. A successful
local deployment does not by itself prove that automatic builds are configured.

### Troubleshooting deployment

| Message or symptom | What to check |
| --- | --- |
| Not signed in to Cloudflare | Run `npx wrangler login --device --browser=false` in the Codespace. |
| Email verification required | Confirm your email in Cloudflare, then retry. |
| Workers Builds cannot access D1 | Add **Account → D1 → Edit** to the token configured for that build. |
| More than one Cloudflare account | Set `CLOUDFLARE_ACCOUNT_ID` to the intended account ID in the terminal or build environment. |
| Worker name mismatch | Connect the repository to the Worker named `jarvis-the-helper`. |
| Missing `PIN_PEPPER` after accounts exist | Stop and preserve the existing secret. Replacing it prevents current users from logging in. |

Cloudflare may adjust dashboard labels. If a build fails, open the failed build's log in the
Cloudflare dashboard and review the last error before changing settings.

### Protect the `PIN_PEPPER` secret

`PIN_PEPPER` is needed to verify account PINs. The deployment script generates it on the first
deployment and leaves it unchanged on later deployments. Keep the secret in Cloudflare; do not
commit it or casually change or delete it. If it is lost after accounts have been created, those
accounts cannot authenticate with their existing PINs.

### Remove your deployment

Deleting the Worker and its D1 database permanently deletes the app and its account data. Only do
this when you intentionally want to erase your deployment. Wrangler's commands are:

```sh
npx wrangler delete
npx wrangler d1 delete jarvis-home
```

## Local development

The project uses Node.js 22.19 or newer, Wrangler, Cloudflare Workers with Static Assets, and D1.
The front end is plain HTML, CSS and JavaScript ES modules; there is no UI framework.

```sh
npm install
npx playwright install --with-deps chromium webkit
npm run dev
```

Open <http://localhost:8787>. `npm run dev` creates a random local `PIN_PEPPER` in `.dev.vars` if
needed, applies migrations to the local D1 database and starts Wrangler. `.dev.vars` is local and
must not be committed. Restart the dev server after adding a migration.

## Tests

Run the local Playwright suite with:

```sh
npm test
```

To test your deployed copy, set `LIVE_URL` to your own HTTPS Worker address:

```sh
LIVE_URL=https://your-worker.your-subdomain.workers.dev npm run test:live
```

The live suite uses Android and iPhone browser profiles; server-only API tests run once. Tests use
disposable `test_<timestamp>` accounts and save UI screenshots in `screenshots/`. Per-IP rate limits
are tested locally rather than against the live service. The app allows 30 login attempts per
15 minutes and 30 registration attempts per hour from one IP address, so repeated live runs may
need to wait for the applicable limit window.

Never point live tests at another person's deployment or use a real account. Review screenshots and
test output before considering a change complete.

## Project layout

| Path | Purpose |
| --- | --- |
| `src/` | Worker request handling, authentication and shared server helpers |
| `public/` | Browser app, styles, icons, manifest, background assets and service worker |
| `public/features/` | Feature screens, Home summary cards and feature API routes |
| `public/features/config.js` | The single list of enabled features |
| `migrations/` | Numbered SQL migrations for Cloudflare D1 |
| `scripts/deploy.js` | Creates the database if needed, applies migrations, sets the initial secret and deploys |
| `tests/` | Playwright account, feature, UI, security and PWA tests |

## Add, disable or remove a feature

Each feature has a folder in `public/features/<feature-id>/` containing:

- `screen.js` — the feature screen and its navigation label/icon
- `card.js` — the Home summary card
- `routes.js` — the feature's server-side API routes

`public/features/config.js` lists the enabled feature IDs. The app builds its navigation, API
routes, and Home summary cards from that list.

### Disable a feature

Remove its ID from `public/features/config.js` and deploy. The feature disappears from the UI and
API, but its database data and migration remain. Add the ID back to re-enable it.

### Add a feature

1. Copy an existing feature folder, such as `public/features/tasks/`, and update its screen, card and
   routes for your new feature.
2. Add a new, sequentially numbered migration in `migrations/` for its table. Include a `user_id`
   foreign key with `ON DELETE CASCADE` so account deletion removes that user's feature data.
3. Add the new feature ID to `public/features/config.js`.
4. Update tests that cover enabled features, then run `npm test`.
5. Deploy with `npm run deploy`; it applies migrations before deploying.

### Remove a feature

Remove its ID from `public/features/config.js` to hide it. You may then remove its feature folder,
but keep already-deployed migrations and database tables so existing data is not destroyed. A
future migration must not wipe user data.

## Data and account safety

- A PIN is stored as an HMAC-SHA-256 hash with a per-user salt and the server-side `PIN_PEPPER`.
- Five wrong PIN attempts lock the account for 15 minutes. Login and registration requests are also
  rate-limited by IP address.
- Session cookies are random, HttpOnly, Secure and SameSite=Strict; sessions last 30 days.
- Feature database queries are scoped to the signed-in user. Deleting an account cascades to its
  feature data.
- The service worker caches app files and the still background image only. It never caches API
  responses. The background video and data operations need a network connection.
- A four-digit PIN is not suitable for highly sensitive information.

For a plain-language overview and live demo, see [README](README.md).
