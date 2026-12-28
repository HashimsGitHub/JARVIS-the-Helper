---
name: deploy-to-cloudflare
description: Deploy this app (JARVIS the Helper) to the user's own Cloudflare account and set up automatic deployment from their GitHub repository. Use when asked to deploy, publish or host the app, to set up Workers Builds, or when a Cloudflare deploy or build fails.
---

# Deploy to Cloudflare

The user is probably a student deploying their own copy for the first time. Run commands yourself.
Stop only when they must click something, and then give numbered steps with exact button names.
The full guide is in [README.md](../../../README.md#deploy-your-own-copy).

## Rules

- Never ask the user to paste a token or password into the chat, and never print secrets.
- Never change, delete or regenerate `PIN_PEPPER` on an app that has accounts.
- Never edit a migration that has been deployed, or write one that drops or empties a table.
- Do not add a `database_id` to `wrangler.jsonc`: the database is found by its name in the user's account.
- Do not run `wrangler delete` or `wrangler d1 delete` unless the user clearly asks to remove their app.

## Steps

1. **Install:** `npm install`
2. **Check the sign-in:** `npx wrangler whoami`. If not signed in, run `npx wrangler login --device`
   and ask the user to open the link, check the code and click **Allow**. They need a Cloudflare
   account with a confirmed email address first.
3. **Confirm the account** shown by `whoami` is the one they want. If there are several, ask which,
   and set `CLOUDFLARE_ACCOUNT_ID`.
4. **Deploy:** `npm run deploy`. It creates the database if needed, applies migrations, creates
   `PIN_PEPPER` if the app does not have one, and deploys. If it asks for a `workers.dev` subdomain,
   let the user choose it.
5. **Verify** with the printed address: `curl -s <url>/api/account` must return `{"user":null}`.
   Give the user the address and how to install it on a phone (README, "Install it on your phone").
6. **Automatic deployment:** the user must do this in the dashboard. Give them README "Step 4" in
   full. The two things people miss:
   - Deploy command must be `npm run deploy`.
   - The build token needs **Account → D1 → Edit** added.
7. **Prove it:** after they confirm, push a small change and check the build succeeded:
   `gh api repos/{owner}/{repo}/commits/{sha}/check-runs --jq '.check_runs[] | .name, .conclusion'`.

## When a build fails

Wrangler's sign-in cannot read Workers Builds logs. Ask the user for the last 20 lines of the log
(**Deployments** → **View build history** → the failed build), then use the table in README
"If something goes wrong".

## Optional: test their live app

Only if asked. It creates and deletes `test_…` accounts on the app at `LIVE_URL`:

```sh
npx playwright install --with-deps chromium webkit
LIVE_URL=https://their-app.workers.dev npm run test:live
```
