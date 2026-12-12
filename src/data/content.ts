import type { ContentItem, RelevanceScore } from '../types/content';

/** Roadmap/target id used by the Infinity Saga seed scores below. */
export const INFINITY_MARATHON = 'infinity-saga-marathon';

const SEED_SOURCE = {
  label:
    'Release date and runtime from widely published listings (training knowledge). Not yet checked against an official source.',
  url: null,
};

interface FilmArgs {
  id: string;
  title: string;
  date: string;
  minutes: number;
  phase: 'phase-1' | 'phase-2' | 'phase-3';
  chrono: number;
  synopsis: string;
  characters: string[];
  prereqs?: string[];
  score: number;
  note: string;
}

/** Infinity Saga films. Prerequisites and scores are editorial judgments, not canon facts. */
function film(a: FilmArgs): ContentItem {
  const rel: RelevanceScore = { score: a.score, note: a.note };
  return {
    id: a.id,
    title: a.title,
    releaseDate: a.date,
    releaseDatePrecision: 'day',
    releaseYear: Number(a.date.slice(0, 4)),
    releaseStatus: 'released',
    contentType: 'movie',
    runtimeMinutes: a.minutes,
    runtimeConfidence: 'reported',
    universeId: 'mcu',
    sagaId: 'infinity-saga',
    phaseId: a.phase,
    canon: 'mcu-canon',
    animated: false,
    posterRef: null,
    backdropRef: null,
    synopsis: a.synopsis,
    characters: a.characters,
    prerequisiteIds: a.prereqs ?? [],
    relevance: { [INFINITY_MARATHON]: rel },
    chronoIndex: a.chrono,
    sources: [SEED_SOURCE],
    lastVerified: null,
  };
}

