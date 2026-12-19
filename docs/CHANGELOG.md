# Changelog

All notable milestones are derived directly from repository Git history.

## `v1.0.0` — 2026-12-19 (Production Launch Baseline)

**Launch commit:** `9754c176ef1634292485e91a1c0a803d35f1c3c6`  
**Vercel deployment:** `dpl_7Ag5PvzCAHLZGSTTqxSDrZUERAom` (`https://marvel-nexus-psi.vercel.app`)

### `9754c17` — Harden cloud sync validation, error handling, and staging preview mode
- Added explicit `--cloud` flag and `VITE_ACCOUNT_SYNC_MODE` injection/banner to `scripts/preview-staging.mjs`.
- Added `SyncValidationError` & `classifyRpcError()` in `src/hooks/useAccountSync.ts` to stop infinite 30 s retries on server validation rejections (`Invalid plan`, `Invalid progress`, `Snapshot too large`, `23514`).
- Tightened `validatePlan()` in `src/utils/accountSync.ts` to match SQL `nexus_private.valid_saved_plan` (UTF-8 byte cap, RFC 3339 `savedAt`, integer ranges, `essentialCovered <= essentialTotal`, `SkipCode` enum, non-empty strings, legacy day-sum checks).
- Added 12 s timeout and unmount-safe `signOut()` to `nexus_delete` in `src/components/AccountPanel.tsx`; deferred `URL.revokeObjectURL` by 1 s in `AccountPanel`, `Library`, and `Planner`.
- Fixed local-only mode copy in `src/pages/Library.tsx`.
- Trimmed `TMDB_READ_ACCESS_TOKEN` in `api/_lib/tmdb.ts` and stopped retrying permanent `mismatch` entries in `src/context/TmdbContext.tsx`.
- Added regression tests in `src/tests/accountSync.test.ts` (189 total tests).

### `2eb81ae` — Enable Google sign-in with local-only account storage
- Added fail-closed `src/config/accountSyncMode.ts` (`ACCOUNT_SYNC_MODE = 'local'` unless explicitly `'cloud'`).
- Enabled Google OAuth with isolated local-only account caches and clear UI messaging.

### `f1af861` — Prepare cinematic Marvel Nexus release candidate
- Expanded catalog to 136 curated titles with Prime Video *Spider-Noir* runtimes, regional release handling, achievements, Earth labels, privacy page, SEO/sitemap generator, and TMDB attribution.
- Added Supabase sync architecture (`nexus_private.accounts`, `nexus_sync`, `nexus_export`, `nexus_delete`), migrations (`202612150001_nexus_sync.sql`, `202612160001_catalog_limits.sql`), review SQL, PGlite SQL harness, and 180+ unit/regression tests.
- Added serverless TMDB proxy (`api/_lib/tmdb.ts`, `api/titles.ts`, `api/title.ts`) and Vercel CSP security headers.

### `af7b232` — Initial stable Marvel Nexus MVP
- Initial React + TypeScript + Vite MVP with watch-order planner, catalog, library, timeline, universes, roadmaps, and local progress tracking.
