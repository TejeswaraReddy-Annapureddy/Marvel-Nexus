# Marvel Nexus

*Every Universe. Every Story. One Destination.*

An **unofficial, fan-made** Marvel watchlist planner, progress tracker, and multiverse explorer.

- **Live site:** https://marvel-nexus-psi.vercel.app
- **Launched:** December 2026 (`v1.0.0`, commit `9754c176ef1634292485e91a1c0a803d35f1c3c6`)
- **Status:** Live in Production (see [Project Status](docs/PROJECT_STATUS.md))

> **Disclaimer:** Marvel Nexus is an independent fan project. It is **not** affiliated with, sponsored by, or endorsed by Marvel, Disney, Sony, or any other rights holder. It hosts no video and links to no streaming sources. Artwork, synopses, and cast metadata are fetched at runtime from TMDB; the official TMDB attribution logo and notice are included.

---

## Overview

### The Problem
Catching up on Marvel films and television spans multiple studios, timelines, alternate realities, and prerequisite chains. Standard checklists ignore available viewing time, hard story dependencies, and partial episode progress.

### The Solution
Marvel Nexus combines a curated **136-title catalog** with a deterministic, prerequisite-aware **time-budgeted watch planner**, per-episode watch tracking, optional **Google sign-in with cloud sync**, and a **local-first** experience that stays usable even when the backend or TMDB is unavailable.

---

## Key Features (Verified Implementation)

- **Five-step Watchlist Planner (`/planner`)**
  - Choose viewing history (presets or custom watched titles), roadmap goal, depth tier (`essential`, `balanced`, `completionist`), daily time budget / deadline (including regional release deadlines), and scheduling mode (`whole` flexible days or `strict` daily limit).
  - Heuristic greedy + bounded swap-search algorithm includes hard prerequisites, drops cuttable recommended titles when constrained, packs day-by-day schedules with split-part labels, and explains every included or skipped title.
  - Export/share via plain text, Instagram-sized message splits, print checklist, JSON export, and saved plans.
- **12 Curated Roadmaps (`/roadmaps`)** — including *Road to Avengers: Secret Wars*, *Road to Avengers: Doomsday*, *Road to Spider-Man: Brand New Day*, *Complete MCU*, *Infinity Saga*, *Multiverse Saga*, *X-Men*, *Spider-Man*, *Fantastic Four*, *Loki and the TVA*, *Scarlet Witch, Vision and Agatha*, and *Defenders Saga*.
- **MCU Timeline (`/timeline`)** — phase, release, story (editorial), and recommended orders with watched indicators.
- **Universe Collections & Connection Map (`/universes`)** — completion tracking and interactive connections separating confirmed, disputed, and unestablished links.
- **Library (`/library`)** — search, filters (universe, phase, type, canon, year, roadmap event/priority, status), sorting, grid/list views, quick status, and JSON export/import/reset.
- **Title Detail Pages (`/title/:id`)** — backdrop, curated vs. TMDB facts, prerequisites, episode tracker for released seasons, spoiler-gated TMDB synopsis, and top-billed cast.
- **My Nexus (`/my-nexus`)** — personal watch stats, universe progress bars, saved watch plan, achievements/medals, guest backup/import/reset, and optional Google account management.
- **Local-First & Cloud Sync** — Guest mode stores everything in browser `localStorage`. Signing in with Google (Supabase Auth + PKCE) isolates account data, supports manual guest-to-account merge, uses revision-based compare-and-swap (CAS) with Web Locks and 3-way structural merging, and exposes account export (`nexus_export`) and recent-session deletion (`nexus_delete`).
- **Accessibility & Theming** — Dark cinematic default with light mode toggle, reduced-motion support, keyboard navigation, route focus management, error boundary, clean-URL SEO shells, and `robots.txt` / `sitemap.xml` generation.

---

## Screenshots

Captured from the live Production deployment at https://marvel-nexus-psi.vercel.app (December 2026, guest mode).

### Desktop (1280 × 720)

![Marvel Nexus Desktop Homepage](docs/screenshots/desktop-home.png)

| Watchlist Planner | Library (136 Titles, TMDB Posters) |
| --- | --- |
| ![Watchlist Planner](docs/screenshots/desktop-planner.png) | ![Library Grid](docs/screenshots/desktop-library.png) |

