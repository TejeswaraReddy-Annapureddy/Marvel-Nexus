# Marvel Nexus — Deployment Guide

## 1. Environments & URLs

| Environment | Branch | Vercel URL / Alias | Supabase Project |
| --- | --- | --- | --- |
| **Production** | `main` | `https://marvel-nexus-psi.vercel.app` | `yxxzqoeyjocxuehyskfp` |
| **Preview / Staging** | `feature/cinematic-redesign` | `https://marvel-nexus-git-feature-cinem-d450bc-tejeswara-reddys-projects.vercel.app` | `uecxcvwpikqnqdvcyhwe` |

`[VERIFIED]` Vercel project: `tejeswara-reddys-projects/marvel-nexus` (`prj_hSTIbGk14ZSBSg6yveIn6RlMAXgw`).

## 2. Production Launch Baseline (Verified 19 Dec 2026)

- **Commit:** `9754c176ef1634292485e91a1c0a803d35f1c3c6`
- **Deployment ID:** `dpl_7Ag5PvzCAHLZGSTTqxSDrZUERAom` (`● Ready`, built in 23 s)
- **Direct Deployment URL:** `https://marvel-nexus-1yb68xhxy-tejeswara-reddys-projects.vercel.app`
- **Serverless builds:** `λ api/title` (24.41 KB, `iad1`), `λ api/titles` (24.45 KB, `iad1`)
- **Live checks verified:**
  - `/my-nexus` → HTTP `200`, security headers (`nosniff`, `DENY`, `strict-origin-when-cross-origin`, CSP) active.
  - Live JS bundle (`assets/time-BDbK1fwn.js`) contains `yxxzqoeyjocxuehyskfp`, excludes `uecxcvwpikqnqdvcyhwe`, and compiles `ACCOUNT_SYNC_MODE` to `'cloud'`.
  - `/api/titles?chunk=0` → HTTP `200`, `"available":true`.
  - `/api/title?id=iron-man-2008` → HTTP `200`, `available: true`, `status: "ok"`.
  - `/definitely-not-a-page-xyz` → HTTP `404`.

## 3. Build & Routing Configuration

- Build command: `npm run build` (`tsc --noEmit && vite build`), output directory `dist`.
- `vercel.json` sets `cleanUrls: true` and global security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`, `Content-Security-Policy`).
- `scripts/pageMetadata.ts` emits clean-URL HTML pages (`title/*.html`, `universes/*.html`, `roadmaps/*.html`, `my-nexus.html`, `404.html`, etc.) and `sitemap.xml`.

## 4. Google OAuth Configuration

### Production
- Supabase Site URL: `https://marvel-nexus-psi.vercel.app`
- Allowed redirect URL: `https://marvel-nexus-psi.vercel.app/my-nexus`
- Google Web Client Authorized Redirect URI: `https://yxxzqoeyjocxuehyskfp.supabase.co/auth/v1/callback`
- Publishing status: `[HISTORICAL — owner-reported 19 Dec 2026]` Published to **In Production**.

### Staging
- Allowed redirect URLs `[HISTORICAL]`:
  - `http://127.0.0.1:43841/my-nexus`
  - `https://marvel-nexus-eq4j99sez-tejeswara-reddys-projects.vercel.app/my-nexus`
  - `https://marvel-nexus-git-feature-cinem-d450bc-tejeswara-reddys-projects.vercel.app/my-nexus`
- Staging Google callback: `https://uecxcvwpikqnqdvcyhwe.supabase.co/auth/v1/callback`

## 5. Safe Future Deployment Workflow

1. Develop on a feature branch (never directly on `main`).
2. Run `npm run typecheck`, `npm test`, and `npm run build`.
3. Push to the feature branch and test on Vercel **Preview** (staging Supabase).
4. If database changes are required, test on staging first, run preflight/backup checks on Production, and apply Production SQL **before** merging frontend code that depends on it.
5. Merge to `main` and push to trigger Vercel Production deployment.
6. Verify deployment ID, live JS Supabase ref, `cloud` mode, `/api/*` health, headers, and real sign-in smoke test.

## 6. Local Staging Preview

```bash
# Cloud mode (requires .env.local + .env.staging.local)
node scripts/preview-staging.mjs --candidate --cloud --artwork

# Local-only mode (default fail-closed behavior)
node scripts/preview-staging.mjs --candidate --artwork
```
`[VERIFIED]` The script checks that staging URL and publishable key differ from `.env.local`, injects `VITE_ACCOUNT_SYNC_MODE`, serves Vercel CSP headers, and shows a yellow `STAGING` banner indicating `CLOUD` or `LOCAL`.
