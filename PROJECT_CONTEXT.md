# PROJECT_CONTEXT.md — Marvel Nexus

> Handoff for a new developer or AI assistant. Update the "Status" and "Open issues" sections whenever they change. Treat the repository as the source of truth over this file.

## 1. What this is
Unofficial, fan-made Marvel watch-order and planning site. Core promise: "tell me my time and what I've seen, give me a prerequisite-aware schedule" (flagship goal: Road to Avengers: Doomsday). Not affiliated with Marvel/Disney/Sony. Audience: India first, then US, then global. Cost target: free tiers only. No ads, no paywall.

## 2. Stack and commands
React 18, TypeScript (strict), Vite 8, Tailwind 3, React Router 7, motion, lucide-react. Vitest 5 (node environment). Vercel (static + `/api` functions). Node >= 22.12 (Vitest 5 requirement).
`npm install` · `npm run dev` · `npm test` · `npm run typecheck` · `npm run build` · `npm run tmdb:verify` (needs `TMDB_READ_ACCESS_TOKEN` in the shell; Node >= 22.18 or add a strip-types flag).

## 3. Repository map
- `src/data/` catalog (factory.ts, content.ts, mcu-more.ts, legacy.ts, index.ts builds `CATALOG`), editorial layers (doomsday.ts scores, prereqs.ts, chronology.ts, roadmaps.ts, presets.ts, connections.ts, art.ts), TMDB ids (`tmdb-ids.ts`) and shared validators (`tmdb-validation.ts`).
- `src/algorithms/` planner (selection), graph, packer, order, roadmap tiers. Pure functions, heavily tested.
- `src/services/tmdb.ts` browser fetch + cache; `src/context/TmdbContext.tsx` chunk loading and retries; `src/context/ProgressContext.tsx` + `src/utils/progress.ts` watch progress.
- `api/titles.ts`, `api/title.ts`, `api/_lib/tmdb.ts` server-side TMDB (token only here).
- `src/pages/*`, `src/components/*` UI. `scripts/tmdb-check.mjs` local id verification.

## 4. Invariants (do not break)
1. **Content ids are permanent.** Progress and shared links key on them. Never rename or reuse.
2. **Curated data is never overwritten by TMDB.** TMDB supplies artwork, synopsis, cast and a comparison runtime only. Chronology, prerequisites, runtimes used by the planner and relevance scores are editorial.
3. **No invented facts.** Unknown runtime/date stays `null` with `runtimeConfidence: 'unverified'`. Estimated runtimes are labelled `estimated` and shown with "≈".
4. **Hard vs soft prerequisites.** `prerequisiteIds` are always added to a plan; `softPrerequisiteIds` only affect ordering.
5. **Credentials stay server-side.** `TMDB_READ_ACCESS_TOKEN` is read only in `api/`. Never a `VITE_` variable.
6. **TMDB ids are explicit.** No title-based matching at runtime. Server rejects artwork when title/year do not match the mapping.
7. Site must work with no TMDB token (typographic fallback).

## 5. TMDB contract
`GET /api/titles?chunk=N&v=<hash>` returns 12 mapped titles (fixed, sorted chunks, CDN-cacheable). `GET /api/title?id=<content id>` adds cast. Item status: `ok` | `mismatch` (permanent) | `error` (transient). Browser caches complete chunks in localStorage for 24 h under `marvel-nexus:tmdb:v3:<hash>:chunk:N`; "not configured" cooldown 60 s in sessionStorage. Cache version = hash of the id map. Attribution (logo + notice) is a licence requirement; TMDB use must stay non-commercial unless TMDB agrees otherwise.

## 6. Persistence keys (localStorage)
`marvel-nexus:progress:v1` (schemaVersion 1; `entries[contentId] = {status, updatedAt}`), `marvel-nexus:theme`, `marvel-nexus:saved-plan:v1`, TMDB cache keys above. Any change to progress shape needs a migration, not a key reset.

## 7. How to add a title
1. Add to the right data file via `movie()`/`season()`; choose a permanent id.
2. Add a `tmdb-ids.ts` entry (find the id with `npm run tmdb:suggest`, review by hand) and run `npm run tmdb:verify`.
3. Add editorial layers only if relevant: roadmap lists, `DOOMSDAY_SCORES`, `PREREQ_OVERRIDES`/factory `hard`/`soft`, `CHRONOLOGY`.
4. Run tests; the catalog tests check ids, mappings, prerequisite graph and roadmap tiers.

## 8. Status (fill in on each handoff)
- Last verified locally by the owner: tests, build, 127/127 TMDB mappings. Branch: `feature/cinematic-redesign`.
- Review (this document's date): see REVIEW findings; new test file `src/tests/tmdb-service.test.ts`.

## 9. Open issues (priority order)
TMDB logo asset missing · progress can be overwritten after a failed load · no scroll reset / error boundary · static Open Graph tags · permanent-mismatch chunks never cached and retried · retry exhaustion never recovers · Doomsday/Secret Wars roadmap needs updating after 18 Dec 2026 release · placeholder synopses · India release dates missing.

## 10. Planned (not started)
Optional accounts + sync (Supabase), regional release dates, achievements, character explorer, custom shareable lists, optional support link (check TMDB commercial terms first).
