# Marvel Nexus — Backup and Restore Guide

> **Important honesty notice:** The Production logical database dump exists and its SHA-256 checksum is verified, **but a full isolated restore has NOT yet succeeded.** Do not treat the dump as a proven restore procedure until an isolated restore and fingerprint match succeed.

## 1. Verified Backup Inventory (19 Dec 2026)

| Artifact | Location | Size | SHA-256 | Status |
| --- | --- | --- | --- | --- |
| **Original Production DB Dump** | `C:\MarvelNexus-Recovery\production-backups\MarvelNexus-production-20261217-184725.dump` | `397,682` bytes | `FE04E09EC52F5C82B43E8E5C9AAD51808F33EFCB624DE80AB1B1C45C28C151AC` | `[VERIFIED]` Exists, hash matches |
| **Secondary Verified Dump Copy** | Created during closure (see closure report for exact filename) | `397,682` bytes | Matches original | `[VERIFIED]` Copy-only; original untouched |
| **Supabase Root CA** | `C:\MarvelNexus-Recovery\prod-ca-2021.crt` | Present | Not hashed here | `[VERIFIED]` Exists (public CA cert) |
| **Git Repository** | `C:\Files\Coding Files\Projects\marvel-nexus\marvel-nexus` & private GitHub remote | — | Launch commit `9754c176ef1634292485e91a1c0a803d35f1c3c6` | `[VERIFIED]` Source of truth |
| **Final Closure Source Archive** | Outside repo (see closure report for exact path & hash) | — | Recorded in `.sha256` sidecar | Excludes `.env*`, `node_modules`, `dist`, DB dumps |

## 2. What the Database Dump Contains vs. Excludes

- **Included:** PostgreSQL 17.12 database objects and table data (pre-migration snapshot taken 17 Dec 2026, before the 19 Dec Production migrations!).
- **Excluded:** Supabase project configuration, Auth provider settings, Google OAuth client secrets, JWT/signing keys, Vercel environment variables, cluster-global roles/passwords, and Storage object bytes (0 buckets / 0 objects recorded at `[HISTORICAL]` 17 Dec snapshot).
- **Important:** Because the 17 Dec dump was taken **before** the 19 Dec Production migration and live cloud sync writes, take a fresh encrypted logical dump if you want a post-launch snapshot.

## 3. Earlier Restore Attempt Status

- `[HISTORICAL]` An isolated local PostgreSQL 17.12 restore failed on the Supabase-managed `realtime.list_changes` object (`log_min_messages` permission error). That partial database was preserved, not reused.
- `[UNVERIFIED]` A subsequent full restore and fingerprint comparison (`supabase/review/production_recovery_fingerprint.sql`) is not verified as passing.
- **Recommended path forward:** Use a supported Supabase restore/branching workflow or a dedicated fresh PostgreSQL/Supabase instance with verified role compatibility before relying on the dump for disaster recovery. Never restore into the live Production or Staging database.

## 4. Taking a Future Manual Dump (Reference Only)

```powershell
# Run only to a NEW unique filename on a BitLocker-protected, non-synced folder.
$env:PGSSLMODE = 'verify-full'
$env:PGSSLROOTCERT = 'C:\MarvelNexus-Recovery\prod-ca-2021.crt'
pg_dump -W --verbose --format=custom --host '<host>' --port 5432 --username '<username>' --dbname postgres --file '<new-unique-path.dump>'
Get-FileHash -LiteralPath '<new-unique-path.dump>' -Algorithm SHA256
pg_restore --list '<new-unique-path.dump>' | Out-Null
```
Never commit `.dump` files, connection strings, passwords, or exported user JSON into Git.
