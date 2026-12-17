> **16 December status** - This setup is complete. Preserve both current accounts and guest history. Never rerun initialization or the historical test sequence against this project. See [final evidence](LAUNCH_HANDOVER.md). The new disposable registration has synced empty, alongside the preserved first account.

> **16 December update** - Setup and both migrations are complete on staging. Use the [current checklist](LAUNCH_HANDOVER.md#one-staging-checklist) for real user tests. Sections 1 and 2 below are historical. Do not repeat them.

# Marvel-Nexus-staging verification

Use only the new Free project in Mumbai. Check the **project name** before each dashboard action. The original Marvel-Nexus project is out of scope. Use synthetic progress and Google test accounts. Keep credentials, callback query strings, session data and database connection details out of chat and Git.

## 1. Initialize the empty project once

From the repository root in PowerShell run `node scripts/staging-sql.mjs | Set-Clipboard`. This only copies SQL. Open **Marvel-Nexus-staging → SQL Editor → New query**. Paste the complete script, clear any partial selection and run once.

The script refuses projects with Auth users, public app tables or the private schema. It installs the legacy fixture, rehearses the migration under a savepoint, checks rollback, reapplies the migration, verifies grants and RLS, then commits in staging. The deletion function is defined but no account is deleted. Expect **STAGING_SCHEMA_OK** and **accounts = 0**. On an error, stop and report the redacted message. If the result is unclear, do not rerun. Check the tables and functions first.

## 2. Configure only staging

1. Open **Project Settings → API Keys** and locate the publishable key. Copy the project URL from the staging project overview. Open the ignored `.env.staging.local` in your editor and paste the URL after `VITE_SUPABASE_URL=` and the publishable key after `VITE_SUPABASE_PUBLISHABLE_KEY=`. Save. Keep `.env.local` intact. Do not add a secret key, database password, Google credentials or TMDB token.
2. Under **Authentication → URL Configuration**, set Site URL to `http://127.0.0.1:43841`. Add the exact redirect `http://127.0.0.1:43841/my-nexus`. Use this same host and port throughout the test. [Redirect guidance](https://supabase.com/docs/guides/auth/redirect-urls)
3. In **Authentication → Sign In / Providers → Google**, copy the displayed provider callback. In a separate staging Google Cloud project, open **Google Auth Platform → Audience**. Set External and Testing, add the two test accounts, and complete required branding and basic identity scopes. Keep production consent settings unchanged. Do not enable billing.
4. Under **Clients → Create client → Web application**, use the origin `http://127.0.0.1:43841` under Authorized JavaScript origins. Under Authorized redirect URIs paste the **Supabase provider callback** copied in step 3, ending in `/auth/v1/callback`. Save. Enter this web client's ID and secret only in staging Supabase's Google provider panel. Enable and save. [Google setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
5. Run `node scripts/preview-staging.mjs --candidate --artwork` and leave it running. Visit [My Nexus](http://127.0.0.1:43841/my-nexus). Confirm the yellow STAGING banner before signing in. If missing, stop. When changing configuration restart this command. Use Ctrl+C to stop. With --artwork the preview serves the existing TMDB handlers locally.

## 3. Verify synchronization

Start with two independent browsers such as Chrome and Edge. Two tabs in one profile share storage. For a physical second computer with this project's Vite dependencies installed, privately copy only the verified `node_modules/.nexus-staging-candidate` build into the same relative directory on that computer. Run `npm.cmd run preview -- --outDir node_modules/.nexus-staging-candidate --host 127.0.0.1 --port 43841 --strictPort` there. Open the same loopback URL on each machine and check for the STAGING banner on both. Never transfer environment files, rebuild from the normal development configuration or expose the preview publicly.

| Test | Action | Expected result |
| --- | --- | --- |
| Guest | In browser A, mark episode 1 of [Loki season 1](http://127.0.0.1:43841/title/loki-s1) and save a guest plan. Cancel Google login once, then sign in with test account A. Decline merge. | Guest episode and plan stay separate. My Nexus reaches Synced. |
| Shared account | Mark episode 2 only under account A, generate and save a plan. Wait for Synced. Sign into the same account in browser B. | Only episode 2 appears. Open saved plan matches the first schedule. Refresh and verify persistence. |
| Offline and conflict | With both browsers on Loki, set browser A's DevTools Network to Offline. Mark episode 3. In B mark episode 4, wait for Synced. Restore A to Online, then open My Nexus. | A reports the failure, retains the edit and offers both versions after reconnect. Review before choosing Keep local changes on A. B → Sync now should show episodes 2 and 3 only. |
| Plan | On disposable fixtures only, replace the test plan in one browser and check it in another. Test deletion only with explicit authorization. | Replacement arrives and deletion survives another reload. |
| Isolation | Sign out of A, check the guest episode and plan. Sign in with test account B. Decline merge first, then explicitly merge. | Account B starts empty, then gets guest episode 1 only. Its plan stays empty. Browser B still signed into account A retains episodes 2 and 3. |
| Evidence | In staging SQL Editor run the read-only query copied by `Get-Content -Raw .\supabase\review\staging_results.sql | Set-Clipboard`. | For this exact fresh sequence expect 2 users, 2 synced accounts, 0 plans, 1 deleted plan, 1 history with episodes 2 and 3, 0 invalid histories and 0 legacy rows. |
| Reset | Only on isolated disposable fixtures with explicit authorization, test resetting with a stale second browser. Sync twice. | Old episodes stay cleared. An intervening offline edit should prompt for resolution. |

Offline editing requires an already loaded page. Keep the season page open until reconnect. Do not send browser logs or screenshots that include credentials. Report pass/fail, the aggregate counts and any redacted error. Leave permanent account deletion for a separately authorized disposable-user test.
