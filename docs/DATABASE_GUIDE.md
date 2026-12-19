# Marvel Nexus — Database Guide

## 1. Environments (Strictly Separate)

| Environment | Supabase Project Ref | URL | Status |
| --- | --- | --- | --- |
| **Staging** | `<staging-project-ref>` (`Marvel-Nexus-staging`, Mumbai) | `https://<staging-project-ref>.supabase.co` | `[HISTORICAL/VERIFIED]` Reconciled with 7 helpers + `nexus_sync` + Mig 2 `valid_progress` |
| **Production** | `<production-project-ref>` (`Marvel-Nexus`) | `https://<production-project-ref>.supabase.co` | `[HISTORICAL — owner-reported 19 Dec 2026]` Migrations applied, 12/12 checks PASS, 8/8 imported entries |

## 2. Schema & Migrations

1. **[supabase/migrations/202612150001_nexus_sync.sql](../supabase/migrations/202612150001_nexus_sync.sql)** *(NOT idempotent — never rerun on populated databases)*:
   - Takes exclusive locks on `public.watch_progress` and `public.saved_plans` and validates Auth table privileges, non-null/finite legacy timestamps, zero duplicates, empty `saved_plans`, and enabled RLS.
   - Creates `nexus_private` schema (all privileges revoked from `public`, `anon`, `authenticated`).
   - Creates `nexus_private.valid_progress(jsonb)` (original 127 catalog IDs) and 7 saved-plan helpers (`valid_catalog_id`, `valid_catalog_episode`, `valid_plan_string`, `valid_plan_number`, `valid_plan_integer`, `valid_plan_string_array`, `valid_saved_plan`).
   - Creates `nexus_private.accounts` (`owner uuid PK -> auth.users(id) on delete cascade`, `revision uuid`, `payload jsonb`, `bounded_snapshot` check ≤ 1,048,576 bytes, RLS enabled, all browser privileges revoked).
   - Imports `public.watch_progress` rows into `nexus_private.accounts` and verifies imported row count and validity.
   - Freezes `public.watch_progress` and `public.saved_plans` with restrictive `using (false) with check (false)` policies and revokes browser grants.
   - Adds restrictive owner-only policy `nexus_profile_owner` on `public.profiles`.
   - Creates `nexus_private.current_session(uuid)` (verifies matching `auth.sessions` row not expired).
   - Creates three `SECURITY DEFINER`, `set search_path = ''` RPCs granted exclusively to `authenticated`:
     - `public.nexus_sync(expected_owner uuid, expected_revision uuid, proposed jsonb)`
     - `public.nexus_export(expected_owner uuid)`
     - `public.nexus_delete(expected_owner uuid, confirmation text)`
2. **[supabase/migrations/202612160001_catalog_limits.sql](../supabase/migrations/202612160001_catalog_limits.sql)**:
   - Replaces `nexus_private.valid_progress(jsonb)` with the 136-title allowlist (adds 9 titles; raises episode limits for `daredevil-born-again-s2` 0→8, `visionquest-s1` 0→8, `x-men-97-s2` 0→9).
   - Because `valid_catalog_id` and `valid_catalog_episode` delegate to `valid_progress`, updating `valid_progress` updates saved-plan catalog validation automatically.

## 3. Verified Function Body Checksums (LF-normalized, trimmed)

`[VERIFIED]` Computed directly from the checked-in SQL files:

| Function | Normalized MD5 | Bytes |
| --- | --- | --- |
| `nexus_private.valid_catalog_id(text)` | `4ae11e00d90343d8af889d95d018826d` | 266 |
| `nexus_private.valid_catalog_episode(text,integer)` | `b833553fb6d021cf98a78b0f755ce828` | 316 |
| `nexus_private.valid_plan_string(jsonb,integer,boolean)` | `a0e92b7a0a3c666ef63de159245ebf75` | 193 |
| `nexus_private.valid_plan_number(jsonb,numeric,numeric)` | `c18f44407163b727817ddd0c273a8787` | 274 |
| `nexus_private.valid_plan_integer(jsonb,numeric,numeric)` | `e07c5de7e268b722648e4ee2fb1c1887` | 178 |
| `nexus_private.valid_plan_string_array(jsonb,integer,integer,boolean)` | `c67c19cf9b7a884d29401c8a7e6b029e` | 537 |
| `nexus_private.valid_saved_plan(jsonb)` | `dde11aa82204f216ee4cb561351fcdc4` | 7571 |
| `nexus_private.valid_progress(jsonb)` (Mig 2) | `94c0ce627ff12b0eb58e4ac879343ba7` | 4602 |
| `public.nexus_sync(uuid,uuid,jsonb)` (Mig 1 original) | `40051bb8dac336833acdca0811e617ea` | 1820 |
| `public.nexus_sync(uuid,uuid,jsonb)` (revised `proposed ? 'plan'` guard) | `6ec568dee93ca2fa75098f51c026a499` | 1828 |

## 4. Saved-Plan Validation & Staging Drift History

- `[HISTORICAL]` Staging had originally been initialized with an older revision of Migration 1 (missing the 7 saved-plan helpers and using an older 4-field check inside `nexus_sync`), plus Migration 2's `valid_progress`.
- `[VERIFIED]` Both live staging saved plans (Account A: 588-min legacy plan without `schedule`; Account B: 1,585-min strict 14-day/120-min plan with `schedule`) passed offline validation against every `valid_saved_plan` rule and Migration 2's 136-title limits.
- `[LIMITATION]` The standalone staging reconciliation patch SQL was delivered in review chat and is **not** checked into `supabase/migrations/` (intentionally, so it cannot be accidentally rerun against Production).
- `[LIMITATION]` When adding new catalog titles in the future, always ship a follow-up `create or replace function nexus_private.valid_progress(entries jsonb)` migration alongside `src/data/` updates so client and server allowlists remain aligned.

## 5. Review & Utility SQL Files (`supabase/review/`)

- `phase1_preflight.sql`, `phase2_read_only.sql`, `phase2_function_check.sql` — read-only preflight checks.
- `production_import_check.sql`, `production_recovery_fingerprint.sql` — import parity and recovery hash comparison.
- `staging_legacy_fixture.sql`, `staging_permissions.sql`, `staging_results.sql` — empty-staging fixture and aggregate checks.
- **Never** run `staging_legacy_fixture.sql` or `scripts/staging-sql.mjs` against Production.
