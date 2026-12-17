import type { ProgressState } from '../types/progress';
// Timestamp precedence applies only to a confirmed guest merge.
export function mergeProgress(local: ProgressState, remote: ProgressState): ProgressState {
  const entries = { ...local.entries };
  for (const [id, entry] of Object.entries(remote.entries)) {
    const old = entries[id];
    if (!old || Date.parse(entry.updatedAt) >= Date.parse(old.updatedAt)) entries[id] = entry;
  }
  return { schemaVersion: 1, entries };
}
export function withTombstones(before: ProgressState, after: ProgressState): ProgressState {
  const entries = { ...after.entries };
  for (const [id, old] of Object.entries(before.entries)) {
    if (!entries[id]) entries[id] = { status: 'unwatched', updatedAt: new Date(Math.max(Date.now(), Date.parse(old.updatedAt)+1)).toISOString() };
  }
  return { schemaVersion: 1, entries };
}
