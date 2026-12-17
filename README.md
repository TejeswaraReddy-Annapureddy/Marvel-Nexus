# Marvel Nexus

*Every Universe. Every Story. One Destination.*

An **unofficial, fan-made** Marvel watchlist planner and multiverse explorer. Configured public origin: https://marvel-nexus-psi.vercel.app

Marvel Nexus is not affiliated with or endorsed by Marvel, Disney, Sony or any other rights holder. It hosts no video and links to no streams. Artwork, synopses and cast data come from TMDB at runtime; the official TMDB attribution logo is included. See [the release handover](LAUNCH_HANDOVER.md) before staging or deployment.

## Features

- **Secret Wars planner** with five steps including viewing depth. Pick a goal, your viewing history (presets), your time (5, 10, 20, 30 hours or any amount) and style. The tested scheduling algorithm adds required prerequisites, treats recommended background as cuttable and explains every title picked or skipped. Day-by-day schedules show posters and checklists. Copy, share, print, JSON export, save and Instagram-sized messages are preserved.
- **12 roadmaps** with Essential / Recommended / Ultimate levels, progress, copy, share and print.
- **MCU timeline** by phase (from Iron Man, 2008), release order, story order and recommended order, with posters and watched indicators.
- **Universe collections** with artwork, completion percentages, checklists and an interactive connection map separating confirmed, disputed and unestablished links.
- **Library**: real posters (when TMDB is configured), search, filters (universe, phase, type, canon, year, Doomsday priority, status), sorting, hover quick-status, grid and list views.
- **Title pages** (`/title/:id`): backdrop, curated facts vs TMDB facts, roadmap priorities, prerequisites, TMDB synopsis (behind a spoiler reveal) and top-billed cast.
- Progress in `localStorage` (stable IDs, export/import, reset), dark theme with optional light mode, reduced-motion support, SEO titles and Open Graph tags.

## Setup

Use Node 22.12+ or a current supported LTS. Keep browser configuration limited to the project URL and publishable key. Use the isolated staging launcher described in the handover.

```bash
npm install
npm run dev          # http://localhost:5173 (typographic posters; /api needs `vercel dev`)
npm test             # Vitest
npm run typecheck    # includes api/
npm run build
```

To run the API locally: `npm i -g vercel`, put `TMDB_READ_ACCESS_TOKEN=...` in `.env.local`, then `vercel dev`.

## TMDB configuration

1. In Vercel: Project > Settings > Environment Variables, add `TMDB_READ_ACCESS_TOKEN` (your TMDB v4 *API Read Access Token*) for Production and Preview. Redeploy.
2. Do **not** create any `VITE_` variable for it. Only `api/*` reads it, on the server. A test fails if browser code references it.
3. Preserve the [official attribution logo](https://www.themoviedb.org/about/logos-attribution) and notice in the footer and credits.
4. Optional: `TMDB_READ_ACCESS_TOKEN=... npm run tmdb:verify` checks every id in `src/data/tmdb-ids.ts` against TMDB. `npm run tmdb:suggest "Title" 2026` prints search candidates for you to review and add by hand.

### How the integration works

- `GET /api/titles?chunk=N` returns posters, backdrops, synopses, dates and runtimes for a fixed group of 12 titles. Chunks are deterministic, so Vercel's CDN caches each URL (`s-maxage=86400, stale-while-revalidate=604800`). `GET /api/title?id=<content id>` adds top-billed cast.
- **Explicit ids only.** `src/data/tmdb-ids.ts` maps each stable content id to a TMDB id. Clients never send TMDB ids or paths; only whitelisted ids and chunk numbers are accepted, and upstream paths are built server-side.
- **Wrong-id guard.** Each mapping records the expected title and year. If TMDB returns something different, artwork is withheld (`status: "mismatch"`) and the typographic fallback is shown.
- Caching and limits: per-instance TTL cache with in-flight de-duplication, a 6 s upstream timeout, 5 concurrent upstream calls, and a best-effort per-IP limit (40 requests/minute per instance). The browser caches chunks for 24 h and remembers "unavailable" for 10 minutes.
- Without a token or when TMDB is down, the API answers `available: false` and the site uses typographic posters. Nothing breaks.
- TMDB data never overwrites curated chronology, prerequisites, runtimes or roadmap scores. TMDB's runtime is shown beside the curated one.
- Future unmapped titles use the typographic fallback.

## Deployment (Vercel)

Build dist with the Vite preset. scripts/pageMetadata.ts produces clean URL pages, social metadata, sitemap and 404.html. vercel.json enforces CSP. Confirm real HTTP status, OAuth callbacks, headers and artwork on an approved preview before launch.

## Architecture

```
api/          titles.ts, title.ts (Vercel functions) · _lib/tmdb.ts (client, guard, cache, limits, handlers)
src/
  algorithms/ graph · packer · planner · order · roadmap
  data/       catalog + editorial data · tmdb-ids.ts · art.ts · roadmaps.ts · presets.ts · connections.ts
  services/   tmdb.ts (browser fetch + cache)
  context/    ProgressContext · TmdbContext (lazy, chunked loading)
  components/ PosterImage (skeleton, lazy, fallback) · Poster · Art · QuickStatus · ConnectionMap · ui
  pages/      Home · Timeline · Universes · UniverseDetail · Roadmaps · RoadmapDetail · Library · TitleDetail · Planner
  tests/      planner, catalog, progress, share, tmdb
scripts/      tmdb-check.mjs
```

## Planner algorithm

Eligibility filters, then hard prerequisites (always added) versus soft prerequisites (ordering only). Tiers: Essential 80+, Recommended 50+, Optional. Within each tier the planner picks the title whose missing bundle has the best score per minute and fits the budget, then runs a bounded swap search that never trades down a tier. Days are packed without reordering; if whole titles cannot fit, the lowest-value leaf is dropped and reported. It never exceeds the budget and never silently drops a required prerequisite. It is a **heuristic, not guaranteed optimal**. Scores are editorial and never claim that a character or story appears in an unreleased film.

## Data honesty

- 136 titles. Film dates and runtimes are from widely published listings and are **not individually verified** (`lastVerified: null`, shown as "unverified"). Some series runtimes are estimates (shown with ≈).
- Checked against sources on 2026-12-12: Avengers: Doomsday, Spider-Man: Brand New Day, Wonder Man, Daredevil: Born Again season 2. Source links are in each record.
- Chronology, prerequisites, phase grouping, relevance scores and roadmap levels are editorial recommendations.

## Known limitations

- Mappings are checked against TMDB. Credits, rights and production use still require review.
- Rate limiting is per serverless instance, not global.
- Synopses are mostly placeholders; TMDB overviews are hidden until revealed because they can contain spoilers.
- Episodes are tracked where counts are known. Unknown durations stay outside generated schedules. Guest data stays local. Account sync needs both reviewed migrations.

## License

MIT for original source code only (`LICENSE`). Marvel names, characters and artwork belong to their owners. TMDB data and images are subject to TMDB's terms.
