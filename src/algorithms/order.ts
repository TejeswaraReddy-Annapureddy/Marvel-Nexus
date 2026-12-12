import type { ContentItem } from '../types/content';
import { buildIndex, topoOrder } from './graph';

export type TimelineOrder = 'release' | 'chronological' | 'recommended';

const dateKey = (i: ContentItem): string => i.releaseDate ?? '9999-12-31';
export const byRelease = (a: ContentItem, b: ContentItem): number => dateKey(a).localeCompare(dateKey(b)) || a.id.localeCompare(b.id);

export const releaseOrder = (items: readonly ContentItem[]): ContentItem[] => [...items].sort(byRelease);

export function chronologicalOrder(items: readonly ContentItem[]): { placed: ContentItem[]; unplaced: ContentItem[] } {
  return {
    placed: items.filter((i) => i.chronoIndex !== undefined).sort((a, b) => a.chronoIndex! - b.chronoIndex!),
    unplaced: items.filter((i) => i.chronoIndex === undefined).sort(byRelease),
  };
}

/** Release order adjusted so every known hard or soft prerequisite comes first. */
export function recommendedOrder(items: readonly ContentItem[], catalog: readonly ContentItem[]): ContentItem[] {
  const index = buildIndex(catalog);
  const ids = new Set(items.map((i) => i.id));
  return topoOrder(ids, index, (a, b) => byRelease(index.get(a)!, index.get(b)!)).map((id) => index.get(id)!);
}

export function hardClosure(ids: Iterable<string>, index: ReadonlyMap<string, ContentItem>): Set<string> {
  const out = new Set<string>();
  const visit = (id: string): void => {
    if (out.has(id)) return;
    out.add(id);
    for (const p of index.get(id)!.prerequisiteIds) visit(p);
  };
  for (const id of ids) visit(id);
  return out;
}
