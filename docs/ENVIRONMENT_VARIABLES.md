# Marvel Nexus — Environment Variables

> **Never commit `.env`, `.env.local`, or `.env.staging.local`. Never put server secrets in any `VITE_` variable.**

## Variable Inventory

| Variable | Scope | Type | Purpose | Default / Behavior if Missing |
| --- | --- | --- | --- | --- |
| `TMDB_READ_ACCESS_TOKEN` | Server-side only (`api/*`), Vercel Production / Preview / Development | Secret | TMDB v4 Bearer token used by `/api/titles` and `/api/title` | API returns `available: false, reason: "not-configured"`; UI uses typographic fallbacks |
| `VITE_SUPABASE_URL` | Browser-safe public config (Production and Preview set separately) | Config | HTTPS Supabase project URL (`https://<ref>.supabase.co`) | Auth client is `null` (sign-in disabled) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Browser-safe public config (Production and Preview set separately) | Config | Supabase publishable key (`sb_publishable_...`) | Auth client is `null` (legacy JWT `anon` keys are rejected) |
| `VITE_ACCOUNT_SYNC_MODE` | Browser-safe public config (Production and Preview set separately) | Config | Set to exact string `cloud` to enable RPC sync | **Fails closed to `local`** (account data stays in browser only) |

## Verified Vercel Scopes (19 Dec 2026)

`[VERIFIED]` via `vercel env ls` (names & scopes only; no values printed):

| Variable | Production | Preview (`feature/cinematic-redesign`) | Development |
| --- | --- | --- | --- |
| `VITE_ACCOUNT_SYNC_MODE` | Config (`cloud`) | Config (`cloud`) | Not set |
| `VITE_SUPABASE_URL` | Config (`yxxzqoeyjocxuehyskfp`) | Config (`uecxcvwpikqnqdvcyhwe`) | Not set |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Config | Config | Not set |
| `TMDB_READ_ACCESS_TOKEN` | Secret | Secret | Secret |

## Local Development Files (Git-Ignored)

- `.env.example` — tracked template (placeholder only, no secrets).
- `.env.local` — optional local `TMDB_READ_ACCESS_TOKEN` for `vercel dev` and reference URL/key for `scripts/preview-staging.mjs` isolation check.
- `.env.staging.local` — staging Supabase URL and publishable key for `scripts/preview-staging.mjs`.

## Protection Bypass Note

`[VERIFIED]` Running `vercel curl` against the SSO-protected Preview deployment created a **Protection Bypass for Automation** secret on project `prj_hSTIbGk14ZSBSg6yveIn6RlMAXgw`. It does not affect public Production traffic and can be revoked anytime under **Vercel → Project Settings → Deployment Protection**.
