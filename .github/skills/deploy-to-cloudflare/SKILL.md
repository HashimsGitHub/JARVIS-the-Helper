---
name: deploy-to-cloudflare
description: Launch this app (JARVIS the Helper) on the user's own Cloudflare account, step by step, and turn on automatic deployment from their GitHub repository. Use when asked to deploy, launch, publish or host the app, to set up Workers Builds, or when a Cloudflare deploy or build fails.
---

# Deploy JARVIS the Helper to Cloudflare

Help a student deploy their own copy of this app, usually for the first time. Work through the steps
in order, run commands yourself, and confirm each check before continuing. Explain each step in plain
language. Stop only when the student needs to do something in their browser or make a decision.

## Safety rules

- Never ask for a password or API token in chat, and never print secrets.
- Never change app code, `wrangler.jsonc` or a migration just to make a deployment work.
- Never add a `database_id` to `wrangler.jsonc`; the database is found by name in the student's
  Cloudflare account.
- Never set, change or delete `PIN_PEPPER`. `npm run deploy` creates it once.
- Never run `wrangler delete` or `wrangler d1 delete` unless the student explicitly asks to remove
  their app and data.
- Never use Wrangler's `--temporary` option.
- Deploy with `npm run deploy`, not `npx wrangler deploy`.
- Use only the student's own repository and Cloudflare account. Do not deploy the template over the
  repository owner's live app.

## Step 0: Check the repository

```sh
node -v
gh repo view --json nameWithOwner,viewerPermission
```

Node must be **22.19 or newer**. `viewerPermission` must be `ADMIN` or `WRITE`. If the student is in
someone else's repository, ask them to use **Use this template** → **Create a new repository** and
open a Codespace in their new repository. Stop until they have done that.

## Step 1: Check Cloudflare setup

Ask the student to confirm:

