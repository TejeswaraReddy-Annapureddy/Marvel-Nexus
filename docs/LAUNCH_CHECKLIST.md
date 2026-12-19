# Marvel Nexus — Launch Checklist (v1.0.0 Baseline)

## Completed & Verified (19 Dec 2026)

- [x] `npm run typecheck` passed (0 errors)
- [x] `npm test` passed (`13/13` files, `189/189` tests)
- [x] `npm run build` passed (`dist/` built cleanly)
- [x] `npm audit --audit-level=low` passed (`0` vulnerabilities)
- [x] Secret scan across 143 tracked files & 4 commits (`0` hits)
- [x] Pre-migration Production DB dump exists & SHA-256 verified (`FE04E09EC52F5C82B43E8E5C9AAD51808F33EFCB624DE80AB1B1C45C28C151AC`)
- [x] Staging saved plans (588-min legacy & 1,585-min strict) validated offline against `valid_saved_plan`
- [x] Staging Preview cloud cutover verified (`dpl_5gm2tpsYC9hCuPF1GCfaUNdn9fqc` targeting `uecxcvwpikqnqdvcyhwe`)
- [x] Production `VITE_ACCOUNT_SYNC_MODE=cloud` set on Vercel Production scope only
- [x] `feature/cinematic-redesign` (`9754c17`) fast-forward merged to `main` and pushed to `origin/main`
- [x] Production deployment `dpl_7Ag5PvzCAHLZGSTTqxSDrZUERAom` `● Ready` on `https://marvel-nexus-psi.vercel.app`
- [x] Production JS bundle targets `yxxzqoeyjocxuehyskfp`, excludes `uecxcvwpikqnqdvcyhwe`, compiles `ACCOUNT_SYNC_MODE = 'cloud'`
- [x] `/api/titles?chunk=0` & `/api/title?id=iron-man-2008` return HTTP `200` with `"available":true`
- [x] Security headers active on `/my-nexus`; unknown route returns HTTP `404`

## Owner-Reported External Gates
- [x] Production Google OAuth published to **In Production** *(owner-reported)*
- [x] Production DB migrations applied, 12/12 PASS, 8/8 imported entries *(owner-reported)*
- [x] Staging cloud-sync tests passed *(owner-reported)*

## Remaining Post-Launch Owner Checks
- [ ] Run live Google sign-in + reload + progress + saved-plan + export smoke test on https://marvel-nexus-psi.vercel.app
- [ ] Capture clean desktop & mobile screenshots for README and portfolio deck
- [ ] Review & either commit or keep unstaged `.env.example` change
- [ ] Approve pushing `v1.0.0` tag / GitHub Release draft (and docs commit if desired — note pushing to `main` triggers a Vercel Production rebuild)
- [ ] Optionally revoke Vercel **Protection Bypass for Automation** secret if not needed
- [ ] Plan a verified post-launch Supabase backup & isolated restore test
