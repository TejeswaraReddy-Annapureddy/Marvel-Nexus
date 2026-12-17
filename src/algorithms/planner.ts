import type { ContentItem } from '../types/content';
import type {
  IncompleteSeries,
  PlanResult,
  PlannedItem,
  PlannerInput,
  PreferenceLevel,
  Priority,
  SkipCode,
  SkippedItem,
} from '../types/planner';
import { buildIndex, topoOrder, validateGraph } from './graph';
import { itemMinutes, maxUnitMinutes, packDays, packFlexibleDays, unitsOf } from './packer';

export const PREFERENCE_THRESHOLD: Record<PreferenceLevel, number> = {
  essential: 80,
  balanced: 50,
  completionist: 1,
};
/** Editorial discount: rewatching is worth less than a first watch. */
export const REWATCH_VALUE_FACTOR = 0.6;
export const FAVORITE_BOOST = 15;
const EPS = 1e-9;
const TIERS: Priority[] = ['essential', 'recommended', 'optional'];
const tierRank = (p: Priority): number => TIERS.indexOf(p);

export const ALGORITHM_NOTE =
  'Dependency-closed greedy selection by priority tier and value-per-minute, improved by a bounded swap search. ' +
  'This is a heuristic: it never exceeds the time budget and never drops a required prerequisite, ' +
  'but it does not guarantee the best possible selection.';

export function priorityFromScore(score: number): Priority {
  return score >= 80 ? 'essential' : score >= 50 ? 'recommended' : 'optional';
}

interface Blocker { code: SkipCode; detail: string }

function intrinsicBlocker(it: ContentItem, input: PlannerInput, perDay: number, seen: readonly number[]): Blocker | null {
  if (it.releaseStatus !== 'released') return { code: 'unreleased', detail: it.releaseStatus === 'unknown' ? 'Release status is not confirmed.' : 'Not released yet.' };
  if (itemMinutes(it) === null) return { code: 'runtime-unknown', detail: 'No runtime on record.' };
  if (!input.include.animated && it.animated) return { code: 'category-excluded', detail: 'Animated content is excluded.' };
  if (!input.include.series && it.contentType === 'season') return { code: 'category-excluded', detail: 'Series are excluded.' };
  if (!input.include.legacy && (it.canon === 'legacy-universe' || it.canon === 'alternate-universe' || it.canon === 'disputed')) {
    return { code: 'category-excluded', detail: 'Legacy universes are excluded.' };
  }
  if (!input.allowSplitAcrossDays && maxUnitMinutes(it, seen) > perDay) {
    return { code: 'exceeds-daily-limit', detail: `Longest sitting is ${maxUnitMinutes(it, seen)} min, more than ${perDay} min per day. Allow splitting across days to include it.` };
  }
  return null;
}

