# JARVIS the Helper

A mobile web app (PWA) that helps you keep on top of household chores: a grocery list, appointments,
tasks and a medicine cabinet, with a summary of today on the Home screen.

**Live app:** https://jarvis-the-helper.hashim-hilal-0eb.workers.dev

## Install it on your phone

- **Android (Chrome):** open the live link, then menu ⋮ → **Install app** (or **Add to Home screen**).
- **iPhone (Safari):** open the live link, then **Share** → **Add to Home Screen**.

A forgotten PIN cannot be recovered: there is no email or phone number to reset it with.

## How it is built

| Part | What it is |
| --- | --- |
| `src/` | The Cloudflare Worker: accounts, API routing and shared helpers |
| `public/` | The app itself (plain HTML, CSS and JavaScript), served as Static Assets |
| `public/features/` | One folder per feature, plus `config.js`, the list of enabled features |
| `migrations/` | SQL files that create the D1 database tables |
| `tests/` | Playwright tests |

## Set up for development

You need Node.js 22 or newer.

```sh
npm install
npx playwright install --with-deps chromium webkit
npm run dev        # http://localhost:8787
```

`npm run dev` creates `.dev.vars` (a random local `PIN_PEPPER`, never committed) and applies the
database migrations to a local copy. Restart it after adding a migration.

## Deploy for the first time

This has been done for the live app. It is only needed again for a new Cloudflare account.

1. Sign in with `npx wrangler login --device`. (Or set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`;
   the token comes from the **Edit Cloudflare Workers** template, plus **Account → D1 → Edit**.)
2. Create the database: `npx wrangler d1 create jarvis-home`, and copy its name and `database_id` into
   `wrangler.jsonc`.
3. Create the tables: `npx wrangler d1 migrations apply DB --remote`
4. Deploy together with a new random `PIN_PEPPER` secret (it is never shown or saved):

   ```sh
   file=$(mktemp)
   node -e "console.log('PIN_PEPPER=' + require('node:crypto').randomBytes(32).toString('hex'))" > "$file"
   npx wrangler deploy --secrets-file "$file"
   rm "$file"
   ```

5. Put the address that was printed into `LIVE_URL` in `playwright.config.js` and at the top of this
   file, then commit and push those changes together with `wrangler.jsonc`.

Do not change `PIN_PEPPER` later: every PIN is checked against it, so nobody could log in any more.

## Automatic deployment (Workers Builds)

In the Cloudflare dashboard: **Workers & Pages** → **jarvis-the-helper** → **Settings** → **Build** →
**Connect**, then choose this repository and use:

| Setting | Value |
| --- | --- |
| Git branch | `main` |
| Build command | leave empty |
| Deploy command | `npm run deploy` |
| Root directory | `/` |
| Builds for non-production branches | off |

`npm run deploy` applies new migrations and then deploys. The token that Workers Builds creates for
itself **cannot** change D1, so add **Account → D1 → Edit** to it: **My Profile** → **API Tokens** →
the build token → **Edit**. Without it the build stops at the migration step and the old version
stays live.

## Testing

```sh
npm test           # against a local copy (starts it if needed)
npm run test:live  # against the live site, on Android and iPhone profiles
```

To test another address: `LIVE_URL=https://example.workers.dev npm run test:live`.

The tests only create accounts named `test_<timestamp>` and delete them afterwards. Screenshots of
every screen are saved in `screenshots/`. The per-IP rate limits are only tested locally, because
testing them live would block your own connection. The site allows 30 registrations per hour and 30
failed log-ins per 15 minutes from one address, so **wait 15 minutes between live runs**, or they
fail with "Too many attempts". Server-only tests (tagged `@api`) run on the Android profile only.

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