### Mobile (390 × 844)

<p align="center">
  <img src="docs/screenshots/mobile-home.png" alt="Marvel Nexus Mobile Homepage" width="320" />
</p>

*Note: Posters shown in the Library screenshot are served at runtime from TMDB and remain the property of their respective rights holders.*

---

## Tech Stack

- **Frontend:** React 18, TypeScript (strict), Vite 8, Tailwind CSS 3, React Router 7, Motion, Lucide React
- **Backend / Serverless:** Vercel Serverless Functions (`api/titles.ts`, `api/title.ts`, `api/_lib/tmdb.ts`)
- **Auth & Database:** Supabase Auth (Google OAuth + PKCE), PostgreSQL / PLpgSQL (`@supabase/supabase-js` v2.120)
- **Testing:** Vitest 5 (Node environment, 13 test files / 189 tests)
- **External Metadata:** TMDB API v3 (proxied server-side only)

---

## Architecture Overview

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full design.

```text
api/
  _lib/tmdb.ts          Server-side TMDB client, mismatch guard, cache, rate limiter, handlers
  titles.ts             GET /api/titles?chunk=N (12-title deterministic chunks)
  title.ts              GET /api/title?id=<content-id> (adds top-billed cast)
src/
  algorithms/           graph, order, packer, planner, roadmap (pure functions)
  config/               accountSyncMode.ts (fail-closed 'local' | 'cloud')
  context/              AuthContext, ProgressContext, TmdbContext
  data/                 136-title catalog, chronology, prereqs, roadmaps, realities, tmdb-ids
  hooks/                useAccountSync, useDocumentMeta, useInView, useNow, useRegion, useTheme
  pages/                Home, Timeline, Universes, UniverseDetail, Roadmaps, RoadmapDetail,
                        Library, TitleDetail, Planner, MyNexus, HowItWorks, Privacy, NotFound
  services/             supabase.ts, tmdb.ts
  tests/                13 Vitest suites (189 tests)
  utils/                accountSync, cloudProgress, progress, achievements, dates, share, etc.
supabase/
  migrations/           202612150001_nexus_sync.sql, 202612160001_catalog_limits.sql
  review/               Read-only preflight, permissions, parity, and recovery fingerprint SQL
scripts/                pageMetadata.ts, preview-staging.mjs, staging-sql.mjs, test-nexus-sql.mjs, tmdb-check.mjs
```

---

## Local Setup

**Prerequisites:** Node.js `22.12+` (verified locally on `v26.15.0`) and npm.

```bash
npm install
npm run dev          # http://localhost:5173 (typographic fallback; /api/* requires `vercel dev`)
npm run typecheck    # TypeScript strict check (includes src/, api/, vite.config.ts)
npm test             # Vitest (13 suites, 189 tests)
npm run build        # tsc --noEmit && vite build -> dist/
```

To run the TMDB API proxy locally: install the Vercel CLI (`npm i -g vercel`), place `TMDB_READ_ACCESS_TOKEN` in your ignored `.env.local`, and run `vercel dev`.

To run the isolated staging preview (explicitly separate from Production):
```bash
node scripts/preview-staging.mjs --candidate --cloud --artwork
```
Without `--cloud`, the staging preview intentionally runs in `local`-only mode.

---

## Environment Variables (Placeholders Only)

See [docs/ENVIRONMENT_VARIABLES.md](docs/ENVIRONMENT_VARIABLES.md) for scopes and rules. **Never commit `.env*` files (except `.env.example`) and never expose server secrets with a `VITE_` prefix.**

```ini
# Server-side ONLY (Vercel Production / Preview / Development, or ignored .env.local for vercel dev)
TMDB_READ_ACCESS_TOKEN=<your_tmdb_v4_read_access_token>

# Browser-safe public config (Vercel Production and Preview kept separate)
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_<your_publishable_key>
VITE_ACCOUNT_SYNC_MODE=cloud   # 'cloud' enables RPC sync; omitted or any other value fails closed to 'local'
```

---

## Authentication, Sync & Privacy Summary