export const CONTENT: ContentItem[] = [
  film({ id: 'iron-man-2008', title: 'Iron Man', date: '2008-05-02', minutes: 126, phase: 'phase-1', chrono: 3,
    synopsis: 'A weapons manufacturer builds a powered suit and changes course.', characters: ['Iron Man'],
    score: 100, note: 'Where the shared universe begins.' }),
  film({ id: 'the-incredible-hulk-2008', title: 'The Incredible Hulk', date: '2008-06-13', minutes: 112, phase: 'phase-1', chrono: 5,
    synopsis: 'A scientist on the run tries to control a dangerous condition.', characters: ['Hulk'],
    score: 55, note: 'Standalone; light ties to the wider universe.' }),
  film({ id: 'iron-man-2-2010', title: 'Iron Man 2', date: '2010-05-07', minutes: 124, phase: 'phase-1', chrono: 4,
    synopsis: 'Tony Stark faces public pressure and new rivals.', characters: ['Iron Man'], prereqs: ['iron-man-2008'],
    score: 60, note: 'Expands the wider organisation behind the heroes.' }),
  film({ id: 'thor-2011', title: 'Thor', date: '2011-05-06', minutes: 115, phase: 'phase-1', chrono: 6,
    synopsis: 'A proud prince is sent to Earth to learn humility.', characters: ['Thor'],
    score: 80, note: 'Introduces the cosmic side of the universe.' }),
  film({ id: 'captain-america-the-first-avenger-2011', title: 'Captain America: The First Avenger', date: '2011-07-22', minutes: 124, phase: 'phase-1', chrono: 1,
    synopsis: 'A determined volunteer becomes a wartime super-soldier.', characters: ['Captain America'],
    score: 90, note: 'Sets up a central hero and a key artifact.' }),
  film({ id: 'the-avengers-2012', title: 'The Avengers', date: '2012-05-04', minutes: 143, phase: 'phase-1', chrono: 7,
    synopsis: 'Earth\'s heroes are forced to work together.', characters: ['Iron Man', 'Captain America', 'Thor', 'Hulk'],
    prereqs: ['iron-man-2008', 'thor-2011', 'captain-america-the-first-avenger-2011'],
    score: 100, note: 'The first team-up; everything after builds on it.' }),
  film({ id: 'iron-man-3-2013', title: 'Iron Man 3', date: '2013-05-03', minutes: 130, phase: 'phase-2', chrono: 9,
    synopsis: 'Tony Stark faces a new threat on his own.', characters: ['Iron Man'], prereqs: ['the-avengers-2012'],
    score: 60, note: 'Character-focused follow-up to The Avengers.' }),
  film({ id: 'thor-the-dark-world-2013', title: 'Thor: The Dark World', date: '2013-11-08', minutes: 112, phase: 'phase-2', chrono: 8,
    synopsis: 'Thor confronts an ancient enemy.', characters: ['Thor'], prereqs: ['thor-2011', 'the-avengers-2012'],
    score: 55, note: 'Adds background on a key artifact.' }),
  film({ id: 'captain-america-the-winter-soldier-2014', title: 'Captain America: The Winter Soldier', date: '2014-04-04', minutes: 136, phase: 'phase-2', chrono: 10,
    synopsis: 'Steve Rogers adjusts to the modern world as trust begins to fray.', characters: ['Captain America', 'Black Widow'],
    prereqs: ['captain-america-the-first-avenger-2011', 'the-avengers-2012'],
    score: 90, note: 'Reshapes the world the later films play in.' }),
  film({ id: 'guardians-of-the-galaxy-2014', title: 'Guardians of the Galaxy', date: '2014-08-01', minutes: 121, phase: 'phase-2', chrono: 11,
    synopsis: 'A group of outlaws unites in deep space.', characters: ['Star-Lord', 'Gamora', 'Drax', 'Rocket', 'Groot'],
    score: 85, note: 'Introduces the cosmic cast and the wider stakes.' }),
  film({ id: 'avengers-age-of-ultron-2015', title: 'Avengers: Age of Ultron', date: '2015-05-01', minutes: 141, phase: 'phase-2', chrono: 13,
    synopsis: 'The team faces a threat of its own making.', characters: ['Avengers'], prereqs: ['the-avengers-2012'],
    score: 85, note: 'Sets several later storylines in motion.' }),
  film({ id: 'ant-man-2015', title: 'Ant-Man', date: '2015-07-17', minutes: 117, phase: 'phase-2', chrono: 14,
    synopsis: 'A thief is recruited to protect a powerful technology.', characters: ['Ant-Man'],
    score: 55, note: 'Introduces the quantum thread used later.' }),
  film({ id: 'captain-america-civil-war-2016', title: 'Captain America: Civil War', date: '2016-05-06', minutes: 147, phase: 'phase-3', chrono: 15,
    synopsis: 'The team divides over oversight.', characters: ['Captain America', 'Iron Man', 'Black Panther', 'Spider-Man'],
    prereqs: ['avengers-age-of-ultron-2015', 'captain-america-the-winter-soldier-2014'],
    score: 90, note: 'Reshapes the team and introduces new heroes.' }),
  film({ id: 'doctor-strange-2016', title: 'Doctor Strange', date: '2016-11-04', minutes: 115, phase: 'phase-3', chrono: 18,
    synopsis: 'A surgeon discovers a hidden world of magic.', characters: ['Doctor Strange'],
    score: 70, note: 'Introduces the mystic side of the universe.' }),
  film({ id: 'guardians-of-the-galaxy-vol-2-2017', title: 'Guardians of the Galaxy Vol. 2', date: '2017-05-05', minutes: 136, phase: 'phase-3', chrono: 12,
    synopsis: 'The Guardians face their past and each other.', characters: ['Guardians of the Galaxy'],
    prereqs: ['guardians-of-the-galaxy-2014'], score: 60, note: 'Deepens the cosmic cast.' }),
  film({ id: 'spider-man-homecoming-2017', title: 'Spider-Man: Homecoming', date: '2017-07-07', minutes: 133, phase: 'phase-3', chrono: 17,
    synopsis: 'A teenager balances school and heroics.', characters: ['Spider-Man', 'Iron Man'],
    prereqs: ['captain-america-civil-war-2016'], score: 65, note: 'Brings Spider-Man into the shared universe.' }),
  film({ id: 'thor-ragnarok-2017', title: 'Thor: Ragnarok', date: '2017-11-03', minutes: 130, phase: 'phase-3', chrono: 19,
    synopsis: 'Thor races to save his home.', characters: ['Thor', 'Hulk'], prereqs: ['thor-2011'],
    score: 80, note: 'Resets Thor\'s story and leads straight into Infinity War.' }),
  film({ id: 'black-panther-2018', title: 'Black Panther', date: '2018-02-16', minutes: 134, phase: 'phase-3', chrono: 16,
    synopsis: 'A new king takes the throne of a hidden nation.', characters: ['Black Panther'],
    prereqs: ['captain-america-civil-war-2016'], score: 80, note: 'Introduces Wakanda, central to later events.' }),
  film({ id: 'avengers-infinity-war-2018', title: 'Avengers: Infinity War', date: '2018-04-27', minutes: 149, phase: 'phase-3', chrono: 20,
    synopsis: 'The heroes face their biggest threat yet.', characters: ['Avengers', 'Guardians of the Galaxy'],
    prereqs: ['avengers-age-of-ultron-2015', 'captain-america-civil-war-2016', 'thor-ragnarok-2017', 'black-panther-2018', 'doctor-strange-2016', 'guardians-of-the-galaxy-2014'],
    score: 100, note: 'Brings nearly every storyline together.' }),
  film({ id: 'ant-man-and-the-wasp-2018', title: 'Ant-Man and the Wasp', date: '2018-07-06', minutes: 118, phase: 'phase-3', chrono: 21,
    synopsis: 'Scott Lang juggles family and a new mission.', characters: ['Ant-Man', 'Wasp'], prereqs: ['ant-man-2015', 'captain-america-civil-war-2016'],
    score: 50, note: 'Develops the quantum thread.' }),
  film({ id: 'captain-marvel-2019', title: 'Captain Marvel', date: '2019-03-08', minutes: 123, phase: 'phase-3', chrono: 2,
    synopsis: 'A pilot uncovers her past in a galactic conflict.', characters: ['Captain Marvel'],
    score: 70, note: 'Introduces a hero who matters in the finale.' }),
  film({ id: 'avengers-endgame-2019', title: 'Avengers: Endgame', date: '2019-04-26', minutes: 181, phase: 'phase-3', chrono: 22,
    synopsis: 'The surviving heroes attempt a final push.', characters: ['Avengers'],
    prereqs: ['avengers-infinity-war-2018', 'captain-marvel-2019', 'ant-man-2015'],
    score: 100, note: 'Concludes the Infinity Saga.' }),
  film({ id: 'spider-man-far-from-home-2019', title: 'Spider-Man: Far From Home', date: '2019-07-02', minutes: 129, phase: 'phase-3', chrono: 23,
    synopsis: 'Peter Parker takes a school trip abroad.', characters: ['Spider-Man'],
    prereqs: ['avengers-endgame-2019', 'spider-man-homecoming-2017'], score: 60, note: 'Epilogue to the Infinity Saga.' }),

  // Upcoming. Scores and prerequisites are intentionally empty until curated.
  {
    id: 'avengers-doomsday-2026', title: 'Avengers: Doomsday',
    releaseDate: '2026-12-18', releaseDatePrecision: 'day', releaseYear: 2026, releaseStatus: 'confirmed',
    regionalReleases: [{ region: 'GB', date: '2026-12-16' }],
    contentType: 'movie', runtimeMinutes: 165, runtimeConfidence: 'estimated',
    universeId: 'mcu', sagaId: 'multiverse-saga', phaseId: 'phase-6', canon: 'mcu-canon', animated: false,
    posterRef: null, backdropRef: null,
    synopsis: 'Upcoming Marvel Studios film directed by Anthony and Joe Russo.',
    characters: [], prerequisiteIds: [], relevance: {},
    sources: [
      { label: 'Disney official page (US date, directors)', url: 'https://movies.disney.com/avengers-doomsday' },
      { label: 'Empire / Digital Spy (UK date moved to 16 Dec)', url: 'https://www.empireonline.com/movies/news/avengers-doomsday-officially-sets-earlier-uk-cinema-release/' },
      { label: 'Runtime of about 165 min is a press report, not a final cut', url: 'https://www.slashfilm.com/2214774/avengers-doomsday-runtime-marvel/' },
    ],
    lastVerified: '2026-12-12',
  },
  {
    id: 'avengers-secret-wars-2027', title: 'Avengers: Secret Wars',
    releaseDate: '2027-12-17', releaseDatePrecision: 'day', releaseYear: 2027, releaseStatus: 'confirmed',
    contentType: 'movie', runtimeMinutes: null, runtimeConfidence: 'unverified',
    universeId: 'mcu', sagaId: 'multiverse-saga', phaseId: 'phase-6', canon: 'mcu-canon', animated: false,
    posterRef: null, backdropRef: null,
    synopsis: 'Upcoming Marvel Studios film. No further details confirmed here.',
    characters: [], prerequisiteIds: [], relevance: {},
    sources: [{ label: 'ComicBookMovie (date)', url: 'https://comicbookmovie.com/avengers/avengers-doomsday/avengers-doomsday-trailer-release-date-confirmed-runtime-officially-revealed-a228787' }],
    lastVerified: '2026-12-12',
  },
];
