import type { ContentItem } from '../types/content';

export type Selector = string[] | ((i: ContentItem) => boolean);
export type Tier = 'essential' | 'recommended' | 'ultimate';
export const TIERS: Tier[] = ['essential', 'recommended', 'ultimate'];
export const TIER_LABEL: Record<Tier, string> = { essential: 'Essential', recommended: 'Recommended', ultimate: 'Ultimate' };

export interface Roadmap {
  id: string; // also the key into ContentItem.relevance
  title: string;
  blurb: string;
  /** The title the roadmap leads to. It is never scheduled itself. */
  targetItemId?: string;
  /** 'scores' roadmaps read scores from data/doomsday.ts; 'lists' roadmaps derive scores from the tier lists. */
  mode: 'scores' | 'lists';
  essential?: Selector;
  recommended?: Selector;
  ultimate?: Selector;
}

const mcuAll = (i: ContentItem) => i.phaseId !== null && i.releaseStatus === 'released';
const mcuFilms = (i: ContentItem) => mcuAll(i) && i.contentType === 'movie';

export const ROADMAPS: Roadmap[] = [
  { id: 'doomsday', title: 'Road to Avengers: Doomsday', mode: 'scores', targetItemId: 'avengers-doomsday-2026',
    blurb: 'Background viewing grouped by storyline. Editorial picks only: nothing here confirms who or what appears in the film.' },
  { id: 'secret-wars', title: 'Road to Avengers: Secret Wars', mode: 'scores', targetItemId: 'avengers-secret-wars-2027',
    blurb: 'Preliminary, spoiler-free background picks. Doomsday joins the watch plan once its release status is verified. Provisional until our post-Doomsday viewing review.' },
  { id: 'brand-new-day', title: 'Road to Spider-Man: Brand New Day', mode: 'lists', targetItemId: 'spider-man-brand-new-day-2026',
    blurb: 'Catch up on the Tom Holland films, then go deeper into the wider Spider-Man screen history.',
    essential: ['spider-man-homecoming-2017', 'spider-man-far-from-home-2019', 'spider-man-no-way-home-2021'],
    recommended: ['captain-america-civil-war-2016', 'avengers-infinity-war-2018', 'avengers-endgame-2019'],
    ultimate: ['spider-man-2002', 'spider-man-2-2004', 'spider-man-3-2007', 'the-amazing-spider-man-2012', 'the-amazing-spider-man-2-2014', 'friendly-neighborhood-spider-man-s1', 'daredevil-born-again-s1', 'punisher-netflix-s1'] },
  { id: 'complete-mcu', title: 'Complete MCU', mode: 'lists',
    blurb: 'Every released MCU film, then the Disney+ live-action series, then animation and specials.',
    essential: mcuFilms, recommended: (i) => mcuAll(i) && i.contentType === 'season' && !i.animated, ultimate: mcuAll },
  { id: 'infinity-saga', title: 'Infinity Saga', mode: 'lists',
    blurb: 'Phases One to Three. Essential is a 12-film spine; Recommended is all 23 films.',
    essential: ['iron-man-2008', 'thor-2011', 'captain-america-the-first-avenger-2011', 'the-avengers-2012', 'captain-america-the-winter-soldier-2014', 'guardians-of-the-galaxy-2014', 'avengers-age-of-ultron-2015', 'captain-america-civil-war-2016', 'thor-ragnarok-2017', 'black-panther-2018', 'avengers-infinity-war-2018', 'avengers-endgame-2019'],
    recommended: (i) => i.sagaId === 'infinity-saga' && i.contentType === 'movie' && i.releaseStatus === 'released',
    ultimate: ['agent-carter-s1', 'agent-carter-s2'] },
  { id: 'multiverse-saga', title: 'Multiverse Saga', mode: 'lists',
    blurb: 'Phases Four to Six so far: films first, then series, then animation.',
    essential: (i) => i.sagaId === 'multiverse-saga' && i.contentType === 'movie' && i.releaseStatus === 'released',
    recommended: (i) => i.sagaId === 'multiverse-saga' && i.contentType === 'season' && !i.animated && i.releaseStatus === 'released',
    ultimate: (i) => i.sagaId === 'multiverse-saga' && i.releaseStatus === 'released' },
  { id: 'xmen', title: 'X-Men', mode: 'lists',
    blurb: 'The Fox X-Men films, Deadpool & Wolverine, and the animated revival.',
    essential: ['x-men-2000', 'x2-2003', 'x-men-first-class-2011', 'x-men-days-of-future-past-2014', 'logan-2017', 'deadpool-2016', 'deadpool-and-wolverine-2024'],
    recommended: ['x-men-the-last-stand-2006', 'the-wolverine-2013', 'deadpool-2-2018', 'x-men-apocalypse-2016', 'x-men-97-s1'],
    ultimate: ['x-men-origins-wolverine-2009', 'dark-phoenix-2019', 'the-new-mutants-2020', 'x-men-97-s2'] },
  { id: 'spider-man', title: 'Spider-Man', mode: 'lists',
    blurb: 'Live-action and animated Spider-Man across studios.',
    essential: ['spider-man-2002', 'spider-man-2-2004', 'the-amazing-spider-man-2012', 'spider-man-homecoming-2017', 'spider-man-far-from-home-2019', 'spider-man-no-way-home-2021'],
    recommended: ['spider-man-3-2007', 'the-amazing-spider-man-2-2014', 'spider-man-into-the-spider-verse-2018', 'spider-man-across-the-spider-verse-2023', 'spider-man-brand-new-day-2026'],
    ultimate: ['friendly-neighborhood-spider-man-s1', 'venom-2018', 'venom-let-there-be-carnage-2021', 'morbius-2022', 'madame-web-2024', 'venom-the-last-dance-2024', 'kraven-the-hunter-2024', 'spider-noir-s1'] },
  { id: 'fantastic-four', title: 'Fantastic Four', mode: 'lists',
    blurb: 'The new film plus the earlier live-action versions.',
    essential: ['fantastic-four-first-steps-2025', 'fantastic-four-2005', 'fantastic-four-rise-of-the-silver-surfer-2007'],
    recommended: ['fantastic-four-2015'] },
  { id: 'loki-tva', title: 'Loki and the TVA', mode: 'lists',
    blurb: 'Both seasons of Loki, plus the films that set them up.',
    essential: ['loki-s1', 'loki-s2'],
    recommended: ['the-avengers-2012', 'avengers-endgame-2019', 'thor-2011', 'thor-ragnarok-2017'],
    ultimate: ['thor-the-dark-world-2013', 'doctor-strange-multiverse-of-madness-2022', 'ant-man-and-the-wasp-quantumania-2023', 'what-if-s1'] },
  { id: 'scarlet-witch-vision', title: 'Scarlet Witch, Vision and Agatha', mode: 'lists',
    blurb: 'WandaVision, the films around it, and Agatha. VisionQuest has no runtime on record yet.',
    essential: ['wandavision-s1', 'doctor-strange-multiverse-of-madness-2022'],
    recommended: ['avengers-age-of-ultron-2015', 'agatha-all-along-s1', 'visionquest-s1'],
    ultimate: ['the-avengers-2012', 'captain-america-civil-war-2016', 'avengers-infinity-war-2018', 'avengers-endgame-2019'] },
  { id: 'defenders', title: 'Defenders Saga', mode: 'lists',
    blurb: 'The Netflix Marvel series, ending with the Daredevil revival on Disney+.',
    essential: ['daredevil-netflix-s1', 'jessica-jones-s1', 'luke-cage-s1', 'iron-fist-s1', 'the-defenders-s1'],
    recommended: ['daredevil-netflix-s2', 'punisher-netflix-s1', 'jessica-jones-s2', 'luke-cage-s2'],
    ultimate: ['iron-fist-s2', 'daredevil-netflix-s3', 'jessica-jones-s3', 'punisher-netflix-s2', 'daredevil-born-again-s1', 'daredevil-born-again-s2'] },
];

export const getRoadmap = (id: string): Roadmap | undefined => ROADMAPS.find((r) => r.id === id);

export function select(items: readonly ContentItem[], sel: Selector | undefined): ContentItem[] {
  if (!sel) return [];
  if (typeof sel === 'function') return items.filter(sel);
  const byId = new Map(items.map((i) => [i.id, i]));
  return sel.map((id) => {
    const it = byId.get(id);
    if (!it) throw new Error(`Roadmap references unknown id "${id}"`);
    return it;
  });
}
