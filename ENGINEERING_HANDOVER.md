> **16 December update** - see [the current release handover](LAUNCH_HANDOVER.md). Both staging migrations are installed and verified. Google is enabled. Earlier status and setup notes below are historical. Do not repeat staging SQL.

# Marvel Nexus · Phase 1 engineering handover

## Phase 2 verification update · 15 December 2026

The owner ran the setup on the separate Free project Marvel-Nexus-staging in Mumbai. The SQL Editor screenshot and CSV confirm STAGING_SCHEMA_OK with zero account snapshots on 15 December. Do not rerun initialization. Continue at [staging configuration](STAGING_VERIFICATION.md#2-configure-only-staging). Google sign-in and synchronization under hosted user sessions remain unverified.

The ignored staging configuration matched the staging dashboard and differed from the existing project. The isolated build passed. The local callback route returned HTTP 200 with the staging banner. Staging Auth settings accepted the publishable key and reported sign-ups enabled and Google disabled. Configure Google and recheck before testing login.

**Hold production cutover.** The existing-project metadata and counts have been reviewed. Google OAuth, effective privileges under real sessions, simultaneous database connections and separate browser profiles remain unverified. No production changes were made.

### Hosted preflight review

The nine supplied CSV sections report eight progress records for one owner and zero saved plans. No orphan, duplicate, invalid status, invalid episode, invalid date or unknown title was flagged. The date query screens for missing and infinite timestamps. Individual rows were neither requested nor imported. All three public tables have RLS enabled, authenticated CRUD grants and owner-only USING and WITH CHECK policies. The reported foreign keys to Auth users cascade on deletion. No dependent views or ordinary custom triggers were reported. The query role reported session read, Auth update and delete privileges. Confirm actual migration-role permissions on staging.

The previous migration referenced a nonexistent profile key. The revised version uses `profiles.user_id` for preflight, RLS, account export and deletion, and exports the profile preferences. Discard earlier SQL copies. The new [empty staging fixture](supabase/review/staging_legacy_fixture.sql) is outside the migrations directory and refuses a populated project. It models the reported columns, keys, grants, checks and policies. Defaults and redacted constraint literals are inferred. Never run this fixture in the existing project.

The local rehearsal preserved all eight synthetic rows including episode lists, status and timestamps, verified rollback, rejected cross-account writes and verified profile preferences export and isolated deletion. TypeScript, all 167 tests and the production build passed again. The earlier two-origin browser exercise preceded this profile correction.

One existing public security-definer function, `rls_auto_enable`, has execute grants for both browser roles. The report omits its return type and event-trigger binding. Use the [read-only function check](supabase/review/phase2_function_check.sql) before production approval. Confirm whether it is an event-trigger function and inspect any unexpected ordinary callable function before changing grants. Do not infer a data exposure from the grants alone.

### Current evidence

- `npm.cmd run typecheck`, `npm.cmd test` (167 tests in 10 files) and `npm.cmd run build` passed. The largest JS chunk was 287.30 kB, 93.82 kB gzip. The added test compares the database and preflight limits with all 127 catalog IDs and episode ranges. No catalog changes.
- The updated `scripts/test-nexus-sql.mjs` passed on disposable PGlite. It ran the new query inside a read-only transaction, rehearsed a complete migration followed by rollback and checked restoration of grants. A bad legacy episode aborted import without changing the source row. The harness also checked restrictive profile policies with a permissive legacy policy, denial of anonymous RPCs, stale writes, invalid episodes and dates, wrong session owner, expired sessions and deletion confirmation.
- In an isolated local test build, the real React app used simulated identity events and a disposable PostgreSQL database with the proposed functions. Two origins in one browser had separate storage. Guest episode 1 stayed private, account A synchronized episode 2, and an offline edit adding episode 3 survived reload. A second origin added episode 4. After reconnect, the app asked for a choice and both origins showed episodes 2 and 3 after local resolution. The second origin opened the same 9 h 48 min saved plan. Account B showed neither the plan nor A's history. Sign-out restored the guest episode. Declining merge left B empty and accepting transferred the episode to both origins. This exercised a simulated RPC outage, not a full network disconnect. No Google login, real Auth token or hosted user data was used.
- Fixed malformed title separators and approximate-runtime symbols in `src/pages/TitleDetail.tsx`. The migration now validates dates, owners, episode bounds, duplicates, status and import counts, checks Auth privileges and bounds lock and statement time. The catalog limit map must be updated by a follow-up migration before future catalog expansion. The Phase 1 migration remains unapplied.

### Required hosted evidence

1. In repository PowerShell, run `Get-Content -Raw -Encoding UTF8 .\supabase\review\phase2_read_only.sql | Set-Clipboard`. Paste only this single SELECT in **existing project → SQL Editor → New query**. Run once and review the nine rows. Share only reviewed metadata and counts. Do not send user records, keys, database URLs or credentials. The [Phase 2 report](supabase/review/phase2_read_only.sql) consolidates and extends the earlier preflight.
2. Stop on any unknown title, bad status, invalid episode, bad date, orphan, duplicate, nonempty plan table, incompatible types, missing privileges, unexpected existing schema or disabled RLS. Review all relationships, triggers, policies, views and callable definer functions. The report redacts literals. Restricted policy predicates and custom functions may need further inspection. Confirm the SQL execution role is the intended function owner. Never grant Auth access to browser roles.
3. Prefer a separate Free Supabase project with synthetic data only if a free slot exists. [Supabase Free limits](https://supabase.com/docs/guides/platform/billing-on-supabase) apply across organizations. Do not upgrade, pause production or subscribe to branching. Otherwise use a local Supabase stack when Docker is running. PGlite alone cannot validate Google OAuth. Do not copy production Auth users, keys or watch histories.
4. After approval of staging setup, recreate the reviewed schema and representative synthetic rows there. Configure a separate Google Web client with the staging Supabase callback and test users. Set staging Site URL to `http://127.0.0.1:43841` and allow `http://127.0.0.1:43841/my-nexus`. Put only staging `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in ignored `.env.staging.local`. Keep `.env.local` intact. The syntax-checked `node scripts/preview-staging.mjs` builds and serves a separate loopback preview and rejects the existing project or key. It requires Node 22.6+ and hosted Supabase URLs. It has not run with actual staging credentials.
5. On approved staging only, rehearse the migration with the **final COMMIT replaced by ROLLBACK**, verify original grants and row counts, then test committed migration on staging. Run the browser checklist below with independent profiles and disposable identities. Test simultaneous saves from one revision, late responses, deletion rejection, and a confirmed disposable deletion only with authorization. Confirm no unexpected cascading deletes or Storage ownership blockers.
6. Production requires a separate decision. Before approval, document the restore point, verify recovery on an isolated target and suspend old writes. An error before commit requires rollback and rechecking counts and privileges. After commit, stop writes, retain new snapshots and deletion history and reconcile post-cutover changes before any restoration. Never revert just the client or restore deleted accounts from backup. No automatic destructive down migration is supplied.

---

15 December 2026 · Target launch 16 December · `feature/cinematic-redesign` at `af7b232`

**Ready for code and staging review. Hold production approval.** The client requires three new Supabase functions. No production SQL, dashboard configuration, deployment, commit, branch change or push was performed. The production domain, live schema, permissions and public OAuth status remain unverified.

## Evidence

| Check | Before | After |
| --- | --- | --- |
| `npm.cmd test` | 148 passed in 9 files | 166 passed in 10 files |
| TypeScript | Passed inside build | `npm.cmd run typecheck` passed independently and inside build |
| `npm.cmd run build` | Passed, single 696.87 kB JS file, 206.13 kB gzip, size warning | Passed, largest JS file 287.30 kB, 93.81 kB gzip, no size warning |
| Catalog | Existing working tree | 127 IDs, all catalog files byte-identical to checkpoint |
| SQL | No migration files found | Preflight and migration tested on disposable PostgreSQL with simulated Auth tables |
| Browser | Previous observations only | Isolated guest build opened My Nexus with login disabled, completed five planner steps, saved a 9 h 48 min plan, reopened it from My Nexus and retained it after reload |

The final entry plus four preloads total approximately 625 kB before compression and 190 kB gzip, including 218.89 kB of Supabase JS. Lazy routes load separately. No production performance measurement or fresh TMDB artwork verification was performed. The browser check preceded the final stale-session guards and save-message adjustment.

The ignored `.phase1-recovery-af7b232/` folder contains 103 pre-edit files, including untracked source. A second copy under `node_modules/.phase1-recovery-af7b232/` was byte-verified when created. All environment files including the example, Git internals, Vercel state, dependencies and build output were excluded. The pre-existing deletion of `src/config/posters.ts` and edits to `.env.example` remain intact. To recover, compare individual files and copy only the needed versions. Keep new work separately. Avoid wholesale checkout or cleanup.

## Findings and changes

- The account provider withheld the router until two reads and up to two sequential writes per title finished. Strict Mode cleanup or retry could leave the shared busy flag blocking a new run. The new provider renders scoped cache immediately after session restoration. One RPC returns a snapshot or a small unchanged response. A separate write follows initial reconciliation when necessary. Edits, reconnect, focus, manual retry and a 30-second foreground poll trigger sync. A 12-second request deadline bounds network waits.
- The existing Supabase singleton and subscription remain. Google uses PKCE and the current origin's `/my-nexus` route. The UI handles callback errors, slow restoration, account selection, sign-out failures and rejected sessions. Account changes remount the data provider. A delayed initial event cannot supersede a later event.
- The old insert and conditional update were separate transactions based on client time. The new PostgreSQL function locks one account row and accepts a complete proposal only for its exact UUID revision. A stale request returns the current version. A persisted baseline and local snapshot support three-way reconciliation. Independent changes merge. Overlapping title changes, including different episodes of the same season, require a choice. Compare and export both versions in My Nexus before resolving. An intervening server change must pass the revision check again.
- A reset or import changes the history generation. Unwatched entries retain tombstones. Plan replacement and deletion change a separate marker. Clock ordering only applies to an explicitly confirmed guest merge, with account precedence on ties. Legacy browser plans remain guest-only because the old shared key has no reliable owner.
- Account changes use Web Locks, re-read storage before writing and retain pending changes through offline periods. A stale same-tab or cross-tab edit can require a retry. Browser cache keys and RPC parameters bind to the captured user. Remote data is checked against the catalog, dates, statuses, episode ranges and nested plan structures. Invalid responses do not replace the cache.
- Account export combines selected profile fields, email, cloud data, archived progress and local versions. Browser-only export works offline with a readable cache. Progress JSON remains the import format. Account archives are for inspection, not one-click restore. Library import now asks for confirmation. Deletion requires typing `DELETE`, the same user and a matching active session created within ten minutes. SQL handles privileged operations transactionally with a fixed search path. No service-role key is needed.
- TMDB requests still use server handlers and the server token. A local comparison found no matching private environment values in the checked source or production output. Only the Supabase HTTPS URL and publishable key are expected on the client. The existing content security policy is report-only.

## File inventory relative to the checkpoint

| Area | Modified | Added |
| --- | --- | --- |
| Recovery and loading | `.gitignore`, `src/App.tsx`, `vite.config.ts` | |
| Auth and account | `src/services/supabase.ts`, `src/context/AuthContext.tsx`, `src/components/AccountPanel.tsx` | |
| Sync | `src/context/ProgressContext.tsx`, `src/utils/cloudProgress.ts` | `src/hooks/useAccountSync.ts`, `src/utils/accountSync.ts` |
| UI | `src/layouts/AppLayout.tsx`, `src/pages/Library.tsx`, `src/pages/MyNexus.tsx`, `src/pages/Planner.tsx`, `src/pages/HowItWorks.tsx` | |
| Verification | | `src/tests/accountSync.test.ts`, `scripts/test-nexus-sql.mjs` |
| Database and handover | | `supabase/review/phase1_preflight.sql`, `supabase/migrations/202612150001_nexus_sync.sql`, `ENGINEERING_HANDOVER.md` |

No project dependencies, scheduling algorithms, original tests or content files changed. Several modified files were already untracked. Review the full working tree before any later commit.

## Database approval and rollout

1. **Approve staging review separately from production.** In Supabase SQL Editor on an isolated staging project, run [read-only preflight](supabase/review/phase1_preflight.sql). Review metadata, policies, grants, dependencies, triggers, executable definer functions, duplicates and orphan counts. Compare with production metadata under separate authorization. Do not paste user rows or credentials into chat.
2. Confirm a dedicated project, `profiles.user_id` equal to the Auth user UUID, `saved_plans.user_id`, UUID progress owners, stable content IDs, timestamp-with-zone updates, valid status strings and numeric episode arrays. Verify session columns, schema privileges, Auth deletion dependencies, Storage ownership and any additional profile fields requiring export. Review views and other RPCs that might bypass restrictions. Stop if any assumption fails.
3. Review [the migration](supabase/migrations/202612150001_nexus_sync.sql). It takes exclusive locks, imports legacy progress, freezes both old tables, restricts profiles and creates a private RLS-enabled account table with no direct browser grants. It stops on existing plan rows, duplicate progress or disabled legacy RLS. **Existing plans require a separately reviewed mapping if the table contains data.** New plans live with progress in the private snapshot. Keep `nexus_private` out of exposed schemas.
4. Review the three authenticated-only definer functions and their owner. Confirm the owner can read Auth sessions, lock users and delete the current Auth user on staging. Review all cascading effects first. An explicit history reset/import removes that user's frozen history. Account deletion removes profile, old rows, Auth user and private snapshot. Never test deletion on a real account.
5. After staging approval, run the migration once on staging and run the checklist below. No staging run has occurred. Before any approved production cutover, verify a recoverable database backup, stop old writes, export pending client changes, apply the reviewed SQL and release the matching client together. Older clients lose direct access. Require reload of old tabs. A frontend-only rollback cannot resume old writes safely. Preserve new snapshots and reconcile all post-cutover edits and deletions before any database restoration.

The SQL harness ran locally using temporary PGlite 0.6.3, without a database URL or live connection. It checks plan migration refusal, owner isolation, direct table denial, session expiry, episode/plan writes, stale revisions, replay, malformed writes, export and recent-session deletion. To repeat on Windows with the temporary dependency still installed, run `node scripts/test-nexus-sql.mjs "$env:USERPROFILE\AppData\Local\Temp\nexus-sql-test-af7b232"`. The fixture tests sequential stale writes. It cannot prove hosted Auth behavior or simultaneous multi-connection locking.

## Dashboard configuration for the owner

Use the real canonical HTTPS origin from **Vercel → Project → Settings → Domains** wherever `<origin>` appears. Omit the trailing slash. No domain was assumed.

1. **Supabase → Authentication → URL Configuration**. Set Site URL to `<origin>`. Allow exactly `<origin>/my-nexus` and the corresponding approved staging and development callbacks, such as `http://localhost:5173/my-nexus` when using that port. Keep preview and development logins on staging where possible. Avoid broad wildcards. [Redirect guidance](https://supabase.com/docs/guides/auth/redirect-urls)
2. **Supabase → Authentication → Sign In / Providers → Google**. Copy the displayed provider callback URL. In **Google Cloud → Google Auth Platform → Clients**, select the Web application client. Add the site origin under Authorized JavaScript origins and the exact Supabase provider callback under Authorized redirect URIs. Save. Enter the client ID and secret only in the Google provider settings in Supabase, enable Google and save. [Google provider setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
3. **Google Auth Platform → Branding, Audience and Data Access**. Confirm ownership, support contact, homepage, privacy policy, terms and authorized domains. Check basic identity scopes only. For public access choose External, complete any requested verification, then publish to production after approval. Verify login with an account outside the tester list. Public privacy and terms URLs were not established in this phase.
4. **Vercel → Project → Settings → Environment Variables**. Assign `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from the matching Supabase project. Set `TMDB_READ_ACCESS_TOKEN` server-side only. Keep Preview separate from Production. Never add Google secrets, database passwords or elevated keys to Vite. Verify Vite build command `npm run build`, output `dist`, existing SPA rewrites and API routes. Apply build-time changes only through a separately approved deployment. [Vercel environment settings](https://vercel.com/docs/environment-variables/managing-environment-variables)

## Staging browser checklist

- [ ] Verify guest history, partial episodes, generated plans and reload. Decline merge and verify unchanged account data. Confirm merge and verify guest history remains. Sign out and check the original guest plan.
- [ ] Cancel OAuth, retry, return to My Nexus, refresh, open a second tab and switch A → B → A during an active save. Check that no prior account data appears or uploads to the other account.
- [ ] Throttle the network at login. Confirm usable navigation, visible sync state and eventual success. Disconnect, edit a movie and episodes, replace a plan, reload after reconnect and compare in a private window. Repeat with deletion.
- [ ] Change separate titles simultaneously on two devices, then the same title, different episodes of one season and conflicting plans. Inspect both versions, test each resolution and retry after a lost response.
- [ ] Reset or mark unwatched with another browser stale. Reconnect it unchanged and with offline edits. Verify no automatic resurrection. Verify imports prompt and leave plans intact.
- [ ] Test blocked storage, quota exhaustion, malformed data, unavailable RPCs and session revocation. Verify visible failures and recovery. Inspect account export for correct owner, expected profile fields and absence of credentials.
- [ ] On disposable staging users only, reject incorrect confirmation and expired sessions. Delete one user after fresh login. Check Auth, profile, legacy rows, private snapshot and isolation of the second account. Verify old tokens cannot sync.
- [ ] Verify mobile and desktop navigation, direct routes, TMDB function responses and the production OAuth callback after approved deployment.

## Remaining limitations

- Without the migration, signed-in edits remain local with a visible sync failure. Hosted RLS, Auth privileges, public Google access, true concurrent requests and network latency are unverified.
- Offline editing requires an already loaded app and usable browser storage. No offline app-shell installation was added. Account writes require secure-context Web Locks and modern browser APIs. Corrupt caches fail closed. Preserve the original storage before manual recovery. Do not treat an empty fallback export as recovery of unreadable data.
- Browser storage is unencrypted and retained on ordinary sign-out to preserve unsynced work. On shared devices sync and export first, then sign out and clear site data. Other devices, downloaded exports and provider backups cannot be remotely erased by this client. Review retention and privacy disclosures before launch.
- Snapshots are limited to 1 MiB on the server and plans to 400,000 serialized characters in the client. SQL checks envelope and basic fields. Full catalog and nested plan validation runs in the client. Malformed owner-supplied data can require repair. The frozen history is retained until replacement or deletion. Audit any additional server-held personal data before claiming comprehensive export or erasure.
- The deadline does not remove the need for explicit database, configuration and release approval.
