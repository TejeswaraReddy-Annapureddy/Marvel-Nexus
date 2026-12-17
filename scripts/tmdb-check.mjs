
import {
  TMDB_REFS,
} from '../src/data/tmdb-ids.ts';

import {
  titlesMatch,
  yearsMatch,
  safeImagePath,
} from '../src/data/tmdb-validation.ts';

const token = process.env.TMDB_READ_ACCESS_TOKEN;

if (!token) {
  console.error(
    'Set TMDB_READ_ACCESS_TOKEN in your shell first.'
  );

  process.exit(1);
}

const API_BASE = 'https://api.themoviedb.org/3';

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

async function get(path) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      accept: 'application/json',
    },
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(
      `HTTP ${response.status}: ${path}`
    );
  }

  return response.json();
}

async function suggest(title, year) {
  if (!title) {
    console.error(
      'Usage: npm run tmdb:suggest -- "Title" 2026'
    );

    process.exitCode = 1;
    return;
  }

  for (const kind of ['movie', 'tv']) {
    const params = new URLSearchParams({
      query: title,
      language: 'en-US',
    });

    if (year) {
      params.set(
        kind === 'movie'
          ? 'year'
          : 'first_air_date_year',
        year
      );
    }

    const data = await get(
      `/search/${kind}?${params}`
    );

    console.log(`\n${kind.toUpperCase()} CANDIDATES`);

    for (const item of data.results.slice(0, 5)) {
      console.log(
        item.id,
        item.title ?? item.name,
        item.release_date ?? item.first_air_date ?? 'TBA'
      );
    }
  }

  console.log(
    '\nReview candidates manually before updating TMDB_REFS.'
  );
}

async function verify() {
  const entries = Object.entries(TMDB_REFS);

  let verified = 0;
  let mismatches = 0;
  let errors = 0;
  let posters = 0;
  let backdrops = 0;

  const missingArtwork = [];

  console.log(
    `\nVerifying ${entries.length} TMDB mappings...\n`
  );

  for (const [id, ref] of entries) {
    try {
      const data = await get(
        `/${ref.kind}/${ref.tmdbId}?language=en-US`
      );

      const actualTitle =
        data.title ?? data.name;

      const originalTitle =
        data.original_title ?? data.original_name;

      const titleOK =
        titlesMatch(ref.title, actualTitle) ||
        titlesMatch(ref.title, originalTitle);

      const idOK = data.id === ref.tmdbId;

      let date =
        data.release_date ?? data.first_air_date;

      let poster = safeImagePath(data.poster_path);

      const backdrop =
        safeImagePath(data.backdrop_path);

      let seasonOK = true;

      if (
        ref.kind === 'tv' &&
        ref.season !== undefined
      ) {
        const season = await get(
          `/tv/${ref.tmdbId}/season/${ref.season}?language=en-US`
        );

        seasonOK =
          season.season_number === ref.season;

        date = season.air_date;

        poster =
          safeImagePath(season.poster_path) ??
          poster;
      }

      const yearOK = yearsMatch(ref.year, date);

      if (!idOK || !titleOK || !yearOK || !seasonOK) {
        mismatches++;

        console.log(`MISMATCH ${id}`);
        console.log(
          `  Expected: ${ref.title} (${ref.year})`
        );
        console.log(
          `  Actual:   ${actualTitle ?? '?'} (${date ?? 'TBA'})`
        );
        console.log(
          `  ID: ${idOK ? 'OK' : 'FAIL'} | ` +
          `Title: ${titleOK ? 'OK' : 'FAIL'} | ` +
          `Year: ${yearOK ? 'OK' : 'FAIL'} | ` +
          `Season: ${seasonOK ? 'OK' : 'FAIL'}`
        );
      } else {
        verified++;

        if (poster) posters++;
        if (backdrop) backdrops++;

        if (!poster || !backdrop) {
          missingArtwork.push({
            id,
            poster: Boolean(poster),
            backdrop: Boolean(backdrop),
          });
        }
      }
    } catch (error) {
      errors++;

      console.log(
        `ERROR ${id}: ${error.message}`
      );
    }

    await sleep(120);
  }

  console.log('\n========== TMDB AUDIT ==========');
  console.log(`Total mappings:     ${entries.length}`);
  console.log(`Verified:           ${verified}`);
  console.log(`Mismatches:         ${mismatches}`);
  console.log(`Request errors:     ${errors}`);
  console.log(`Valid poster paths: ${posters}/${entries.length}`);
  console.log(`Valid backdrops:    ${backdrops}/${entries.length}`);

  if (missingArtwork.length > 0) {
    console.log('\nMissing artwork:');

    console.table(missingArtwork);
  }

  console.log('================================\n');

  if (mismatches > 0 || errors > 0) {
    process.exitCode = 1;
  }
}

try {
  const mode = process.argv[2];

  if (mode === 'suggest') {
    await suggest(
      process.argv[3],
      process.argv[4]
    );
  } else {
    await verify();
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
