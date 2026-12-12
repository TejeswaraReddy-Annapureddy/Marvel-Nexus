import type { SourceRef } from '../types/content';
import { movie, season } from './factory';

const BND_SRC: SourceRef[] = [
  { label: 'Release date: Box Office Mojo', url: 'https://www.boxofficemojo.com/title/tt22084616/credits' },
  { label: 'Runtime of about 150 min is from theatre listings and press reports', url: 'https://www.superherohype.com/movies/670708-spider-man-brand-new-day-runtime-confirmed-for-tom-holland-mcu-movie' },
];
const slate = (label: string, url: string): SourceRef[] => [{ label, url }];
const WM_SRC = slate('Release date: ABC News / Good Morning America (8 episodes, 27 Jan 2026)', 'https://www.goodmorningamerica.com/culture/story/marvels-tv-universe-expanding-man-daredevil-men-2026-126599350');
const DD2_SRC = slate('Release date 4 Mar 2026: ABC News / Good Morning America', 'https://www.goodmorningamerica.com/culture/story/marvels-tv-universe-expanding-man-daredevil-men-2026-126599350');

/** MCU Phase 4-6 films and specials. Hard prerequisites are kept minimal on purpose. */
export const MCU_FILMS_MORE = [
  movie({ id: 'black-widow-2021', title: 'Black Widow', date: '2021-07-09', min: 134, u: 'mcu', mcu: true, chars: 'Black Widow|Yelena Belova', soft: ['captain-america-civil-war-2016'] }),
  movie({ id: 'shang-chi-2021', title: 'Shang-Chi and the Legend of the Ten Rings', date: '2021-09-03', min: 132, u: 'mcu', mcu: true, chars: 'Shang-Chi' }),
  movie({ id: 'eternals-2021', title: 'Eternals', date: '2021-11-05', min: 156, u: 'mcu', mcu: true, chars: 'Eternals' }),
  movie({ id: 'spider-man-no-way-home-2021', title: 'Spider-Man: No Way Home', date: '2021-12-17', min: 148, u: 'mcu', mcu: true, chars: 'Spider-Man|Doctor Strange', soft: ['spider-man-far-from-home-2019', 'spider-man-homecoming-2017'] }),
  movie({ id: 'doctor-strange-multiverse-of-madness-2022', title: 'Doctor Strange in the Multiverse of Madness', date: '2022-05-06', min: 126, u: 'mcu', mcu: true, chars: 'Doctor Strange|Scarlet Witch', soft: ['wandavision-s1', 'spider-man-no-way-home-2021', 'doctor-strange-2016'] }),
  movie({ id: 'thor-love-and-thunder-2022', title: 'Thor: Love and Thunder', date: '2022-07-08', min: 119, u: 'mcu', mcu: true, chars: 'Thor', soft: ['thor-ragnarok-2017'] }),
  movie({ id: 'werewolf-by-night-2022', title: 'Werewolf by Night', date: '2022-10-07', min: 53, u: 'mcu', mcu: true, type: 'special', conf: 'reported' }),
  movie({ id: 'black-panther-wakanda-forever-2022', title: 'Black Panther: Wakanda Forever', date: '2022-11-11', min: 161, u: 'mcu', mcu: true, chars: 'Black Panther', soft: ['black-panther-2018'] }),
  movie({ id: 'guardians-holiday-special-2022', title: 'The Guardians of the Galaxy Holiday Special', date: '2022-11-25', min: 44, u: 'mcu', mcu: true, type: 'special', chars: 'Guardians of the Galaxy', soft: ['guardians-of-the-galaxy-vol-2-2017'] }),
  movie({ id: 'ant-man-and-the-wasp-quantumania-2023', title: 'Ant-Man and the Wasp: Quantumania', date: '2023-02-17', min: 125, u: 'mcu', mcu: true, chars: 'Ant-Man', soft: ['ant-man-and-the-wasp-2018'] }),
  movie({ id: 'guardians-of-the-galaxy-vol-3-2023', title: 'Guardians of the Galaxy Vol. 3', date: '2023-05-05', min: 150, u: 'mcu', mcu: true, chars: 'Guardians of the Galaxy', soft: ['guardians-of-the-galaxy-vol-2-2017', 'guardians-holiday-special-2022'] }),
  movie({ id: 'the-marvels-2023', title: 'The Marvels', date: '2023-11-10', min: 105, u: 'mcu', mcu: true, chars: 'Captain Marvel', soft: ['captain-marvel-2019', 'wandavision-s1', 'ms-marvel-s1'] }),
  movie({ id: 'deadpool-and-wolverine-2024', title: 'Deadpool & Wolverine', date: '2024-07-26', min: 128, u: 'wolverine-deadpool', mcu: true, chars: 'Deadpool|Wolverine', soft: ['deadpool-2016', 'deadpool-2-2018', 'logan-2017', 'loki-s1'] }),
  movie({ id: 'captain-america-brave-new-world-2025', title: 'Captain America: Brave New World', date: '2025-02-14', min: 118, u: 'mcu', mcu: true, chars: 'Captain America', soft: ['falcon-winter-soldier-s1'] }),
  movie({ id: 'thunderbolts-2025', title: 'Thunderbolts*', date: '2025-05-02', min: 127, u: 'mcu', mcu: true, chars: 'Yelena Belova|Bucky Barnes', soft: ['black-widow-2021', 'falcon-winter-soldier-s1'] }),
  movie({ id: 'fantastic-four-first-steps-2025', title: 'The Fantastic Four: First Steps', date: '2025-07-25', min: 115, u: 'fantastic-four-first-steps', mcu: true, chars: 'Fantastic Four' }),
  movie({ id: 'spider-man-brand-new-day-2026', title: 'Spider-Man: Brand New Day', date: '2026-07-31', min: 150, u: 'mcu', mcu: true, chars: 'Spider-Man', soft: ['spider-man-no-way-home-2021'], src: BND_SRC, verified: '2026-12-12' }),
];

