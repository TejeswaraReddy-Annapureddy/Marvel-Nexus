import type { ContentItem } from '../types/content';

export type Index = Map<string, ContentItem>;

/** Hard and soft prerequisites together. Used for ordering and cycle checks. */
export const allPrereqs = (it: ContentItem): string[] => [...it.prerequisiteIds, ...(it.softPrerequisiteIds ?? [])];

export function buildIndex(items: readonly ContentItem[]): Index {
  const index: Index = new Map();
  for (const item of items) {
    if (index.has(item.id)) throw new Error(`Duplicate content id: ${item.id}`);
    index.set(item.id, item);
  }
  return index;
}

/** Throws on missing prerequisite ids or cycles. */
export function validateGraph(index: Index): void {
  for (const item of index.values()) {
    for (const p of allPrereqs(item)) {
      if (!index.has(p)) throw new Error(`"${item.id}" lists unknown prerequisite "${p}"`);
    }
  }
  const state = new Map<string, 1 | 2>(); // 1 = visiting, 2 = done
  const visit = (id: string, path: string[]): void => {
    const s = state.get(id);
    if (s === 2) return;
    if (s === 1) throw new Error(`Prerequisite cycle: ${[...path, id].join(' -> ')}`);
    state.set(id, 1);
    for (const p of allPrereqs(index.get(id)!)) visit(p, [...path, id]);
    state.set(id, 2);
  };
  for (const id of [...index.keys()].sort()) visit(id, []);
}

/** Kahn's algorithm; `cmp` picks among ready items so the output is deterministic. */
export function topoOrder(
  ids: ReadonlySet<string>,
  index: Index,
  cmp: (a: string, b: string) => number,
  prerequisites: (item: ContentItem) => string[] = allPrereqs,
): string[] {
  const indegree = new Map<string, number>();
  const dependents = new Map<string, string[]>();
  for (const id of ids) indegree.set(id, 0);
  for (const id of ids) {
    for (const p of prerequisites(index.get(id)!)) {
      if (!ids.has(p)) continue;
      indegree.set(id, indegree.get(id)! + 1);
      const list = dependents.get(p) ?? [];
      list.push(id);
      dependents.set(p, list);
    }
  }
  const ready = [...ids].filter((id) => indegree.get(id) === 0).sort(cmp);
  const out: string[] = [];
  while (ready.length > 0) {
    const id = ready.shift()!;
    out.push(id);
    for (const d of dependents.get(id) ?? []) {
      const n = indegree.get(d)! - 1;
      indegree.set(d, n);
      if (n === 0) ready.push(d);
    }
    ready.sort(cmp);
  }
  if (out.length !== ids.size) throw new Error('Cycle detected while ordering');
  return out;
}
