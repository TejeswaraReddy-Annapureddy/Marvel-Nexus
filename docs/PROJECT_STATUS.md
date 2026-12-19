# Marvel Nexus — Project Status (Post-Launch Baseline)

**Snapshot date:** 19 December 2026  
**Overall status:** **LIVE IN PRODUCTION (`v1.0.0`)**

## Verified Production Facts
- `[VERIFIED]` Live URL: https://marvel-nexus-psi.vercel.app
- `[VERIFIED]` Branch & launch commit: `main` at `9754c176ef1634292485e91a1c0a803d35f1c3c6`
- `[VERIFIED]` Vercel deployment: `<production-deployment-id>` (`● Ready`, builds `λ api/title` + `λ api/titles`)
- `[VERIFIED]` Production JS targets Supabase ref `<production-project-ref>`, excludes staging ref `<staging-project-ref>`, and runs `ACCOUNT_SYNC_MODE = 'cloud'`
- `[VERIFIED]` `/api/titles?chunk=0` and `/api/title?id=iron-man-2008` return HTTP `200` with `"available":true`
- `[VERIFIED]` `/my-nexus` serves security headers; unknown routes return HTTP `404`
- `[VERIFIED]` `typecheck` PASS, `vitest` 13/13 files (189/189 tests) PASS, `build` PASS, `npm audit` 0 vulnerabilities
- `[VERIFIED]` Gitleaks v8.30.1 full-history scan (5 commits, ~868 KB) found `0` real secrets (1 false positive in `src/data/art.ts:29`: `'secret-wars': 'avengers-secret-wars-2027'`).
- `[VERIFIED]` Live desktop (1280×720) and mobile (390×844) screenshots captured into `docs/screenshots/` and embedded in `README.md`.
- `[VERIFIED]` Operational metadata (local paths, Supabase project refs, Vercel IDs, raw email) redacted from public Markdown docs; `LICENSE` updated to `Copyright (c) 2026 Tejeswara Reddy`.
- `[VERIFIED]` Pre-migration Production dump exists (`397,682` bytes) with matching SHA-256 `FE04E09EC52F5C82B43E8E5C9AAD51808F33EFCB624DE80AB1B1C45C28C151AC`

## Owner-Reported / Historical Milestones
- `[HISTORICAL]` Staging DB reconciled (7 helpers + `nexus_sync` + Mig 2 `valid_progress`); both live staging plans passed offline validation; staging cloud sync PASS.
- `[HISTORICAL]` Production Google OAuth published to **In Production**.
- `[HISTORICAL]` Production DB migrations applied and verified 12/12 PASS with 8/8 imported entries.

## Remaining Unverified / Open Items
- `[UNVERIFIED]` Full isolated restore of the Production logical dump (earlier local PG 17.12 attempt failed on managed `realtime.list_changes`).
- `[UNVERIFIED]` Live interactive Production browser smoke test with the owner's Google account (sign-in, reload, progress, saved plan, export).
- `[LIMITATION]` `feature/cinematic-redesign` branch is retained intact until owner approves deletion.

## Out of Scope / Future Roadmap
- Automated Playwright/e2e browser tests & accessibility audit
- Live desktop/mobile screenshots for README & portfolio deck
- Post-Doomsday roadmap review once public release status is confirmed
- Optional future features (character explorer, shareable custom lists, regional/streaming info, self-hosted fonts)