const D = { u: 'mcu', mcu: true } as const;
/** Disney+ series. Episode counts and average lengths are estimates unless a source is listed. */
export const MCU_TV = [
  season({ ...D, series: 'wandavision', st: 'WandaVision', n: 1, one: true, date: '2021-01-15', eps: 9, avg: 38, chars: 'Scarlet Witch|Vision', soft: ['avengers-endgame-2019'] }),
  season({ ...D, series: 'falcon-winter-soldier', st: 'The Falcon and the Winter Soldier', n: 1, one: true, date: '2021-03-19', eps: 6, avg: 49, chars: 'Captain America|Bucky Barnes', soft: ['avengers-endgame-2019', 'captain-america-civil-war-2016'] }),
  season({ ...D, series: 'loki', st: 'Loki', n: 1, date: '2021-06-09', eps: 6, avg: 47, chars: 'Loki', soft: ['the-avengers-2012', 'avengers-endgame-2019'] }),
  season({ ...D, series: 'loki', st: 'Loki', n: 2, date: '2023-10-05', eps: 6, avg: 48, chars: 'Loki' }),
  season({ ...D, series: 'what-if', st: 'What If...?', n: 1, date: '2021-08-11', eps: 9, avg: 33, animated: true }),
  season({ ...D, series: 'what-if', st: 'What If...?', n: 2, date: '2023-12-22', eps: 9, avg: 30, animated: true }),
  season({ ...D, series: 'what-if', st: 'What If...?', n: 3, date: '2024-12-22', eps: 9, avg: 30, animated: true }),
  season({ ...D, series: 'hawkeye', st: 'Hawkeye', n: 1, one: true, date: '2021-11-24', eps: 6, avg: 45, chars: 'Hawkeye', soft: ['avengers-endgame-2019'] }),
  season({ ...D, series: 'moon-knight', st: 'Moon Knight', n: 1, one: true, date: '2022-03-30', eps: 6, avg: 46, chars: 'Moon Knight' }),
  season({ ...D, series: 'ms-marvel', st: 'Ms. Marvel', n: 1, one: true, date: '2022-06-08', eps: 6, avg: 44, chars: 'Ms. Marvel' }),
  season({ ...D, series: 'she-hulk', st: 'She-Hulk: Attorney at Law', n: 1, one: true, date: '2022-08-18', eps: 9, avg: 34, chars: 'She-Hulk|Hulk' }),
  season({ ...D, series: 'secret-invasion', st: 'Secret Invasion', n: 1, one: true, date: '2023-06-21', eps: 6, avg: 45 }),
  season({ ...D, series: 'echo', st: 'Echo', n: 1, one: true, date: '2024-01-09', eps: 5, avg: 45, chars: 'Echo' }),
  season({ ...D, series: 'agatha-all-along', st: 'Agatha All Along', n: 1, one: true, date: '2024-09-18', eps: 9, avg: 43, chars: 'Agatha Harkness', soft: ['wandavision-s1'] }),
  season({ ...D, series: 'daredevil-born-again', st: 'Daredevil: Born Again', n: 1, date: '2025-03-04', eps: 9, avg: 52, chars: 'Daredevil|Punisher' }),
  season({ ...D, series: 'daredevil-born-again', st: 'Daredevil: Born Again', n: 2, date: '2026-03-04', eps: null, avg: 0, chars: 'Daredevil|Punisher', src: DD2_SRC, verified: '2026-12-12' }),
  season({ ...D, series: 'ironheart', st: 'Ironheart', n: 1, one: true, date: '2025-06-24', eps: 6, avg: 46, chars: 'Ironheart', soft: ['black-panther-wakanda-forever-2022'] }),
  season({ ...D, series: 'wonder-man', st: 'Wonder Man', n: 1, one: true, date: '2026-01-27', eps: 8, avg: 40, src: WM_SRC, verified: '2026-12-12' }),
  season({ ...D, series: 'visionquest', st: 'VisionQuest', n: 1, one: true, date: '2026-10-14', eps: null, avg: 0, status: 'unknown', chars: 'Vision', soft: ['wandavision-s1'],
    src: slate('Date reported by CinemaBlend; not confirmed here. Episode count and runtime not on record.', 'https://www.cinemablend.com/television/2488233/upcoming-marvel-tv-shows-coming-to-disney-plus?pv=search') }),
  // Marvel Animation, outside the numbered phases.
  season({ series: 'x-men-97', st: "X-Men '97", n: 1, one: false, date: '2024-03-20', eps: 10, avg: 33, u: 'animated', animated: true, canon: 'alternate-universe', chars: 'X-Men' }),
  season({ series: 'x-men-97', st: "X-Men '97", n: 2, one: false, date: null, eps: null, avg: 0, u: 'animated', animated: true, canon: 'alternate-universe', chars: 'X-Men', status: 'unknown',
    src: slate('Announced for summer 2026; release not confirmed here.', 'https://www.thewrap.com/creative-content/what-to-watch/2026-marvel-movies-tv-shows/') }),
  season({ series: 'friendly-neighborhood-spider-man', st: 'Your Friendly Neighborhood Spider-Man', n: 1, one: false, date: '2025-01-29', eps: 10, avg: 25, u: 'animated', animated: true, canon: 'alternate-universe', chars: 'Spider-Man' }),
  season({ series: 'eyes-of-wakanda', st: 'Eyes of Wakanda', n: 1, one: true, date: '2025-08-01', eps: 4, avg: 25, u: 'animated', animated: true, canon: 'mcu-canon', mcu: true, chars: 'Black Panther' }),
  season({ series: 'marvel-zombies', st: 'Marvel Zombies', n: 1, one: true, date: '2025-09-24', eps: 4, avg: 30, u: 'animated', animated: true, canon: 'alternate-universe' }),
];
