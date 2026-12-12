import type { ContentItem } from '../types/content';
import type { Roadmap, Tier } from '../data/roadmaps';
import { TIERS } from '../data/roadmaps';
import { hardClosure, recommendedOrder } from './order';
import { itemMinutes } from './packer';

export const TIER_THRESHOLD: Record<Tier, number> = { essential: 80, recommended: 50, ultimate: 1 };

export interface ResolvedTier {
  items: ContentItem[]; // recommended viewing order
  /** Items pulled in only because a hard prerequisite requires them. */
  requiredIds: Set<string>;
  releasedCount: number;
  knownMinutes: number;
  unknownRuntimeCount: number;
}

/** Tiers are cumulative: Recommended includes Essential, Ultimate includes both. */
export function resolveRoadmap(rm: Roadmap, catalog: readonly ContentItem[]): Record<Tier, ResolvedTier> {
  const index = new Map(catalog.map((i) => [i.id, i]));
  const out = {} as Record<Tier, ResolvedTier>;
  for (const tier of TIERS) {
    const wanted = catalog.filter(
      (i) => i.id !== rm.targetItemId && (i.relevance[rm.id]?.score ?? 0) >= TIER_THRESHOLD[tier],
    );
    const wantedIds = new Set(wanted.map((i) => i.id));
    const closure = hardClosure(wantedIds, index);
    if (rm.targetItemId) closure.delete(rm.targetItemId);
    const items = recommendedOrder([...closure].map((id) => index.get(id)!), catalog);
    const requiredIds = new Set([...closure].filter((id) => !wantedIds.has(id)));
    const released = items.filter((i) => i.releaseStatus === 'released');
    out[tier] = {
      items,
      requiredIds,
      releasedCount: released.length,
      knownMinutes: released.reduce((s, i) => s + (itemMinutes(i) ?? 0), 0),
      unknownRuntimeCount: released.filter((i) => itemMinutes(i) === null).length,
    };
  }
  return out;
}
