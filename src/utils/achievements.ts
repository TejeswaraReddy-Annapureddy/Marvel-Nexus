import { WATCHER_IDS } from '../data/watcher';
import type { ContentItem } from '../types/content';
import type { ProgressState } from '../types/progress';
import { PHASES } from '../data/meta';
import { statusOf } from './progress';

export interface Achievement { id: string; title: string; description: string; current: number; total: number; unlocked: boolean }
export function achievements(state: ProgressState, catalog: readonly ContentItem[]): Achievement[] {
  const released = catalog.filter(i => i.releaseStatus === 'released');
  const watched = (i: ContentItem) => statusOf(state, i.id) === 'watched';
  const result: Achievement[] = [];
  const add = (id: string, title: string, description: string, items: ContentItem[], target = items.length) => {
    if (!target || !items.length) return;
    const current = Math.min(target, items.filter(watched).length);
    result.push({ id, title, description, current, total: target, unlocked: current === target });
  };
  add('first', 'The First Step', 'Watch your first released title.', released, 1);
  add('ten', 'Nexus Explorer', 'Watch 10 released titles.', released, 10);
  add('fifty', 'Marvel Veteran', 'Watch 50 released titles.', released, 50);
  for (const p of PHASES) add(p.id, p.name + ' Complete', 'Watch every released catalog title in this phase.', released.filter(i => i.phaseId === p.id));
  add('infinity', 'Infinity Survivor', 'Complete the released Infinity Saga films.', released.filter(i => i.sagaId === 'infinity-saga' && i.contentType === 'movie'));
  add('mutants', 'Mutant Legacy', 'Complete the released Fox X-Men and Wolverine/Deadpool catalog.', released.filter(i => ['fox-xmen','wolverine-deadpool'].includes(i.universeId)));
  add('web', 'Web of Destiny', 'Complete the released legacy Spider-Man and Spider-Verse catalog.', released.filter(i => ['raimi-spider-man','amazing-spider-man','sony-spider-man','spider-verse'].includes(i.universeId)));
  add('tva', 'TVA Agent', 'Complete both Loki seasons.', released.filter(i => ['loki-s1','loki-s2'].includes(i.id)), 2);
  add('defenders', 'Street-Level Hero', 'Complete the released Defenders universe catalog.', released.filter(i => i.universeId === 'defenders'));
  add('secret-wars', 'Secret Wars Essentials', 'Complete the currently released essential picks (preliminary).', released.filter(i => i.id !== 'avengers-secret-wars-2027' && (i.relevance['secret-wars']?.score ?? 0) >= 80));
  add('all', 'Current Collection', 'Complete every released title in the current catalog.', released);
  if (catalog.length) {
    const completed = new Set(released.filter(watched).map(i => i.id));
    const current = WATCHER_IDS.filter(id => completed.has(id)).length;
    result.push({ id:'watcher', title:'The Watcher', current, total:WATCHER_IDS.length,
      unlocked:current === WATCHER_IDS.length,
      description:'Finish the fixed collection through Doomsday. Secret Wars and later additions never count toward this badge.' });
  }
  return result;
}
