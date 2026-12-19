# Marvel Nexus — Architecture Guide

> **Status tags used across `docs/`:** `[VERIFIED]` confirmed in repo/live check · `[HISTORICAL]` recorded in prior handovers · `[UNVERIFIED]` not independently re-verified in this closure pass · `[LIMITATION]` known constraint.

## 1. High-Level System Overview

```text
Browser (React 18 SPA + TypeScript + Vite 8 + Tailwind 3)
  ├── Static assets & clean-URL SEO HTML shells (Vercel CDN + CSP headers)
  ├── Guest storage: window.localStorage (progress + saved plan)
  ├── Account storage: window.localStorage scoped per owner UID (Web Locks)
  ├── /api/titles?chunk=N & /api/title?id=<id>  ──► Vercel Serverless Functions
  │                                                   └──► TMDB API v3 (server token only)
  └── @supabase/supabase-js (PKCE + Google OAuth) ──► Supabase Auth & PostgreSQL RPCs
                                                        ├── public.nexus_sync(uuid, uuid, jsonb)
                                                        ├── public.nexus_export(uuid)
                                                        └── public.nexus_delete(uuid, text)
```

`[VERIFIED]` All browser communication with PostgreSQL account snapshots passes exclusively through three `SECURITY DEFINER` RPCs. Direct table access to `public.watch_progress`, `public.saved_plans`, and `nexus_private.accounts` is revoked from browser roles.

## 2. Frontend Layers

- **Routing & Code Splitting** (`src/App.tsx`, `vite.config.ts`): `[VERIFIED]` `Home` loads eagerly; all other routes are lazy-loaded via `React.lazy()`. `@supabase/*` is split into its own chunk (`supabase-*.js`). Wrapped in `ErrorBoundary`, `AuthProvider`, `ProgressProvider`, and `TmdbProvider`.
- **Clean URLs & SEO** (`scripts/pageMetadata.ts`, `vercel.json`): `[VERIFIED]` Build plugin emits static HTML shells per route (with canonical/OG tags and `noindex` on `/my-nexus` and `/404`) plus `sitemap.xml`.
- **Catalog & Editorial Data** (`src/data/`): `[VERIFIED]` 136 curated titles keyed by permanent IDs. `CATALOG` is assembled deterministically in `src/data/index.ts`. TMDB metadata never overwrites curated chronology, prerequisites, planner runtimes, or roadmap relevance scores.
- **Planner Engine** (`src/algorithms/`):
  - `graph.ts` — prerequisite graph index, validation, topological ordering.
  - `packer.ts` — unit calculation (per-episode for released seasons, per-title otherwise), strict day packing (`packDays`), and flexible binary-search daily ceiling (`packFlexibleDays`).
  - `planner.ts` — dependency-closed greedy selection by priority tier (`essential` ≥ 80, `recommended` ≥ 50, `optional` ≥ 1) and value-per-minute, bounded swap search (≤ 100 iterations), fragmentation leaf repair, coverage calculation, and explicit skip reasons. `[LIMITATION]` Heuristic, not globally optimal.
  - `roadmap.ts` & `order.ts` — roadmap tier resolution and release/story/recommended ordering.

## 3. TMDB Serverless Proxy (`api/`)

- `[VERIFIED]` `GET /api/titles?chunk=N` returns deterministic 12-title chunks; `GET /api/title?id=<id>` adds top-billed cast.
- `[VERIFIED]` Explicit ID allowlist only (`src/data/tmdb-ids.ts`). Client input is never interpolated into upstream URLs.
- `[VERIFIED]` Title & year mismatch guard returns `status: "mismatch"` rather than displaying wrong artwork.
- `[VERIFIED]` Trims `TMDB_READ_ACCESS_TOKEN` before authenticating upstream requests (commit `9754c17`).
- `[VERIFIED]` Caching: 6 h `ok` TTL / 60 s `error` TTL in-instance; Vercel CDN `s-maxage=86400, stale-while-revalidate=604800` for complete chunks; 24 h browser `localStorage` cache for complete chunks; 60 s `sessionStorage` cooldown on `not-configured`.
- `[VERIFIED]` `TmdbContext.tsx` retries transient `status: "error"` chunks (`[2000, 10000, 65000]` ms) and stops retrying permanent `status: "mismatch"` items (commit `9754c17`).
- `[LIMITATION]` In-memory rate limit (40 req/min/IP) is per serverless instance, not globally distributed.

