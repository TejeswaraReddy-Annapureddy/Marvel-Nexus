/**
 * Editorial relevance scores for the Avengers: Doomsday and Secret Wars roadmaps.
 * These are background-viewing picks grouped by storyline. They are NOT claims that any
 * character, actor or story appears in either film. Scores: 80+ essential, 50-79 recommended, 1-49 optional.
 */
export const STORYLINE_NOTE = {
  infinity: 'Core Avengers and Infinity Saga background.',
  captain: 'Captain America and the newer Avengers line-up.',
  loki: 'Loki, the TVA and multiversal background.',
  multiverse: 'Multiverse background.',
  xmen: 'Original X-Men film universe background.',
  dpw: 'Deadpool and Wolverine background.',
  ff: 'Fantastic Four background.',
  wakanda: 'Wakanda and Talokan background.',
  wanda: 'Scarlet Witch, Vision and Agatha background.',
  spider: 'Spider-Man multiverse background.',
  other: 'Wider MCU background.',
} as const;

export type Storyline = keyof typeof STORYLINE_NOTE;

export const DOOMSDAY_SCORES: Array<[id: string, score: number, tag: Storyline]> = [
  // Infinity Saga
  ['the-avengers-2012', 95, 'infinity'], ['avengers-infinity-war-2018', 95, 'infinity'], ['avengers-endgame-2019', 100, 'infinity'],
  ['iron-man-2008', 70, 'infinity'], ['captain-america-the-first-avenger-2011', 70, 'infinity'], ['thor-2011', 65, 'infinity'],
  ['thor-ragnarok-2017', 70, 'infinity'], ['avengers-age-of-ultron-2015', 70, 'infinity'], ['captain-america-civil-war-2016', 75, 'infinity'],
  ['captain-america-the-winter-soldier-2014', 65, 'captain'], ['iron-man-3-2013', 45, 'infinity'], ['thor-the-dark-world-2013', 40, 'infinity'],
  ['ant-man-2015', 40, 'infinity'], ['ant-man-and-the-wasp-2018', 45, 'infinity'], ['captain-marvel-2019', 35, 'infinity'],
  ['guardians-of-the-galaxy-2014', 35, 'infinity'], ['guardians-of-the-galaxy-vol-2-2017', 25, 'infinity'], ['iron-man-2-2010', 35, 'infinity'],
  ['the-incredible-hulk-2008', 30, 'infinity'],
  // Captain America and the newer Avengers
  ['falcon-winter-soldier-s1', 80, 'captain'], ['captain-america-brave-new-world-2025', 75, 'captain'], ['thunderbolts-2025', 80, 'captain'],
  ['black-widow-2021', 50, 'captain'], ['hawkeye-s1', 30, 'other'],
  // Loki and the TVA, multiverse
  ['loki-s1', 80, 'loki'], ['loki-s2', 70, 'loki'], ['what-if-s1', 45, 'multiverse'], ['what-if-s2', 30, 'multiverse'], ['what-if-s3', 25, 'multiverse'],
  ['doctor-strange-2016', 60, 'multiverse'], ['doctor-strange-multiverse-of-madness-2022', 75, 'multiverse'],
  ['ant-man-and-the-wasp-quantumania-2023', 60, 'multiverse'], ['the-marvels-2023', 45, 'multiverse'],
  // Original X-Men universe, Deadpool and Wolverine
  ['x-men-2000', 70, 'xmen'], ['x2-2003', 75, 'xmen'], ['x-men-first-class-2011', 65, 'xmen'], ['x-men-days-of-future-past-2014', 75, 'xmen'],
  ['logan-2017', 70, 'xmen'], ['x-men-the-last-stand-2006', 50, 'xmen'], ['the-wolverine-2013', 45, 'xmen'], ['x-men-apocalypse-2016', 40, 'xmen'],
  ['x-men-origins-wolverine-2009', 35, 'xmen'], ['dark-phoenix-2019', 25, 'xmen'], ['the-new-mutants-2020', 15, 'xmen'], ['x-men-97-s1', 55, 'xmen'],
  ['deadpool-and-wolverine-2024', 85, 'dpw'], ['deadpool-2016', 55, 'dpw'], ['deadpool-2-2018', 50, 'dpw'],
  // Fantastic Four
  ['fantastic-four-first-steps-2025', 80, 'ff'], ['fantastic-four-2005', 20, 'ff'], ['fantastic-four-rise-of-the-silver-surfer-2007', 15, 'ff'], ['fantastic-four-2015', 10, 'ff'],
  // Wakanda and Talokan
  ['black-panther-2018', 75, 'wakanda'], ['black-panther-wakanda-forever-2022', 80, 'wakanda'], ['eyes-of-wakanda-s1', 30, 'wakanda'],
  // Scarlet Witch, Vision, Agatha
  ['wandavision-s1', 75, 'wanda'], ['agatha-all-along-s1', 55, 'wanda'], ['visionquest-s1', 60, 'wanda'],
  // Spider-Man multiverse
  ['spider-man-no-way-home-2021', 85, 'spider'], ['spider-man-far-from-home-2019', 50, 'spider'], ['spider-man-homecoming-2017', 40, 'spider'],
  ['spider-man-brand-new-day-2026', 70, 'spider'], ['spider-man-2002', 25, 'spider'], ['spider-man-2-2004', 35, 'spider'], ['spider-man-3-2007', 25, 'spider'],
  ['the-amazing-spider-man-2012', 30, 'spider'], ['the-amazing-spider-man-2-2014', 25, 'spider'],
  ['spider-man-into-the-spider-verse-2018', 25, 'spider'], ['spider-man-across-the-spider-verse-2023', 35, 'spider'],
  // Wider MCU
  ['shang-chi-2021', 50, 'other'], ['eternals-2021', 25, 'other'], ['guardians-of-the-galaxy-vol-3-2023', 35, 'other'], ['ms-marvel-s1', 30, 'other'],
  ['she-hulk-s1', 25, 'other'], ['secret-invasion-s1', 30, 'other'], ['echo-s1', 20, 'other'], ['moon-knight-s1', 20, 'other'],
  ['daredevil-born-again-s1', 35, 'other'], ['ironheart-s1', 35, 'other'], ['wonder-man-s1', 40, 'other'], ['thor-love-and-thunder-2022', 40, 'other'],
];
