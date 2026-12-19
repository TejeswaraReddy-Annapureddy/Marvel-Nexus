# Marvel Nexus — Launch Checklist (v1.0.0 Baseline)

## Completed & Verified (19 Dec 2026)

- [x] `npm run typecheck` passed (0 errors)
- [x] `npm test` passed (`13/13` files, `189/189` tests)
- [x] `npm run build` passed (`dist/` built cleanly)
- [x] `npm audit --audit-level=low` passed (`0` vulnerabilities)
- [x] Gitleaks v8.30.1 full-history scan passed (`0` real credentials; 1 false positive documented in `docs/SECURITY.md`)
- [x] Desktop & mobile screenshots captured from live Production into `docs/screenshots/` and added to `README.md`
- [x] Operational metadata redacted from public Markdown docs; `LICENSE` updated to `Copyright (c) 2026 Tejeswara Reddy`
- [x] Pre-migration Production DB dump exists & SHA-256 verified (`FE04E09EC52F5C82B43E8E5C9AAD51808F33EFCB624DE80AB1B1C45C28C151AC`)
- [x] Staging saved plans (588-min legacy & 1,585-min strict) validated offline against `valid_saved_plan`
- [x] Staging Preview cloud cutover verified (`<preview-deployment-id>` targeting `<staging-project-ref>`)
- [x] Production `VITE_ACCOUNT_SYNC_MODE=cloud` set on Vercel Production scope only
- [x] `feature/cinematic-redesign` (`9754c17`) fast-forward merged to `main` and pushed to `origin/main`
- [x] Production deployment `<production-deployment-id>` `● Ready` on `https://marvel-nexus-psi.vercel.app`
- [x] Production JS bundle targets `<production-project-ref>`, excludes `<staging-project-ref>`, compiles `ACCOUNT_SYNC_MODE = 'cloud'`
- [x] `/api/titles?chunk=0` & `/api/title?id=iron-man-2008` return HTTP `200` with `"available":true`
- [x] Security headers active on `/my-nexus`; unknown route returns HTTP `404`

## Owner-Reported External Gates
- [x] Production Google OAuth published to **In Production** *(owner-reported)*
- [x] Production DB migrations applied, 12/12 PASS, 8/8 imported entries *(owner-reported)*
- [x] Staging cloud-sync tests passed *(owner-reported)*

## Remaining Post-Launch Owner Checks
- [ ] Run live Google sign-in + reload + progress + saved-plan + export smoke test on https://marvel-nexus-psi.vercel.app
- [ ] Review & merge `docs/v1.0.0-closure` PR into `main` (note: pushing to `main` triggers a Vercel Production rebuild)
- [ ] Approve pushing `v1.0.0` tag and publishing GitHub Release
- [ ] Optionally revoke Vercel **Protection Bypass for Automation** secret if not needed
- [ ] Plan a verified post-launch Supabase backup & isolated restore test
