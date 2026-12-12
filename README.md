# Marvel Nexus

*Every Universe. Every Story. One Destination.*

An **unofficial, fan-made** Marvel watchlist planner and multiverse explorer. Marvel Nexus is not affiliated with or endorsed by Marvel, Disney, Sony or any other rights holder. It hosts no video, links to no streams and ships no third-party artwork.

## Features

- **Doomsday planner**: pick a goal and your time (5, 10, 20, 30 hours or any amount). The planner adds required prerequisites, treats recommended background as cuttable, and explains every title it picked or skipped.
- **Quick history presets**: completely new, watched the Infinity Saga, watched the entire MCU, watched MCU but not X-Men, or custom (your Library). No need to tick dozens of old films.
- **Favourites**: boost your favourite universes and characters among titles that already score for the goal.
- **12 roadmaps** with Essential / Recommended / Ultimate levels, progress tracking, copy, share, print and "plan this roadmap".
- **MCU timeline**: by phase (starting with Iron Man, 2008), release order, story order and recommended order.
- **Universe collections** with completion percentages, checklists and a connection map that separates confirmed, disputed and unestablished links.
- **Library**: search, filters (universe, phase, type, canon, year, status), poster-grid and list views, typographic poster fallback.
- **Progress** saved in `localStorage`, keyed by stable IDs; export/import JSON; reset with confirmation.
- Dark cinematic theme (light mode available), reduced-motion support, keyboard-accessible dialogs, responsive navigation.

## Setup

Requires Node 18 or newer.

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # Vitest
npm run typecheck
npm run build        # outputs dist/
npm run preview
```

## Deployment (Vercel)

1. Push the repository to GitHub.
2. In Vercel choose **Add New > Project**, import the repo. The Vite preset is detected: build command `npm run build`, output directory `dist`.
3. Deploy. `vercel.json` rewrites all routes to `index.html` so deep links such as `/roadmaps/doomsday` work.

No environment variables or credentials are needed. Do not put private keys in `VITE_` variables: they are embedded in the public bundle.

## Screenshots

Run `npm run dev` and capture these pages at about 1280 px and 390 px wide, then save them under `docs/screenshots/` and reference them here: Home, Timeline, Universes, a Roadmap, Library (grid), Planner with a generated Doomsday plan.

## Architecture

```
src/
  algorithms/  graph.ts (validation, topological order) · packer.ts (day packing) · planner.ts (selection)
               order.ts (release / story / recommended order) · roadmap.ts (tier resolution)
  data/        factory.ts + franchise files (content, mcu-more, legacy) · index.ts builds CATALOG
               doomsday.ts (editorial scores) · prereqs.ts · chronology.ts · roadmaps.ts · presets.ts · connections.ts · meta.ts
  types/       ContentItem, progress and planner types
  components/  ui, Poster (typographic fallback), ConnectionMap, ConfirmDialog
  pages/       Home, Timeline, Universes, UniverseDetail, Roadmaps, RoadmapDetail, Library, Planner
  context/ hooks/ utils/ config/ tests/
```

Content, roadmap definitions and user progress are separate. Everything below `src/pages` is framework-free logic, so a Spring Boot + PostgreSQL backend can later replace `src/data`.

Poster integration: implement `PosterProvider` in `src/config/posters.ts` (for example a serverless proxy for TMDB with its attribution) and fill `posterRef`. Until then every title uses an original typographic fallback.

## Planner algorithm

1. **Eligibility**: drops unreleased titles, unknown runtimes, excluded categories (animated, series, legacy/disputed universes) and titles longer than a day when splitting is off.
2. **Hard vs soft prerequisites**: hard prerequisites (for example Infinity War before Endgame) are always added. Soft prerequisites are recommended background used only for ordering, so they never make a plan more expensive.
3. **Tiers**: Essential (score 80+), Recommended (50+), Optional. Depth picks the cut-off.
4. **Selection**: within each tier, repeatedly add the title whose missing bundle (itself plus unwatched hard prerequisites) has the best score per minute and still fits the budget. A bounded swap search then replaces single titles with better-value bundles without trading down a tier.
5. **Ordering and packing**: topological order (release or story order), packed into days without reordering. If whole titles cannot fit the days available, the lowest-value leaf is dropped and reported.

It never exceeds the time budget and never silently drops a required prerequisite. It is a **heuristic, not guaranteed optimal** (precedence-constrained knapsack is NP-hard). Relevance scores are editorial and do not claim that any character or story appears in an unreleased film.

## Data sources and honesty

- 127 titles: MCU films and Disney+ series, 13 Fox X-Men films, Raimi and Amazing Spider-Man films, Sony's Spider-Man Universe, Spider-Verse, Fantastic Four, Blade, Ghost Rider, Punisher and other legacy films, Agents of S.H.I.E.L.D., Agent Carter and the Netflix Defenders series.
- Release dates and film runtimes come from widely published listings (training knowledge) and are **not individually verified** (`lastVerified: null`, shown as "unverified").
- **Series runtimes are estimates** (episodes x an assumed average) and shown with ≈.
- Checked against sources on 2026-12-12: Avengers: Doomsday (US 2026-12-18, UK 2026-12-16; about 165 min is a press report), Spider-Man: Brand New Day (2026-07-31; about 150 min from listings), Wonder Man (2026-01-27) and Daredevil: Born Again season 2 (2026-03-04). Source URLs are in each record.
- Chronology, prerequisites, phase grouping by release date, relevance scores and roadmap tiers are editorial judgments.

## Known limitations

- `npm install`, the production build and real Vitest have **not been run** . The logic and tests were type-checked and run in a network-less sandbox; the React files were type-checked only against stand-in library types. Expect to fix small issues on the first real build.
- No licensed posters, so cards use the typographic fallback.
- Synopses are mostly one-line placeholders; character tags are partial, so character favourites match only tagged titles.
- VisionQuest, X-Men '97 season 2, Your Friendly Neighborhood Spider-Man season 2 and the Punisher special have uncertain dates or no runtime and are excluded from plans.
- Daredevil: Born Again season 2 has no episode count or runtime on record.
- Episode-level tracking and the "priority" library filter are not implemented.
- Sharing uses plain text and public roadmap URLs only; plans are not shareable by link.

## Roadmap

Verify runtimes against an official source and set `lastVerified`; licensed poster provider; episode tracking; character journeys; Spring Boot + PostgreSQL backend for accounts and sync.

## License

MIT for original source code only (`LICENSE`). Marvel names, characters and artwork belong to their owners.
