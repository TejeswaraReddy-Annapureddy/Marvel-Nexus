import { movie, season } from './factory';

const fox = (id: string, title: string, date: string, min: number, chars = 'X-Men', soft?: string[]) =>
  movie({ id, title, date, min, u: 'fox-xmen', chars, ...(soft ? { soft } : {}) });
const sp = (u: string, id: string, title: string, date: string, min: number, extra: { canon?: 'alternate-universe' | 'disputed'; animated?: boolean; soft?: string[]; hard?: string[] } = {}) =>
  movie({ id, title, date, min, u, chars: 'Spider-Man', ...extra });

/** Fox X-Men franchise: 13 films. Deadpool & Wolverine lives in mcu-more.ts. */
export const FOX_XMEN = [
  fox('x-men-2000', 'X-Men', '2000-07-14', 104),
  movie({ id: 'x2-2003', title: 'X2: X-Men United', date: '2003-05-02', min: 134, u: 'fox-xmen', chars: 'X-Men', hard: ['x-men-2000'] }),
  fox('x-men-the-last-stand-2006', 'X-Men: The Last Stand', '2006-05-26', 104, 'X-Men', ['x2-2003']),
  fox('x-men-origins-wolverine-2009', 'X-Men Origins: Wolverine', '2009-05-01', 107, 'Wolverine'),
  fox('x-men-first-class-2011', 'X-Men: First Class', '2011-06-03', 132),
  fox('the-wolverine-2013', 'The Wolverine', '2013-07-26', 126, 'Wolverine'),
  fox('x-men-days-of-future-past-2014', 'X-Men: Days of Future Past', '2014-05-23', 132, 'X-Men|Wolverine', ['x-men-first-class-2011', 'x2-2003']),
  fox('deadpool-2016', 'Deadpool', '2016-02-12', 108, 'Deadpool'),
  fox('x-men-apocalypse-2016', 'X-Men: Apocalypse', '2016-05-27', 144, 'X-Men', ['x-men-days-of-future-past-2014']),
  fox('logan-2017', 'Logan', '2017-03-03', 137, 'Wolverine'),
  movie({ id: 'deadpool-2-2018', title: 'Deadpool 2', date: '2018-05-18', min: 119, u: 'fox-xmen', chars: 'Deadpool', hard: ['deadpool-2016'] }),
  fox('dark-phoenix-2019', 'Dark Phoenix', '2019-06-07', 114, 'X-Men', ['x-men-apocalypse-2016']),
  fox('the-new-mutants-2020', 'The New Mutants', '2020-08-28', 94, 'New Mutants'),
];

export const SPIDER_MAN = [
  sp('raimi-spider-man', 'spider-man-2002', 'Spider-Man', '2002-05-03', 121),
  sp('raimi-spider-man', 'spider-man-2-2004', 'Spider-Man 2', '2004-06-30', 127, { soft: ['spider-man-2002'] }),
  sp('raimi-spider-man', 'spider-man-3-2007', 'Spider-Man 3', '2007-05-04', 139, { soft: ['spider-man-2-2004'] }),
  sp('amazing-spider-man', 'the-amazing-spider-man-2012', 'The Amazing Spider-Man', '2012-07-03', 136),
  sp('amazing-spider-man', 'the-amazing-spider-man-2-2014', 'The Amazing Spider-Man 2', '2014-05-02', 142, { soft: ['the-amazing-spider-man-2012'] }),
  movie({ id: 'venom-2018', title: 'Venom', date: '2018-10-05', min: 112, u: 'sony-spider-man', canon: 'disputed', chars: 'Venom' }),
  movie({ id: 'venom-let-there-be-carnage-2021', title: 'Venom: Let There Be Carnage', date: '2021-10-01', min: 97, u: 'sony-spider-man', canon: 'disputed', chars: 'Venom', soft: ['venom-2018'] }),
  movie({ id: 'morbius-2022', title: 'Morbius', date: '2022-04-01', min: 104, u: 'sony-spider-man', canon: 'disputed', chars: 'Morbius' }),
  movie({ id: 'madame-web-2024', title: 'Madame Web', date: '2024-02-14', min: 116, u: 'sony-spider-man', canon: 'disputed', chars: 'Madame Web' }),
  movie({ id: 'venom-the-last-dance-2024', title: 'Venom: The Last Dance', date: '2024-10-25', min: 109, u: 'sony-spider-man', canon: 'disputed', chars: 'Venom', soft: ['venom-let-there-be-carnage-2021'] }),
  movie({ id: 'kraven-the-hunter-2024', title: 'Kraven the Hunter', date: '2024-12-13', min: 127, u: 'sony-spider-man', canon: 'disputed', chars: 'Kraven' }),
  sp('spider-verse', 'spider-man-into-the-spider-verse-2018', 'Spider-Man: Into the Spider-Verse', '2018-12-14', 117, { canon: 'alternate-universe', animated: true }),
  sp('spider-verse', 'spider-man-across-the-spider-verse-2023', 'Spider-Man: Across the Spider-Verse', '2023-06-02', 140, { canon: 'alternate-universe', animated: true, soft: ['spider-man-into-the-spider-verse-2018'] }),
];

const o = (u: string, id: string, title: string, date: string, min: number, chars: string, soft?: string[]) =>
  movie({ id, title, date, min, u, chars, ...(soft ? { soft } : {}) });