export function generatePlan(catalog: readonly ContentItem[], input: PlannerInput): PlanResult {
  const index = buildIndex(catalog);
  validateGraph(index);

  const watched = new Set(input.watchedIds);
  const seen: Record<string, readonly number[]> = Object.create(null);
  for (const it of catalog) {
    if (it.contentType !== 'season' || watched.has(it.id)) continue;
    const episodes = input.episodesWatched?.[it.id] ?? [];
    if (!episodes.length) continue;
    const units = unitsOf(it);
    if (units.length && units.every(u => u.episode !== undefined && episodes.includes(u.episode))) watched.add(it.id);
    else seen[it.id] = episodes;
  }
  const finite = (n: number) => Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  const days = finite(input.totalDays);
  const perDay = finite(input.minutesPerDay);
  const budget = days * perDay;
  const threshold = PREFERENCE_THRESHOLD[input.preference];

  const get = (id: string): ContentItem => index.get(id)!;
  const fav = input.favorites;
  const isBoosted = (it: ContentItem): boolean =>
    !!fav && (fav.universes.includes(it.universeId) || it.characters.some((c) => fav.characters.includes(c)));
  const baseScore = (it: ContentItem): number => it.relevance[input.targetId]?.score ?? 0;
  const score = (it: ContentItem): number => {
    const s = baseScore(it);
    return s > 0 && isBoosted(it) ? Math.min(100, s + FAVORITE_BOOST) : s;
  };
  const minutesOf = (id: string): number => unitsOf(get(id), seen[id]).reduce((n,u) => n + u.minutes, 0);
  const isTarget = (id: string): boolean => id === input.targetItemId;

  const excluded = new Set(input.excludedIds);
  const intrinsic = new Map<string, Blocker>();
  for (const it of catalog) {
    const b: Blocker | null = excluded.has(it.id) ? { code: 'user-excluded', detail: 'Marked as skipped in your watch history.' } : intrinsicBlocker(it, input, input.flexibleDays ? budget : perDay, seen[it.id] ?? []);
    if (b) intrinsic.set(it.id, b);
  }

  const isWanted = (it: ContentItem): boolean =>
    !isTarget(it.id) && score(it) >= threshold && (!watched.has(it.id) || input.allowRewatch) && !intrinsic.has(it.id);

  const valueOf = (id: string): number => {
    const it = get(id);
    return isWanted(it) ? score(it) * (watched.has(id) ? REWATCH_VALUE_FACTOR : 1) : 0;
  };
  const valueOfSet = (ids: Iterable<string>): number => {
    let sum = 0;
    for (const id of ids) sum += valueOf(id);
    return sum;
  };
  const costOfSet = (ids: Iterable<string>): number => {
    let sum = 0;
    for (const id of ids) sum += minutesOf(id);
    return sum;
  };

  // Everything an item needs: itself plus unwatched transitive prerequisites.
  interface Bundle { members: string[]; blockedBy: { id: string; blocker: Blocker } | null }
  const bundles = new Map<string, Bundle>();
  const bundleOf = (rootId: string): Bundle => {
    const cached = bundles.get(rootId);
    if (cached) return cached;
    const members = new Set<string>();
    const state: { blockedBy: Bundle['blockedBy'] } = { blockedBy: null };
    const visit = (id: string, isRoot: boolean): void => {
      if (members.has(id) || (!isRoot && watched.has(id))) return;
      members.add(id);
      const b = intrinsic.get(id);
      if (b && !state.blockedBy) state.blockedBy = { id, blocker: b };
      for (const p of get(id).prerequisiteIds) visit(p, false);
    };
    visit(rootId, true);
    const bundle = { members: [...members], blockedBy: state.blockedBy };
    bundles.set(rootId, bundle);
    return bundle;
  };
  const missingOf = (id: string, have: ReadonlySet<string>): string[] => bundleOf(id).members.filter((m) => !have.has(m));

  const candidates = catalog
    .filter((it) => isWanted(it) && bundleOf(it.id).blockedBy === null)
    .map((it) => it.id)
    .sort();

  // --- Selection ---
  let chosen = new Set<string>();
  const protectedIds = new Set<string>();
  if (budget > 0) {
    // Editorial core for Avengers event catch-up, subject to filters and actual packing.
    if (input.targetId === 'doomsday' || input.targetId === 'secret-wars') {
      for (const id of ['the-avengers-2012', 'avengers-infinity-war-2018', 'avengers-endgame-2019']) {
        if (!candidates.includes(id)) continue;
        const trial = new Set([...chosen, ...missingOf(id, chosen)]);
        if (costOfSet(trial) <= budget) {
          chosen = trial;
          for (const member of trial) protectedIds.add(member);
        }
      }
    }
    for (const tier of TIERS) {
      const pool = candidates.filter((id) => priorityFromScore(score(get(id))) === tier);
      for (;;) {
        let best: { id: string; missing: string[]; cost: number; value: number; density: number } | null = null;
        for (const id of pool) {
          if (chosen.has(id)) continue;
          const missing = missingOf(id, chosen);
          const cost = costOfSet(missing);
          if (costOfSet(chosen) + cost > budget) continue;
          const value = valueOfSet(missing);
          const density = value / cost;
          const better =
            !best ||
            density > best.density + EPS ||
            (Math.abs(density - best.density) <= EPS && (value > best.value + EPS || (Math.abs(value - best.value) <= EPS && id < best.id)));
          if (better) best = { id, missing, cost, value, density };
        }
        if (!best) break;
        for (const m of best.missing) chosen.add(m);
      }
    }

    // Bounded swap search: replace one leaf with a better-value bundle if it still fits.
    const leavesOf = (set: ReadonlySet<string>): string[] =>
      [...set].filter((x) => ![...set].some((y) => y !== x && get(y).prerequisiteIds.includes(x))).sort();

    for (let iter = 0; iter < 100; iter++) {
      const base = valueOfSet(chosen);
      let next: Set<string> | null = null;
      search: for (const x of leavesOf(chosen)) {
        if (protectedIds.has(x)) continue;
        const without = new Set(chosen);
        without.delete(x);
        const xRank = tierRank(priorityFromScore(score(get(x))));
        for (const b of candidates) {
          if (chosen.has(b)) continue;
          if (valueOf(x) > 0 && tierRank(priorityFromScore(score(get(b)))) > xRank) continue; // never trade priority tier down
          const trial = new Set(without);
          for (const m of missingOf(b, without)) trial.add(m);
          if (costOfSet(trial) > budget) continue;
          if (valueOfSet(trial) > base + EPS) { next = trial; break search; }
        }
      }
      if (!next) break;
      chosen = next;
    }
  }

  // --- Ordering and day packing (with fragmentation repair) ---
  const dateKey = (id: string): string => get(id).releaseDate ?? '9999-12-31';
  const cmp = (a: string, b: string): number => {
    if (input.order === 'chronological') {
      const d = (get(a).chronoIndex ?? 1e6) - (get(b).chronoIndex ?? 1e6);
      if (d !== 0) return d;
    }
    return dateKey(a).localeCompare(dateKey(b)) || a.localeCompare(b);
  };
  const orderOf = (set: ReadonlySet<string>): string[] => topoOrder(set, index, cmp, input.order === 'chronological' ? it => it.prerequisiteIds : undefined);

  const fragmentationDrops = new Set<string>();
  let ordered = orderOf(chosen);
  let packed = (input.flexibleDays ? packFlexibleDays(ordered.map(get), days, seen) : packDays(ordered.map(get), perDay, input.allowSplitAcrossDays, seen));
  while (packed.length > days && chosen.size > 0) {
    const leaves = ordered.filter((x) => !ordered.some((y) => y !== x && get(y).prerequisiteIds.includes(x)));
    // Drop the lowest-value leaf; on ties drop the one that appears latest.
    let victim = leaves[0]!;
    for (const l of leaves) {
      const lv = valueOf(l) + (protectedIds.has(l) ? 10000 : 0);
      const vv = valueOf(victim) + (protectedIds.has(victim) ? 10000 : 0);
      if (lv < vv - EPS || (Math.abs(lv - vv) <= EPS && ordered.indexOf(l) > ordered.indexOf(victim))) victim = l;
    }
    chosen.delete(victim);
    fragmentationDrops.add(victim);
    ordered = orderOf(chosen);
    packed = (input.flexibleDays ? packFlexibleDays(ordered.map(get), days, seen) : packDays(ordered.map(get), perDay, input.allowSplitAcrossDays, seen));
  }

  // --- Result assembly ---
  const scheduledMinutes = costOfSet(chosen);
  const eff = new Map<string, number>(); // effective score: own, or that of what depends on it
  for (const id of [...ordered].reverse()) {
    let s = score(get(id));
    for (const y of ordered) if (get(y).prerequisiteIds.includes(id)) s = Math.max(s, eff.get(y) ?? 0);
    eff.set(id, s);
  }

  const items: PlannedItem[] = ordered.map((id) => {
    const it = get(id);
    const dependents = ordered.filter((y) => get(y).prerequisiteIds.includes(id)).map((y) => get(y).title);
    const direct = isWanted(it);
    const kind: PlannedItem['kind'] = watched.has(id) ? 'rewatch' : direct ? 'direct' : 'prerequisite';
    const note = it.relevance[input.targetId]?.note;
    const reason =
      kind === 'prerequisite'
        ? `Required before ${dependents.join(', ')}.`
        : kind === 'rewatch'
          ? `Rewatch: ${note ?? 'relevant to the target'}`
          : (note ?? 'Relevant to the target.') + (dependents.length ? ` Also leads into ${dependents.join(', ')}.` : '');
    const boosted = baseScore(it) > 0 && isBoosted(it);
    return {
      id, title: it.title, minutes: minutesOf(id), priority: priorityFromScore(eff.get(id) ?? 0), kind,
      reason: boosted ? `${reason} Boosted because it matches your favourites.` : reason,
      ...(boosted ? { boosted } : {}),
    };
  });

  const remaining = budget - costOfSet(chosen);
  const skipped: SkippedItem[] = [];
  for (const it of [...catalog].sort((a, b) => cmp(a.id, b.id))) {
    if (chosen.has(it.id) || isTarget(it.id) || score(it) <= 0) continue;
    const push = (code: SkipCode, detail: string): number => skipped.push({ id: it.id, title: it.title, code, detail });
    if (watched.has(it.id) && !input.allowRewatch) push('already-watched', 'Marked as watched, so it counts as done.');
    else if (intrinsic.has(it.id)) push(intrinsic.get(it.id)!.code, intrinsic.get(it.id)!.detail);
    else if (score(it) < threshold) push('below-preference', `Relevance ${score(it)} is below the ${input.preference} cut-off of ${threshold}.`);
    else if (bundleOf(it.id).blockedBy) {
      const b = bundleOf(it.id).blockedBy!;
      push('blocked-prerequisite', `Needs "${get(b.id).title}", which cannot be scheduled: ${b.blocker.detail}`);
    } else if (fragmentationDrops.has(it.id)) push('time-fragmentation', 'Dropped because whole titles could not be packed into the available days. Allow splitting across days to keep it.');
    else {
      const cost = costOfSet(missingOf(it.id, chosen));
      if (cost <= remaining) push('time-fragmentation', 'Not selected within the available daily schedule and priority constraints. Try splitting or a larger budget.');
      else push('not-enough-time', `Needs ${cost} min including prerequisites; ${Math.max(0, remaining)} min left.`);
    }
  }

  // Series with some seasons scheduled and others neither scheduled nor watched.
  const bySeries = new Map<string, ContentItem[]>();
  for (const it of catalog) if (it.seriesId) bySeries.set(it.seriesId, [...(bySeries.get(it.seriesId) ?? []), it]);
  const incompleteSeries: IncompleteSeries[] = [];
  for (const [seriesId, seasons] of [...bySeries].sort()) {
    const scheduled = seasons.filter((s) => chosen.has(s.id));
    const missing = seasons.filter((s) => !chosen.has(s.id) && !watched.has(s.id) && !isTarget(s.id));
    if (scheduled.length > 0 && missing.length > 0) {
      incompleteSeries.push({ seriesId, scheduled: scheduled.map((s) => s.title), missing: missing.map((s) => s.title) });
    }
  }

  // Coverage over titles scoring at least 50, weighted by score. Watched titles count as covered.
  const relevant = catalog.filter((it) => !isTarget(it.id) && score(it) >= 50 && it.releaseStatus === 'released' && itemMinutes(it) !== null);
  const covered = (it: ContentItem): boolean => chosen.has(it.id) || watched.has(it.id);
  const totalScore = relevant.reduce((s, it) => s + score(it), 0);
  const coveredScore = relevant.filter(covered).reduce((s, it) => s + score(it), 0);
  const essential = relevant.filter((it) => score(it) >= 80);

  const warnings: string[] = [];
  if (budget > 0 && !input.allowSplitAcrossDays && ordered.length === 0 && skipped.some((s) => s.code === 'exceeds-daily-limit')) warnings.push('Nothing fits the daily limit. Allow splitting across days or increase your daily viewing time.');
  if (budget === 0) warnings.push('No viewing time is available, so nothing was scheduled.');
  const omittedEssential = essential.filter((it) => !covered(it));
  if (omittedEssential.length > 0) {
    warnings.push(`${omittedEssential.length} essential title(s) are not covered: ${omittedEssential.map((i) => i.title).join(', ')}. See the skipped list for reasons.`);
  }
  for (const s of incompleteSeries) warnings.push(`Series "${s.seriesId}" is incomplete. Not scheduled: ${s.missing.join(', ')}.`);

  return {
    budgetMinutes: budget,
    scheduledMinutes,
    remainingMinutes: remaining,
    items,
    days: packed,
    skipped,
    incompleteSeries,
    warnings,
    approximateIds: ordered.filter((id) => get(id).runtimeConfidence === 'estimated'),
    coverage: {
      percent: totalScore === 0 ? 0 : Math.round((coveredScore / totalScore) * 100),
      essentialCovered: essential.filter(covered).length,
      essentialTotal: essential.length,
    },
    algorithm: ALGORITHM_NOTE,
  };
}