- **Guest mode:** Works without signing in. Progress (`marvel-nexus:progress:v1`) and plans (`marvel-nexus:saved-plan:v1`) stay in browser `localStorage`.
- **Signed-in mode:** Google OAuth (PKCE) redirects to `/my-nexus`. Account data is scoped under `marvel-nexus:account:<uid>:sync:v2` and never auto-imports guest progress or guest plans. Users may explicitly merge guest history (newer timestamp wins; account wins ties).
- **Cloud sync:** Enabled only when `VITE_ACCOUNT_SYNC_MODE=cloud`. Uses PostgreSQL RPCs (`nexus_sync`, `nexus_export`, `nexus_delete`) with `SECURITY DEFINER`, pinned empty `search_path`, active-session checks, row locking, UUID revision CAS, and full saved-plan/progress validation.
- **Sign-out & deletion:** Sign-out clears the local session (`scope: 'local'`, which also attempts server refresh-token revocation); browser caches stay on-device for offline recovery unless site data is cleared. Permanent deletion requires typing `DELETE` and a sign-in within the last 10 minutes.
- **Privacy contact:** See the `/privacy` page on the live site.

---

## Deployment

Hosted on **Vercel** (`main` → Production at https://marvel-nexus-psi.vercel.app; `feature/cinematic-redesign` → Preview pointing to staging Supabase). See [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) and [docs/DATABASE_GUIDE.md](docs/DATABASE_GUIDE.md).

---

## Data Honesty & Known Limitations

- **136 catalog titles.** Many film dates and runtimes derive from widely published listings and are not individually verified; estimated runtimes are marked with `≈`. *Spider-Noir* episode durations use Prime Video's public listings (370 min total).
- Chronology, prerequisites, phase groupings, relevance scores, and roadmap tiers are editorial recommendations.
- Rate limiting on `/api/*` is per serverless instance (40 req/min/IP), not global.
- Browser storage is unencrypted and retained on ordinary sign-out; clear site data on shared devices after signing out.
- Account sync requires Web Locks (`navigator.locks`) and secure-context storage APIs for edits.
- TMDB overviews are gated behind a spoiler reveal.
- The local Production logical database dump exists and its SHA-256 is verified, **but a full isolated restore has not yet succeeded** (see [docs/BACKUP_AND_RESTORE.md](docs/BACKUP_AND_RESTORE.md)).

---

## Documentation Index

| Document | Purpose |
| --- | --- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System, frontend, API, planner, and sync architecture |
| [docs/DATABASE_GUIDE.md](docs/DATABASE_GUIDE.md) | Migrations, `nexus_private` schema, RPCs, and staging reconciliation history |
| [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) | Vercel setup, OAuth callbacks, and release procedure |
| [docs/ENVIRONMENT_VARIABLES.md](docs/ENVIRONMENT_VARIABLES.md) | Variable scopes, safety rules, and fail-closed defaults |
| [docs/BACKUP_AND_RESTORE.md](docs/BACKUP_AND_RESTORE.md) | Backup inventory, checksums, and unverified restore status |
| [docs/SECURITY.md](docs/SECURITY.md) | Security controls, threat model, CSP, and accepted risks |
| [docs/TESTING.md](docs/TESTING.md) | Automated suites, SQL harness, and manual staging/prod verification |
| [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md) | Current production status, verified vs. unverified items |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | Commit history and `v1.0.0` release notes |
| [docs/LAUNCH_CHECKLIST.md](docs/LAUNCH_CHECKLIST.md) | Launch baseline checklist and smoke-test verification |
| [docs/PORTFOLIO_DESCRIPTION.md](docs/PORTFOLIO_DESCRIPTION.md) | Resume bullets, LinkedIn summary, and interview talking points |

Historical handover documents retained in-repo for traceability: [ENGINEERING_HANDOVER.md](ENGINEERING_HANDOVER.md), [LAUNCH_HANDOVER.md](LAUNCH_HANDOVER.md), [PRODUCTION_READINESS.md](PRODUCTION_READINESS.md), [STAGING_VERIFICATION.md](STAGING_VERIFICATION.md), and [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md).

---

## Attribution & License

- **Source code:** MIT License (`LICENSE`) — original code only.
- **TMDB:** This product uses the TMDB API but is not endorsed or certified by TMDB. Logo and notice are preserved per [TMDB guidelines](https://www.themoviedb.org/about/logos-attribution). Commercial/monetization use requires reviewing TMDB's terms.
- **Marvel / Disney / Sony:** Names, titles, characters, and trademarks belong to their respective owners.
