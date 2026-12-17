import type { ContentItem } from '../types/content';
import { CONTENT } from './content';
import { EXPANSION } from './expansion';
import { MCU_FILMS_MORE, MCU_TV } from './mcu-more';
import { FOX_XMEN, OTHER_FILMS, SPIDER_MAN, TELEVISION } from './legacy';
import { CHRONOLOGY } from './chronology';
import { DOOMSDAY_SCORES, STORYLINE_NOTE } from './doomsday';
import { SECRET_WARS_SCORES } from './secret-wars';
import { PREREQ_OVERRIDES } from './prereqs';
import { ROADMAPS, TIERS, TIER_LABEL, select } from './roadmaps';

const TIER_SCORE = { essential: 90, recommended: 65, ultimate: 35 } as const;

function finalize(raw: ContentItem[]): ContentItem[] {
  const chrono = new Map(CHRONOLOGY.map((id, i) => [id, i + 1]));
  const items = raw.map((it) => {
    const next: ContentItem = { ...it, relevance: { ...it.relevance } };
    const ov = PREREQ_OVERRIDES[it.id];
    if (ov) {
      next.prerequisiteIds = ov.hard;
      next.softPrerequisiteIds = ov.soft;
    }
    const c = chrono.get(it.id);
    if (c !== undefined) next.chronoIndex = c;
    else delete next.chronoIndex;
    return next;
  });
  const byId = new Map(items.map((i) => [i.id, i]));
  for (const id of CHRONOLOGY) if (!byId.has(id)) throw new Error(`Chronology references unknown id "${id}"`);

  for (const [id, score, tag] of DOOMSDAY_SCORES) {
    const it = byId.get(id);
    if (!it) throw new Error(`Doomsday scores reference unknown id "${id}"`);
    const rel = { score, note: STORYLINE_NOTE[tag] };
    it.relevance['doomsday'] = rel;

  }
  for (const { id, score, note } of SECRET_WARS_SCORES) {
    const it = byId.get(id);
    if (!it) throw new Error(`Secret Wars scores reference unknown id ${id}`);
    it.relevance['secret-wars'] = { score, note };
  }

  for (const rm of ROADMAPS) {
    if (rm.mode !== 'lists') continue;
    for (const tier of TIERS) {
      for (const it of select(items, rm[tier])) {
        if (it.id === rm.targetItemId || it.relevance[rm.id]) continue;
        it.relevance[rm.id] = { score: TIER_SCORE[tier], note: `${TIER_LABEL[tier]} pick for this roadmap (editorial).` };
      }
    }
  }
  return items;
}

export const CATALOG: ContentItem[] = finalize([
  ...CONTENT, ...MCU_FILMS_MORE, ...MCU_TV, ...FOX_XMEN, ...SPIDER_MAN, ...OTHER_FILMS, ...TELEVISION, ...EXPANSION,
]);

export const CATALOG_BY_ID: ReadonlyMap<string, ContentItem> = new Map(CATALOG.map((i) => [i.id, i]));
export const MCU_ITEMS = CATALOG.filter((i) => i.phaseId !== null);
