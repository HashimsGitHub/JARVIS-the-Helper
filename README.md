# JARVIS the Helper

A mobile web app (PWA) that helps you keep on top of household chores: a grocery list, appointments,
tasks and a medicine cabinet, with a summary of today on the Home screen.

This repository is a template: you can run your own copy on your own GitHub and Cloudflare accounts.

## Deploy your own copy

You need a free [GitHub](https://github.com) account and a free
[Cloudflare](https://dash.cloudflare.com/sign-up) account. You do **not** need to edit any files.

If you use GitHub Copilot, you can also open Copilot Chat in your Codespace and ask
*"Help me deploy this app to Cloudflare"*. It follows the steps below with you.

### Step 1: Make your own repository

At the top of this repository on GitHub, click **Use this template** → **Create a new repository**.

### Step 2: Get your Cloudflare account ready

1. Sign up at [dash.cloudflare.com](https://dash.cloudflare.com) and confirm your email address.
2. In the dashboard, open **Workers & Pages**. If it asks you to choose a `workers.dev` subdomain,
   choose one. It becomes part of your app's address.

### Step 3: Deploy from a Codespace

In **your** repository, click **Code** → **Codespaces** → **Create codespace on main**. In the
terminal, run:

```sh
npm install
npx wrangler login --device
npm run deploy
```

At the sign-in step, open the link it shows, check the code matches and click **Allow**.

`npm run deploy` creates your database, creates its tables, creates a secret called `PIN_PEPPER` and
publishes the app. At the end it prints your address, like
`https://jarvis-the-helper.your-subdomain.workers.dev`. That is your app. Open it and create an account.

### Step 4: Deploy automatically on every push

These steps are done in the Cloudflare dashboard.

**Connect your repository**

1. Go to **Workers & Pages** → **jarvis-the-helper** → **Settings** → **Build** → **Connect**.
2. Sign in to GitHub if asked, allow Cloudflare to see your repository, and select it.
3. Use these settings, then save:

| Setting | Value |
| --- | --- |
| Git branch | `main` |
| Build command | leave empty |
| **Deploy command** | **`npm run deploy`** (not the suggested `npx wrangler deploy`) |
| Root directory | `/` |
| Builds for non-production branches | off |

You do not need to add any build variables or secrets.

**Let the build change your database**

The token Cloudflare creates for builds is not allowed to use D1 databases, so add that permission:

1. On the same **Build** settings page, note the name of the **API token**.
2. Click your profile icon → **My Profile** → **API Tokens**.
3. Find that token, click its **⋯** menu → **Edit**.
4. Under **Permissions**, click **+ Add more** and choose **Account** → **D1** → **Edit**.
5. Click **Continue to summary** → **Update token**.

**Check that it works**

Make a small change (for example in `public/styles.css`), commit it and push to `main`. In
**Workers & Pages** → **jarvis-the-helper** → **Deployments** → **View build history**, the newest
build should succeed, and your change should appear in the app.

### If something goes wrong

| What you see | What to do |
| --- | --- |
| `could not determine executable to run` | The deploy command says `npx run deploy`. Change it to `npm run deploy`. |
| `Authentication error` or `not authorized` in a build | Add **D1 → Edit** to the build token (Step 4). |
| `required secrets have not been set` | The deploy command is not `npm run deploy`. |
| The build says the Worker name does not match | Name the Worker `jarvis-the-helper`, or change `name` in `wrangler.jsonc` to match. |
| `More than one account available` | Run `export CLOUDFLARE_ACCOUNT_ID=your-account-id` (shown in **Workers & Pages**), then deploy again. |
| The sign-in code expired | Run `npx wrangler login --device` again. |

To see why a build failed, open it in **View build history** and read the last lines of its log.

### About `PIN_PEPPER`

It is a secret that every PIN is checked against. `npm run deploy` creates it once and then leaves it
alone. **Do not change or delete it**, or nobody can log in. If it is lost after accounts exist, the
deploy stops and says so. You can set a new one with
`openssl rand -hex 32 | npx wrangler secret put PIN_PEPPER`, but existing PINs will no longer work.

### Removing your copy

This deletes the app and **all its data**:

```sh
npx wrangler delete
npx wrangler d1 delete jarvis-home
```

## Install it on your phone

- **Android (Chrome):** open your app's address, then menu ⋮ → **Install app** (or **Add to Home screen**).
- **iPhone (Safari):** open your app's address, then **Share** → **Add to Home Screen**.

A forgotten PIN cannot be recovered: there is no email or phone number to reset it with.

## How it is built

| Part | What it is |
| --- | --- |
| `src/` | The Cloudflare Worker: accounts, API routing and shared helpers |
| `public/` | The app itself (plain HTML, CSS and JavaScript), served as Static Assets |
| `public/features/` | One folder per feature, plus `config.js`, the list of enabled features |
| `migrations/` | SQL files that create the D1 database tables |
| `scripts/deploy.js` | What `npm run deploy` does |
| `tests/` | Playwright tests |

## Set up for development

You need Node.js 22 or newer (a Codespace has it).

```sh
npm install
npx playwright install --with-deps chromium webkit
npm run dev        # http://localhost:8787
```

`npm run dev` creates `.dev.vars` (a random local `PIN_PEPPER`, never committed) and applies the
database migrations to a local copy. Restart it after adding a migration.

## Testing

```sh
npm test                                                             # against a local copy
LIVE_URL=https://jarvis-the-helper.your-subdomain.workers.dev npm run test:live   # against your live app
```

The live tests run on Android and iPhone profiles. They only create accounts named `test_<timestamp>`
and delete them afterwards. Screenshots of every screen are saved in `screenshots/`. The per-IP rate
limits are only tested locally, because testing them live would block your own connection. The site
allows 30 registrations per hour and 30 failed log-ins per 15 minutes from one address, so **leave an
hour between full live runs**, or they may fail with "Too many attempts". Server-only tests (tagged
`@api`) run on the Android profile only.

## Changing features

Each feature is a folder in `public/features/` with three files:

- `screen.js`: its screen, plus the label and icon for the bottom button
- `card.js`: its summary card on the Home screen
- `routes.js`: its API (runs on the server and is never sent to the phone)

The file `public/features/config.js` lists the features that are switched on. The bottom buttons, the
API and the Home cards are all built from that list, in that order.

### Disable a feature

Delete its name from the list in `config.js`, then commit and push. It disappears from the app.
**Nothing is deleted from the database**: put the name back and the data is there again.

### Add a feature

1. Copy the `tasks` folder to a new folder, for example `public/features/bills/`, and change the three
   files to suit. In `routes.js`, name your new table and list its fields.
2. Add a new SQL file in `migrations/` with the next number, for example `0006_bills.sql`. Copy
   `0004_tasks.sql`, and keep the `user_id ... ON DELETE CASCADE` line so that deleting an account also
   deletes this data.
3. Add `'bills'` to the list in `config.js`.
4. Run `npm run dev`, try it, then commit and push.

The bottom bar has room for Home and about five or six features.

### Remove a feature

Delete its name from `config.js` and delete its folder. Leave its file in `migrations/` and its data
in the database.

After adding, removing or disabling a feature, update the tests that expect the four current ones.

### Database rules

Migrations only ever add things. Never edit a migration that has been deployed, and never write one
that drops or empties a table. To change something, add a new numbered file.

## Security in brief

- PINs are stored only as HMAC-SHA-256 hashes with a per-user salt and the `PIN_PEPPER` secret.
- Five wrong PINs lock an account for 15 minutes; each IP address is also rate limited.
- Sessions are random tokens in `HttpOnly`, `Secure`, `SameSite=Strict` cookies, lasting 30 days.
- Every database query is limited to the signed-in user.
- A 4-digit PIN is short. Do not store anything here that would be harmful if someone guessed it.

