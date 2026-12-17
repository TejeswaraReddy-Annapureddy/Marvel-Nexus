/**
 * Explicit TMDB ids for catalog titles. Matching by title is never used.
 *
 * Every entry also records the title and year we EXPECT TMDB to return. The server refuses to show
 * artwork when the response does not match (see api/_lib/tmdb.ts), so a wrong id degrades to the
 * typographic fallback instead of showing the wrong poster. Run `npm run tmdb:verify` with a token to
 * check every id against TMDB. Titles without an entry here simply use the fallback.
 *
 * This file has no imports on purpose: it is bundled into both the browser app and the API functions.
 */
export interface TmdbRef {
  kind: 'movie' | 'tv';
  tmdbId: number;
  /** Expected TMDB title (movies) or series name (tv). Compared loosely. */
  title: string;
  /** Expected release year (movies) or season air year (tv). One year of slack is allowed. */
  year: number;
  season?: number;
}

const m = (tmdbId: number, title: string, year: number): TmdbRef => ({ kind: 'movie', tmdbId, title, year });
const t = (tmdbId: number, title: string, year: number, season: number): TmdbRef => ({ kind: 'tv', tmdbId, title, year, season });

export const TMDB_REFS: Record<string, TmdbRef> = {
  'punisher-one-last-kill-2026': m(1439930, 'The Punisher: One Last Kill', 2026),
  'the-consultant-2011': m(76122, 'Marvel One-Shot: The Consultant', 2011),
  'a-funny-thing-happened-on-the-way-to-thors-hammer-2011': m(76535, "Marvel One-Shot: A Funny Thing Happened on the Way to Thor's Hammer", 2011),
  'item-47-2012': m(119569, 'Marvel One-Shot: Item 47', 2012),
  'agent-carter-one-shot-2013': m(211387, 'Marvel One-Shot: Agent Carter', 2013),
  'all-hail-the-king-2014': m(253980, 'Marvel One-Shot: All Hail the King', 2014),
  'i-am-groot-s1': t(232125,'I Am Groot',2022,1),
  'i-am-groot-s2': t(232125,'I Am Groot',2023,2),
  'spider-noir-s1': t(220102,'Spider-Noir',2026,1),
  // Infinity Saga
  'iron-man-2008': m(1726, 'Iron Man', 2008),
  'the-incredible-hulk-2008': m(1724, 'The Incredible Hulk', 2008),
  'iron-man-2-2010': m(10138, 'Iron Man 2', 2010),
  'thor-2011': m(10195, 'Thor', 2011),
  'captain-america-the-first-avenger-2011': m(1771, 'Captain America: The First Avenger', 2011),
  'the-avengers-2012': m(24428, 'The Avengers', 2012),
  'iron-man-3-2013': m(68721, 'Iron Man 3', 2013),
  'thor-the-dark-world-2013': m(76338, 'Thor: The Dark World', 2013),
  'captain-america-the-winter-soldier-2014': m(100402, 'Captain America: The Winter Soldier', 2014),
  'guardians-of-the-galaxy-2014': m(118340, 'Guardians of the Galaxy', 2014),
  'avengers-age-of-ultron-2015': m(99861, 'Avengers: Age of Ultron', 2015),
  'ant-man-2015': m(102899, 'Ant-Man', 2015),
  'captain-america-civil-war-2016': m(271110, 'Captain America: Civil War', 2016),
  'doctor-strange-2016': m(284052, 'Doctor Strange', 2016),
  'guardians-of-the-galaxy-vol-2-2017': m(283995, 'Guardians of the Galaxy Vol. 2', 2017),
  'spider-man-homecoming-2017': m(315635, 'Spider-Man: Homecoming', 2017),
  'thor-ragnarok-2017': m(284053, 'Thor: Ragnarok', 2017),
  'black-panther-2018': m(284054, 'Black Panther', 2018),
  'avengers-infinity-war-2018': m(299536, 'Avengers: Infinity War', 2018),
  'ant-man-and-the-wasp-2018': m(363088, 'Ant-Man and the Wasp', 2018),
  'captain-marvel-2019': m(299537, 'Captain Marvel', 2019),
  'avengers-endgame-2019': m(299534, 'Avengers: Endgame', 2019),
  'spider-man-far-from-home-2019': m(429617, 'Spider-Man: Far From Home', 2019),
  // Multiverse Saga films
  'black-widow-2021': m(497698, 'Black Widow', 2021),
  'shang-chi-2021': m(566525, 'Shang-Chi and the Legend of the Ten Rings', 2021),
  'eternals-2021': m(524434, 'Eternals', 2021),
  'spider-man-no-way-home-2021': m(634649, 'Spider-Man: No Way Home', 2021),
  'doctor-strange-multiverse-of-madness-2022': m(453395, 'Doctor Strange in the Multiverse of Madness', 2022),
  'thor-love-and-thunder-2022': m(616037, 'Thor: Love and Thunder', 2022),
  'black-panther-wakanda-forever-2022': m(505642, 'Black Panther: Wakanda Forever', 2022),
  'ant-man-and-the-wasp-quantumania-2023': m(640146, 'Ant-Man and the Wasp: Quantumania', 2023),
  'guardians-of-the-galaxy-vol-3-2023': m(447365, 'Guardians of the Galaxy Vol. 3', 2023),
  'the-marvels-2023': m(609681, 'The Marvels', 2023),
  'deadpool-and-wolverine-2024': m(533535, 'Deadpool & Wolverine', 2024),
  'captain-america-brave-new-world-2025': m(822119, 'Captain America: Brave New World', 2025),
  'thunderbolts-2025': m(986056, 'Thunderbolts*', 2025),
  'fantastic-four-first-steps-2025': m(617126, 'The Fantastic 4: First Steps', 2025),
  'avengers-doomsday-2026': m(1003596, 'Avengers: Doomsday', 2026),
  'avengers-secret-wars-2027': m(1003598, 'Avengers: Secret Wars', 2027),
  // Fox X-Men
  'x-men-2000': m(36657, 'X-Men', 2000),
  'x2-2003': m(36658, 'X2', 2003),
  'x-men-the-last-stand-2006': m(36668, 'X-Men: The Last Stand', 2006),
  'x-men-origins-wolverine-2009': m(2080, 'X-Men Origins: Wolverine', 2009),
  'x-men-first-class-2011': m(49538, 'X-Men: First Class', 2011),
  'the-wolverine-2013': m(76170, 'The Wolverine', 2013),
  'x-men-days-of-future-past-2014': m(127585, 'X-Men: Days of Future Past', 2014),
  'deadpool-2016': m(293660, 'Deadpool', 2016),
  'x-men-apocalypse-2016': m(246655, 'X-Men: Apocalypse', 2016),
  'logan-2017': m(263115, 'Logan', 2017),
  'deadpool-2-2018': m(383498, 'Deadpool 2', 2018),
  'dark-phoenix-2019': m(320288, 'Dark Phoenix', 2019),
  'the-new-mutants-2020': m(340102, 'The New Mutants', 2020),
  // Spider-Man screen history
  'spider-man-2002': m(557, 'Spider-Man', 2002),
  'spider-man-2-2004': m(558, 'Spider-Man 2', 2004),
  'spider-man-3-2007': m(559, 'Spider-Man 3', 2007),
  'the-amazing-spider-man-2012': m(1930, 'The Amazing Spider-Man', 2012),
  'the-amazing-spider-man-2-2014': m(102382, 'The Amazing Spider-Man 2', 2014),
  'venom-2018': m(335983, 'Venom', 2018),
  'venom-let-there-be-carnage-2021': m(580489, 'Venom: Let There Be Carnage', 2021),
  'morbius-2022': m(526896, 'Morbius', 2022),
  'madame-web-2024': m(634492, 'Madame Web', 2024),
  'venom-the-last-dance-2024': m(912649, 'Venom: The Last Dance', 2024),
  'kraven-the-hunter-2024': m(539972, 'Kraven the Hunter', 2024),
  'spider-man-into-the-spider-verse-2018': m(324857, 'Spider-Man: Into the Spider-Verse', 2018),
  'spider-man-across-the-spider-verse-2023': m(569094, 'Spider-Man: Across the Spider-Verse', 2023),
  // Other legacy films
  'fantastic-four-2005': m(9738, 'Fantastic Four', 2005),
  'fantastic-four-rise-of-the-silver-surfer-2007': m(1979, 'Fantastic Four: Rise of the Silver Surfer', 2007),
  'fantastic-four-2015': m(166424, 'Fantastic Four', 2015),
  'blade-1998': m(36647, 'Blade', 1998),
  'blade-ii-2002': m(36586, 'Blade II', 2002),
  // Disney+ series
  'wandavision-s1': t(85271, 'WandaVision', 2021, 1),
  'falcon-winter-soldier-s1': t(88396, 'The Falcon and the Winter Soldier', 2021, 1),
  'loki-s1': t(84958, 'Loki', 2021, 1),
  'loki-s2': t(84958, 'Loki', 2023, 2),
  'what-if-s1': t(91363, 'What If...?', 2021, 1),
  'what-if-s2': t(91363, 'What If...?', 2023, 2),
  'what-if-s3': t(91363, 'What If...?', 2024, 3),
  'hawkeye-s1': t(88329, 'Hawkeye', 2021, 1),
  'moon-knight-s1': t(92749, 'Moon Knight', 2022, 1),
  'ms-marvel-s1': t(92782, 'Ms. Marvel', 2022, 1),
  'she-hulk-s1': t(92783, 'She-Hulk: Attorney at Law', 2022, 1),
  'secret-invasion-s1': t(114472, 'Secret Invasion', 2023, 1),
  'echo-s1': t(122226, 'Echo', 2024, 1),
  // Marvel Television
  'agent-carter-s1': t(61550, "Marvel's Agent Carter", 2015, 1),
  'agent-carter-s2': t(61550, "Marvel's Agent Carter", 2016, 2),
  'agents-of-shield-s1': t(1403, "Marvel's Agents of S.H.I.E.L.D.", 2013, 1),
  'agents-of-shield-s2': t(1403, "Marvel's Agents of S.H.I.E.L.D.", 2014, 2),
  'agents-of-shield-s3': t(1403, "Marvel's Agents of S.H.I.E.L.D.", 2015, 3),
  'agents-of-shield-s4': t(1403, "Marvel's Agents of S.H.I.E.L.D.", 2016, 4),
  'agents-of-shield-s5': t(1403, "Marvel's Agents of S.H.I.E.L.D.", 2017, 5),
  'agents-of-shield-s6': t(1403, "Marvel's Agents of S.H.I.E.L.D.", 2019, 6),
  'agents-of-shield-s7': t(1403, "Marvel's Agents of S.H.I.E.L.D.", 2020, 7),
  'daredevil-netflix-s1': t(61889, "Marvel's Daredevil", 2015, 1),
  'daredevil-netflix-s2': t(61889, "Marvel's Daredevil", 2016, 2),
  'daredevil-netflix-s3': t(61889, "Marvel's Daredevil", 2018, 3),
  'jessica-jones-s1': t(38472, "Marvel's Jessica Jones", 2015, 1),
  'jessica-jones-s2': t(38472, "Marvel's Jessica Jones", 2018, 2),
  'jessica-jones-s3': t(38472, "Marvel's Jessica Jones", 2019, 3),
  'luke-cage-s1': t(62126, "Marvel's Luke Cage", 2016, 1),
  'luke-cage-s2': t(62126, "Marvel's Luke Cage", 2018, 2),
  'iron-fist-s1': t(62127, "Marvel's Iron Fist", 2017, 1),
  'iron-fist-s2': t(62127, "Marvel's Iron Fist", 2018, 2),
  'the-defenders-s1': t(62285, "Marvel's The Defenders", 2017, 1),
  'punisher-netflix-s1': t(67178, "Marvel's The Punisher", 2017, 1),
  'punisher-netflix-s2': t(67178, "Marvel's The Punisher", 2019, 2),
  // Remaining legacy films
  'blade-trinity-2004': m(36648, 'Blade: Trinity', 2004),
  'daredevil-2003': m(9480, 'Daredevil', 2003),
  'elektra-2005': m(9947, 'Elektra', 2005),
  'hulk-2003': m(1927, 'Hulk', 2003),
  'the-punisher-2004': m(7220, 'The Punisher', 2004),
  'punisher-war-zone-2008': m(13056, 'Punisher: War Zone', 2008),
  'ghost-rider-2007': m(1250, 'Ghost Rider', 2007),
  'ghost-rider-spirit-of-vengeance-2012': m(71676, 'Ghost Rider: Spirit of Vengeance', 2012),

  // Marvel Studios specials
  'werewolf-by-night-2022': m(894205, 'Werewolf by Night', 2022),
  'guardians-holiday-special-2022': m(774752, 'The Guardians of the Galaxy Holiday Special', 2022),

  // Remaining MCU films
  'spider-man-brand-new-day-2026': m(969681, 'Spider-Man: Brand New Day', 2026),

  // Remaining Disney+ series
  'agatha-all-along-s1': t(138501, 'Agatha All Along', 2024, 1),
  'daredevil-born-again-s1': t(202555, 'Daredevil: Born Again', 2025, 1),
  'daredevil-born-again-s2': t(202555, 'Daredevil: Born Again', 2026, 2),
  'ironheart-s1': t(114471, 'Ironheart', 2025, 1),
  'wonder-man-s1': t(198178, 'Wonder Man', 2026, 1),
  'visionquest-s1': t(213375, 'VisionQuest', 2026, 1),

  // Marvel Animation
  'x-men-97-s1': t(138502, "X-Men '97", 2024, 1),
  'x-men-97-s2': t(138502, "X-Men '97", 2026, 2),
  'friendly-neighborhood-spider-man-s1': t(138503, 'Your Friendly Neighborhood Spider-Man', 2025, 1),
  'eyes-of-wakanda-s1': t(241388, 'Eyes of Wakanda', 2025, 1),
  'marvel-zombies-s1': t(138505, 'Marvel Zombies', 2025, 1),
};

/** Fixed, sorted chunks give every visitor the same cacheable URLs (/api/titles?chunk=N). */
export const CHUNK_SIZE = 12;
export const MAPPED_IDS: string[] = Object.keys(TMDB_REFS).sort();
export const CHUNK_COUNT = Math.ceil(MAPPED_IDS.length / CHUNK_SIZE);

export const chunkIds = (chunk: number): string[] => MAPPED_IDS.slice(chunk * CHUNK_SIZE, (chunk + 1) * CHUNK_SIZE);
export const chunkOf = (contentId: string): number | undefined => {
  const i = MAPPED_IDS.indexOf(contentId);
  return i < 0 ? undefined : Math.floor(i / CHUNK_SIZE);
};

/**
 * Changes automatically whenever the TMDB catalog mapping changes.
 * Used to prevent stale browser and CDN responses after catalog updates.
 */
export const TMDB_CACHE_VERSION = (() => {
  const source = JSON.stringify(
    MAPPED_IDS.map((id) => [id, TMDB_REFS[id]])
  );

  let hash = 2166136261;

  for (let i = 0; i < source.length; i++) {
    hash = Math.imul(
      hash ^ source.charCodeAt(i),
      16777619
    );
  }

  return (hash >>> 0).toString(36);
})();