1. They have a Cloudflare account. If not, direct them to
   [Cloudflare sign-up](https://dash.cloudflare.com/sign-up).
2. They confirmed their email address using Cloudflare's confirmation message.
3. They opened **Workers & Pages** and chose a `workers.dev` subdomain if Cloudflare prompted them.

Wait for confirmation before proceeding.

## Step 2: Install dependencies

```sh
npm install
```

Continue if the command completes without an npm error; warnings alone are not a blocker.

## Step 3: Sign in to Cloudflare

Run:

```sh
npx wrangler whoami
```

If it shows the intended account, confirm with the student and continue. Otherwise run this command
in a terminal that remains visible:

```sh
npx wrangler login --device --browser=false
```

Ask the student to open the printed address, enter the displayed code, sign in if prompted and select
**Allow**. The code expires after five minutes. Wait for `Successfully logged in`, then run
`npx wrangler whoami` again.

If more than one Cloudflare account is listed, ask which account to use. Set
`CLOUDFLARE_ACCOUNT_ID` to that account's ID in the same terminal before deployment.

## Step 4: First deployment

```sh
npm run deploy
```

The script creates the `jarvis-home` D1 database if needed, applies migrations, sets `PIN_PEPPER`
once and deploys the Worker. It is safe to retry after fixing a deployment error.

Success includes a URL like
`https://jarvis-the-helper.<subdomain>.workers.dev` and a `Current Version ID`. Save the exact URL
as `APP_URL`. If Cloudflare asks the student to choose a `workers.dev` subdomain, ask what name they
want and wait for them to finish.

If deployment fails, read the error above `Deploy stopped` and follow the troubleshooting table
below. Do not replace an existing `PIN_PEPPER`.

## Step 5: Check the app

Set `APP_URL` to the URL from Step 4 in the same terminal, then run:

```sh
export APP_URL=https://jarvis-the-helper.<subdomain>.workers.dev
curl -sS "${APP_URL}/api/account"
```

It should return `{"user":null}`. A new `workers.dev` address may take a few minutes to respond; if
needed, retry every 30 seconds for up to five minutes.

Give the student their app URL. Explain that they can create an account with a username and
four-digit PIN, and that a forgotten PIN cannot be recovered. To install, use **Install app** in
Android Chrome or **Share** → **Add to Home Screen** in iPhone Safari.

## Step 6: Enable automatic deployment

Only the student can connect the repository in their Cloudflare dashboard. Ask them to complete
these steps and wait for confirmation.

### A. Connect the repository

1. Open Cloudflare **Workers & Pages** and select the `jarvis-the-helper` Worker.
2. Open **Settings** → **Build** → **Connect**.
3. Choose GitHub, allow repository access if prompted, and select the student's repository.
4. Configure and save:
   - Production branch: `main`
   - Build command: empty
   - Deploy command: `npm run deploy` (replace the suggested `npx wrangler deploy`)
   - Root directory: `/`
   - Builds for non-production branches: off

### B. Allow the build to apply D1 migrations

1. In the same Build settings, note which API token the build uses.
2. Open the Cloudflare profile menu → **My Profile** → **API Tokens**.
3. Edit the token used by the build.
4. Add **Account** → **D1** → **Edit** permission.
5. Continue to the summary and update the token.

The account ID and token must remain in Cloudflare's build environment; never put them in the
repository. If the dashboard labels differ, ask the student to find the token associated with that
Worker build and grant the D1 permission required for migrations.

## Step 7: Verify a push deploys

Ask the student whether you may make and push a small visible change. Do not change or push files
without their approval. If they agree:

1. Make a small visible change, such as adjusting the `--primary` color in `public/styles.css`.
2. Commit and push it to `main`:

   ```sh
   git add public/styles.css
   git commit -m "Change the button colour"
   git push
   ```

3. Check the commit's check runs every 30 seconds for up to three minutes:

   ```sh
   gh api "repos/{owner}/{repo}/commits/$(git rev-parse HEAD)/check-runs" --jq '.check_runs[] | "\(.name): \(.status) \(.conclusion)"'
   ```

4. When a check succeeds, confirm the changed asset is served by `APP_URL` and ask the student to
   reload the app.

If no check appears after three minutes, the repository may not be connected; re-check Step 6A. Do
not say automatic deployment works unless the push deployment has succeeded.

## Troubleshooting

If a build fails, ask the student to open **Workers & Pages** → `jarvis-the-helper` →
**Deployments** → **View build history**, open the failed build and share the last 20 log lines.
Never ask them to share secrets.

| Message | What to do |
| --- | --- |
| `You are not signed in` or `set a CLOUDFLARE_API_TOKEN` | Repeat Step 3. Do not create a token for the student. |
| `verify your email` (code 10034) | Have the student confirm their Cloudflare email, then retry. |
| `workers.dev subdomain` (code 10063) | Have the student choose a subdomain under **Workers & Pages**, then retry. |
| `More than one account` | Set `CLOUDFLARE_ACCOUNT_ID` to the intended account ID, then retry. |
| `could not determine executable to run` | The deploy command is wrong; set it to `npm run deploy`. |
| `Authentication error` or `not authorized` in a build | Repeat Step 6B for the build's configured token. |
| `required secrets have not been set` | Confirm the deploy command is `npm run deploy`. |
| Worker name mismatch | Connect the repository to the `jarvis-the-helper` Worker. |
| Node.js version error | Use a Codespace with Node.js 22.19 or newer. |
| `PIN_PEPPER is missing but accounts already exist` | Stop. Do not set a replacement secret; explain the risk in [Developer Notes](../../../Developer_Notes.md). |

If automatic builds still fail after these checks, run `npm run deploy` from the student's Codespace
to update their app, and clearly state that automatic deployment is not verified.

## Finish

Report the app URL, whether the push deployment succeeded, and anything that could not be verified.
Offer to run `npx wrangler logout`, which removes this Codespace's access to the Cloudflare account.