## 4. Authentication & Cloud Sync Architecture

- **Client Initialization** (`src/services/supabase.ts`): `[VERIFIED]` Fails closed to `null` unless `VITE_SUPABASE_URL` is `https:` and `VITE_SUPABASE_PUBLISHABLE_KEY` starts with `sb_publishable_`. Uses PKCE flow.
- **Sync Mode Gate** (`src/config/accountSyncMode.ts`): `[VERIFIED]` Returns `'cloud'` only when `VITE_ACCOUNT_SYNC_MODE === 'cloud'`; otherwise fails closed to `'local'` and rejects RPC calls via `guardAccountRequest`.
- **Auth Provider** (`src/context/AuthContext.tsx`): `[VERIFIED]` Subscribes to `onAuthStateChange`, prevents duplicate late `INITIAL_SESSION` overwrites, scrubs OAuth callback query/hash params on `/my-nexus`, surfaces a 10 s slow-restore alert, and guards `signOut({ scope: 'local' })` against cross-tab account changes.
- **Account Cache & CAS Sync** (`src/utils/accountSync.ts`, `src/hooks/useAccountSync.ts`):
  - Cache key: `marvel-nexus:account:<uid>:sync:v2` storing `{ owner, revision, base, local }`.
  - `[VERIFIED]` Writes are serialized with Web Locks (`navigator.locks.request`) and never hold locks during network requests.
  - `[VERIFIED]` Unversioned local caches always pull before pushing (`proposed = pending && revision ? local : null`).
  - `[VERIFIED]` 3-way structural reconciliation (`same()`, key-order independent) merges non-overlapping edits and flags overlapping title/episode/plan/epoch edits for user resolution.
  - `[VERIFIED]` `epoch` rotates to `crypto.randomUUID()` only on explicit `reset()` or `importJson()`; `withTombstones()` preserves `unwatched` tombstones so offline devices cannot resurrect deleted progress.
  - `[VERIFIED]` Validation errors (`Invalid plan`, `Invalid progress`, `Snapshot too large`, SQLSTATE `23514`) halt automatic 30 s retries and display actionable recovery copy (commit `9754c17`).
  - `[VERIFIED]` `validatePlan()` mirrors SQL `nexus_private.valid_saved_plan` bounds, including UTF-8 byte length (commit `9754c17`).
  - `[VERIFIED]` Guest progress (`marvel-nexus:progress:v1`) and plans (`marvel-nexus:saved-plan:v1`) remain isolated; guest progress merges only on explicit user confirmation (account wins timestamp ties).

## 5. Persistence Keys (`localStorage` / `sessionStorage`)

| Key | Purpose |
| --- | --- |
| `marvel-nexus:progress:v1` | Guest watch history (`schemaVersion: 1`) |
| `marvel-nexus:progress:backup:v1` | Best-effort guest backup copy |
| `marvel-nexus:progress:recovery:v1` | Preserved corrupt primary prior to explicit replacement |
| `marvel-nexus:saved-plan:v1` | Guest saved watch plan |
| `marvel-nexus:account:<uid>:sync:v2` | Signed-in account sync cache (`{ owner, revision, base, local }`) |
| `marvel-nexus:account:<uid>:marvel-nexus:progress:v1` | Legacy pre-v2 per-account key (read-only fallback on first v2 load) |
| `marvel-nexus:tmdb:v3:<hash>:chunk:N` | Cached complete TMDB chunks (24 h TTL) |
| `marvel-nexus:tmdb:v3:<hash>:off` | `sessionStorage` cooldown on `not-configured` (60 s TTL) |
| `marvel-nexus:theme` / region key | Local UI preferences |
