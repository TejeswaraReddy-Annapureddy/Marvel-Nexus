# Marvel Nexus — Security Guide

## 1. Secret Scanning Verification (19 Dec 2026)

`[VERIFIED]` Scanned the full Git history (all refs / 5 commits, ~868 KB) and tracked source using **Gitleaks v8.30.1** (`--redact`):
- **Real credentials found in Git history or tracked files:** **`0`**.
- **False positive flagged by Gitleaks:** `src/data/art.ts:29` (`generic-api-key`) matches the editorial key `'secret-wars': 'avengers-secret-wars-2027'` (not a secret).
- **Local git-ignored files:** Gitleaks directory scan also flagged `.env.local`, `.env.staging.local`, `.phase1-recovery-af7b232/src/data/art.ts`, and `dist/assets/index-*.js` — all are excluded by `.gitignore` and have never been committed.
- **Tracked `.env*` files:** `.env.example` only (placeholder comment + empty `TMDB_READ_ACCESS_TOKEN=`).
- **Operational hygiene:** Local Windows paths, staging/production Supabase project refs, internal Vercel IDs, and raw personal email addresses were redacted from public Markdown documentation prior to public release.

## 2. Implemented Security Controls

### Database & RPC Security (`supabase/migrations/202612150001_nexus_sync.sql`)
- `nexus_private` schema has all privileges revoked from `public`, `anon`, `authenticated`.
- `nexus_private.accounts` has RLS enabled and no direct browser grants.
- Legacy tables (`public.watch_progress`, `public.saved_plans`) are frozen with restrictive `using (false) with check (false)` policies and revoked browser grants.
- `public.profiles` has a restrictive owner-only policy (`(select auth.uid()) = user_id`).
- All three RPCs (`nexus_sync`, `nexus_export`, `nexus_delete`) are `SECURITY DEFINER`, pin `set search_path = ''`, schema-qualify object references, bind `auth.uid() = expected_owner`, verify an active unexpired row in `auth.sessions`, revoke execute from `public`/`anon`, and grant execute to `authenticated` only.
- `nexus_sync` locks `auth.users` (`FOR KEY SHARE`) and `nexus_private.accounts` (`FOR UPDATE`), enforces exact UUID revision CAS, bounds snapshots to 1 MiB (`bounded_snapshot`), and validates progress & saved plans server-side.
- `nexus_delete` requires exact confirmation `'DELETE'` and a session created within the last 10 minutes (`s.created_at > now() - interval '10 minutes'`).

### Frontend & API Security
- `src/services/supabase.ts` accepts only `https:` URLs and `sb_publishable_` keys (fails closed to `null`).
- `src/config/accountSyncMode.ts` fails closed to `'local'` unless `VITE_ACCOUNT_SYNC_MODE === 'cloud'`.
- `api/_lib/tmdb.ts` keeps `TMDB_READ_ACCESS_TOKEN` strictly server-side, trims it, validates IDs against an explicit allowlist, rejects mismatched TMDB title/year responses, and applies a 6 s timeout + per-IP limiter (40 req/min/instance).
- `vercel.json` enforces `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-Frame-Options: DENY`, and a strict `Content-Security-Policy` (`script-src 'self'; object-src 'none'; frame-ancestors 'none'; connect-src 'self' https://*.supabase.co`).
- `npm audit --audit-level=low` reported **`0` vulnerabilities** (19 Dec 2026).

## 3. Accepted Risks & Post-Launch Hardening Items

- `[LIMITATION]` Direct deletion from `auth.users` in `nexus_delete` bypasses GoTrue's Admin API lifecycle (tested via SQL harness and disposable staging user).
- `[LIMITATION]` Banned/soft-deleted users and malformed JWT `session_id` UUID casts are not explicitly handled in `current_session()`.
- `[LIMITATION]` Browser `localStorage` caches are unencrypted and retained on ordinary sign-out for offline recovery; shared-device users must clear site data after signing out.
- `[LIMITATION]` Rate limiting on `/api/*` is per serverless instance (not global).
- `[LIMITATION]` `@supabase/auth-js` v2.120 documents a known caveat where certain 401/403/404 logout errors return `error: null` with local state cleared.
- `[LIMITATION]` `vercel curl` created a Protection Bypass for Automation secret on project `<vercel-project-id>`; revoke in Vercel Deployment Protection settings if unused.
- `[UNVERIFIED]` Full isolated restore of the 17 Dec Production database dump has not yet succeeded.
