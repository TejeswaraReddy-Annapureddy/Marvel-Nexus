# Marvel Nexus — Portfolio, Resume & LinkedIn Copy

## Resume Entry (Concise)

**Marvel Nexus — Unofficial Marvel Watchlist Planner & Multiverse Explorer**  
*React, TypeScript, Vite, Tailwind CSS, Supabase (Auth/PostgreSQL/PLpgSQL), Vercel Serverless Functions, TMDB API, Vitest*  
Live: https://marvel-nexus-psi.vercel.app · Launched: December 2026

- Designed and launched a local-first web application covering **136 curated Marvel titles** with a deterministic, **prerequisite-aware time-budgeted watch planner** (greedy tier selection + bounded swap search + strict/flexible day packing) across 12 roadmaps.
- Engineered **conflict-safe cloud synchronization** using Google OAuth (PKCE), Web Locks, UUID revision **compare-and-swap (CAS)**, 3-way structural merging, epoch tombstones, and three `SECURITY DEFINER` PostgreSQL RPCs with pinned empty `search_path` and strict server-side JSONB validation.
- Built a **server-side TMDB metadata proxy** on Vercel with explicit ID allowlisting, title/year mismatch guards, layered CDN/browser caching, and per-instance rate limiting, keeping credentials off the client.
- Achieved **189 passing Vitest tests** (including 1,500-input deterministic fuzz invariants), PGlite SQL security/migration verification, strict TypeScript checks, CSP enforcement, and **0 npm audit vulnerabilities**.

---

## LinkedIn Project Summary

I built and launched **Marvel Nexus** (https://marvel-nexus-psi.vercel.app) — an unofficial, fan-made Marvel watchlist planner and multiverse explorer designed to answer one practical question: *"Given my free time and what I've already seen, what should I watch next?"*

**What I built:**
- A **5-step prerequisite-aware watch planner** that packs movies and individual TV episodes into flexible or strict daily schedules while explaining every title picked or skipped.
- **136 curated titles**, **12 roadmaps**, phase/story/release timelines, universe collections, an interactive connection map, and per-episode tracking.
- **Local-first architecture with optional Google sign-in & cloud sync** powered by Supabase Auth (PKCE) and PostgreSQL RPCs using revision-based compare-and-swap, Web Locks, and 3-way structural merges to prevent silent overwrites across devices.
- **Server-side TMDB proxy** on Vercel with explicit ID mapping, mismatch protection, and clean typographic fallbacks.
- **189 automated Vitest tests** (including deterministic fuzzing), offline PGlite SQL tests, strict TypeScript, CSP headers, and clean-URL SEO shells.

*Tech:* React 18 · TypeScript · Vite · Tailwind CSS · Supabase · PostgreSQL/PLpgSQL · Vercel Serverless · TMDB API · Vitest

*(Independent fan project — not affiliated with Marvel, Disney, or Sony. Uses the TMDB API but is not endorsed or certified by TMDB.)*

---

## Interview Talking Points

1. **Why CAS + 3-way structural merge instead of "last write wins"?** Prevents silent overwrites when two tabs/devices edit different episodes or go offline; handles key reordering in PostgreSQL `JSONB`.
2. **Why `SECURITY DEFINER` RPCs instead of direct table writes?** Guarantees every snapshot update passes ownership, active-session, revision, byte-size, progress, and full saved-plan validation atomically while keeping legacy tables frozen.
3. **Why a fail-closed `VITE_ACCOUNT_SYNC_MODE` flag?** Allows shipping Google sign-in safely in local-only mode before database migrations are verified, preventing accidental client/schema mismatches.
4. **Biggest real-world lesson?** Staging schema drift (missing helper functions) taught the value of checksum verification, 3VL-safe SQL diagnostics, and testing existing legacy payloads before enforcing stricter validators.