export const OTHER_FILMS = [
  o('fantastic-four-legacy', 'fantastic-four-2005', 'Fantastic Four', '2005-07-08', 106, 'Fantastic Four'),
  o('fantastic-four-legacy', 'fantastic-four-rise-of-the-silver-surfer-2007', 'Fantastic Four: Rise of the Silver Surfer', '2007-06-15', 92, 'Fantastic Four', ['fantastic-four-2005']),
  o('fantastic-four-legacy', 'fantastic-four-2015', 'Fantastic Four', '2015-08-07', 100, 'Fantastic Four'),
  o('blade', 'blade-1998', 'Blade', '1998-08-21', 120, 'Blade'),
  o('blade', 'blade-ii-2002', 'Blade II', '2002-03-22', 117, 'Blade', ['blade-1998']),
  o('blade', 'blade-trinity-2004', 'Blade: Trinity', '2004-12-08', 113, 'Blade', ['blade-ii-2002']),
  o('other-legacy', 'daredevil-2003', 'Daredevil', '2003-02-14', 103, 'Daredevil'),
  o('other-legacy', 'elektra-2005', 'Elektra', '2005-01-14', 97, 'Elektra', ['daredevil-2003']),
  o('other-legacy', 'hulk-2003', 'Hulk', '2003-06-20', 138, 'Hulk'),
  o('other-legacy', 'the-punisher-2004', 'The Punisher', '2004-04-16', 124, 'Punisher'),
  o('other-legacy', 'punisher-war-zone-2008', 'Punisher: War Zone', '2008-12-05', 103, 'Punisher'),
  o('ghost-rider', 'ghost-rider-2007', 'Ghost Rider', '2007-02-16', 110, 'Ghost Rider'),
  o('ghost-rider', 'ghost-rider-spirit-of-vengeance-2012', 'Ghost Rider: Spirit of Vengeance', '2012-02-17', 96, 'Ghost Rider', ['ghost-rider-2007']),
];

const N = { canon: 'disputed', u: 'defenders' } as const;
/** Marvel Television. Canon status relative to the main MCU is disputed. */
export const TELEVISION = [
  ...[['1', '2013-09-24', 22], ['2', '2014-09-23', 22], ['3', '2015-09-29', 22], ['4', '2016-09-20', 22], ['5', '2017-12-01', 22], ['6', '2019-05-10', 13], ['7', '2020-06-27', 13]]
    .map(([n, d, e]) => season({ series: 'agents-of-shield', st: 'Agents of S.H.I.E.L.D.', n: Number(n), date: String(d), eps: Number(e), avg: 43, u: 'agents-of-shield', canon: 'disputed', chars: 'Agent Coulson' })),
  season({ series: 'agent-carter', st: 'Agent Carter', n: 1, date: '2015-01-06', eps: 8, avg: 43, u: 'other-tv', canon: 'disputed', chars: 'Peggy Carter' }),
  season({ series: 'agent-carter', st: 'Agent Carter', n: 2, date: '2016-01-19', eps: 10, avg: 43, u: 'other-tv', canon: 'disputed', chars: 'Peggy Carter' }),
  season({ ...N, series: 'daredevil-netflix', st: 'Daredevil', n: 1, date: '2015-04-10', eps: 13, avg: 53, chars: 'Daredevil' }),
  season({ ...N, series: 'daredevil-netflix', st: 'Daredevil', n: 2, date: '2016-03-18', eps: 13, avg: 53, chars: 'Daredevil|Punisher' }),
  season({ ...N, series: 'daredevil-netflix', st: 'Daredevil', n: 3, date: '2018-10-19', eps: 13, avg: 53, chars: 'Daredevil' }),
  season({ ...N, series: 'jessica-jones', st: 'Jessica Jones', n: 1, date: '2015-11-20', eps: 13, avg: 50, chars: 'Jessica Jones' }),
  season({ ...N, series: 'jessica-jones', st: 'Jessica Jones', n: 2, date: '2018-03-08', eps: 13, avg: 50, chars: 'Jessica Jones' }),
  season({ ...N, series: 'jessica-jones', st: 'Jessica Jones', n: 3, date: '2019-06-14', eps: 13, avg: 50, chars: 'Jessica Jones' }),
  season({ ...N, series: 'luke-cage', st: 'Luke Cage', n: 1, date: '2016-09-30', eps: 13, avg: 55, chars: 'Luke Cage' }),
  season({ ...N, series: 'luke-cage', st: 'Luke Cage', n: 2, date: '2018-06-22', eps: 13, avg: 55, chars: 'Luke Cage' }),
  season({ ...N, series: 'iron-fist', st: 'Iron Fist', n: 1, date: '2017-03-17', eps: 13, avg: 52, chars: 'Iron Fist' }),
  season({ ...N, series: 'iron-fist', st: 'Iron Fist', n: 2, date: '2018-09-07', eps: 10, avg: 50, chars: 'Iron Fist' }),
  season({ ...N, series: 'the-defenders', st: 'The Defenders', n: 1, one: true, date: '2017-08-18', eps: 8, avg: 50, chars: 'Daredevil|Jessica Jones|Luke Cage|Iron Fist',
    soft: ['daredevil-netflix-s1', 'jessica-jones-s1', 'luke-cage-s1', 'iron-fist-s1'] }),
  season({ ...N, series: 'punisher-netflix', st: 'The Punisher', n: 1, date: '2017-11-17', eps: 13, avg: 54, chars: 'Punisher', soft: ['daredevil-netflix-s2'] }),
  season({ ...N, series: 'punisher-netflix', st: 'The Punisher', n: 2, date: '2019-01-18', eps: 13, avg: 54, chars: 'Punisher' }),
];
