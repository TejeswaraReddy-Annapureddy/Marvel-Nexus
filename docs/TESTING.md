# Marvel Nexus — Testing Guide

## 1. Automated Verification Commands

```bash
npm run typecheck   # TypeScript strict mode across src/, api/, vite.config.ts
npm test            # Vitest 5 (node environment, 13 files / 189 tests)
npm run build       # tsc --noEmit && vite build
npm audit --audit-level=low
```

### Offline SQL Verification Harness

[scripts/test-nexus-sql.mjs](../scripts/test-nexus-sql.mjs) runs against a disposable PGlite PostgreSQL installation (no network client, no database URL):

```powershell
node scripts/test-nexus-sql.mjs "<folder-containing-pglite-installation>"
```

Covers legacy import, rollback, Migration 2 `valid_progress`, grants, restrictive RLS, owner/session checks, CAS/replay, malformed saved-plan rejection, export, recent-session deletion, and survivor isolation. `[LIMITATION]` Synthetic Auth tables and sequential requests cannot prove hosted Auth concurrency.

### TMDB Mapping Verification

```bash
TMDB_READ_ACCESS_TOKEN=<token> npm run tmdb:verify
```

Checks every mapping in `src/data/tmdb-ids.ts` against TMDB (title/year guard, poster/backdrop validity). `[HISTORICAL]` Verified 136/136 mappings on 17 Dec 2026.

## 2. Test Suite Inventory (`src/tests/`, 13 Files / 189 Tests)

| Test File | Tests | Focus |
| --- | --- | --- |
| `accountSync.test.ts` | 26 | Sync-mode fail-closed gate, RPC guard, owner isolation, CAS, 3-way merge, tombstones, epoch resets, plan validation, `classifyRpcError`, catalog limit parity |
| `achievements.test.ts` | 4 | Achievement badge unlocking |
| `catalog.test.ts` | 17 | Catalog IDs, uniqueness, prerequisites, roadmaps |
| `finalReview.test.ts` | 4 | Timeline filters, premiere gating, Watcher threshold, badge dies |
| `personalReview.test.ts` | 4 | Priority pools, partial episodes, schedule grouping, 136-ID baseline |
| `planner.test.ts` | 13 | Core planner selection, dependencies, budgets |
| `planner-regression.test.ts` | 44 | Deterministic fuzz invariants across 1,500 random inputs |
| `progress.test.ts` | 14 | Local progress persistence, parsing, stats |
| `regions.test.ts` | 5 | Regional release dates & timezone calculations |
| `releaseCandidate.test.ts` | 7 | 136-title expansion, Spider-Noir Prime Video runtimes, postponements |
| `share.test.ts` | 4 | Plain text & Instagram-sized message splits |
| `tmdb.test.ts` | 19 | Server-side TMDB handler, mismatch guard, cache, rate limiter |
| `tmdb-service.test.ts` | 28 | Browser fetch, caching, deduplication, storage failures |

## 3. Verified Live Production Checks (19 Dec 2026)

`[VERIFIED]` Read-only HTTP & bundle checks on `https://marvel-nexus-psi.vercel.app` (`dpl_7Ag5PvzCAHLZGSTTqxSDrZUERAom`):
- `/my-nexus` → HTTP `200` + all configured security headers active.
- Live JS bundle targets `yxxzqoeyjocxuehyskfp`, excludes `uecxcvwpikqnqdvcyhwe`, compiles `ACCOUNT_SYNC_MODE` to `'cloud'`.
- `/api/titles?chunk=0` → HTTP `200`, `"available":true`.
- `/api/title?id=iron-man-2008` → HTTP `200`, `available: true`, `status: "ok"`.
- `/definitely-not-a-page-xyz` → HTTP `404`.

## 4. Known Unverified / Manual Smoke Checks

- `[UNVERIFIED by agent]` Live interactive Google sign-in, reload restoration, progress/episode sync, saved-plan sync, 2-tab conflict resolution, and export on `https://marvel-nexus-psi.vercel.app` require the owner's real Google account.
- `[LIMITATION]` Vitest runs in `node` environment (no jsdom / Testing Library); browser/DOM/screen-reader accessibility was verified manually, not via automated e2e tests.
- `[LIMITATION]` Vite emits non-failing future native-config-loader warnings for extensionless TS imports; Node emits an experimental `localStorage` warning in tests.
