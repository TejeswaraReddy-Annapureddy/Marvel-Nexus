import { useState } from 'react';
import { Link } from 'react-router-dom';
import { chronologicalOrder, recommendedOrder, releaseOrder } from '../algorithms/order';
import { PosterImage } from '../components/PosterImage';
import { QuickStatus, StatusIndicator } from '../components/QuickStatus';
import { EmptyState, ProgressBar, itemMeta } from '../components/ui';
import { useProgress } from '../context/ProgressContext';
import { CATALOG, MCU_ITEMS as allMCU } from '../data';
import { PHASES, SAGAS } from '../data/meta';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import type { ContentItem } from '../types/content';
import { timelineItems, type Scope } from '../utils/timeline';
import { computeStats } from '../utils/progress';

type Mode = 'phase' | 'release' | 'chronological' | 'recommended';
const MODES: Array<{ id: Mode; label: string; help: string }> = [
  { id: 'phase', label: 'By phase', help: 'Release order, grouped into Marvel Studios phases. Starts with Iron Man (2008).' },
  { id: 'release', label: 'Release order', help: 'The order everything came out.' },
  { id: 'chronological', label: 'Story order', help: 'One editorial in-universe order. Story chronology is debated, so treat it as a guide.' },
  { id: 'recommended', label: 'Recommended', help: 'Release order, adjusted so known prerequisites and background always come first.' },
];

type Accent = 'crimson' | 'steel' | 'edge';
const DOT: Record<Accent, string> = { crimson: 'border-crimson', steel: 'border-steel', edge: 'border-edge' };
const RULE: Record<Accent, string> = { crimson: 'border-crimson/40', steel: 'border-steel/40', edge: 'border-edge' };

function Entry({ item, accent }: { item: ContentItem; accent: Accent }) {
  return (
    <li className="relative ml-8 pb-4">
      <span className={`absolute -left-[39px] top-6 h-3.5 w-3.5 rounded-full border-2 bg-void ${DOT[accent]}`} aria-hidden />
      <div className="glass flex items-center gap-4 rounded-lg p-3">
        <div className="w-14 shrink-0 sm:w-16"><PosterImage item={item} sizes="64px" /></div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-tight"><Link to={`/title/${item.id}`} className="hover:text-crimson">{item.title}</Link></p>
          <p className="text-sm text-mute">{itemMeta(item,item.releaseDate ?? 'Date unknown')}</p>
        </div>
        <div className="hidden sm:block"><QuickStatus id={item.id} title={item.title} /></div>
        <StatusIndicator id={item.id} />
      </div>
    </li>
  );
}

const Line = ({ items, accent = 'crimson' }: { items: ContentItem[]; accent?: Accent }) => (
  <ol className={`ml-3 border-l-2 ${RULE[accent]}`}>{items.map((i) => <Entry key={i.id} item={i} accent={accent} />)}</ol>
);

export default function Timeline() {
  useDocumentMeta('MCU timeline', 'The Marvel Cinematic Universe by phase, release order, story order and recommended viewing order, starting with Iron Man (2008).');
  const { state } = useProgress();
  const [mode, setMode] = useState<Mode>('phase');
  const [scope,setScope] = useState<Scope>('Main MCU');
  const MCU_ITEMS = timelineItems(allMCU,scope);
  const totals = computeStats(state, MCU_ITEMS);
  const current = MODES.find((m) => m.id === mode)!;
  const chrono = chronologicalOrder(MCU_ITEMS);
  const phases = PHASES.map((p) => ({ p, items: releaseOrder(MCU_ITEMS.filter((i) => i.phaseId === p.id)) })).filter((x) => x.items.length > 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-5xl font-extrabold uppercase">MCU timeline</h1>
        <p className="mt-1 text-mute">From Iron Man (2008) onwards. Posters link to each title.</p>
      </div>

      <div className="space-y-3">
        <div role="group" aria-label="Timeline content" className="flex flex-wrap gap-2">
          {(['Main MCU','Movies only','Complete MCU'] as const).map(label =>
            <button type="button" key={label} aria-pressed={scope===label} onClick={()=>setScope(label)}
              className={'rounded-full border px-4 py-2 text-sm font-semibold '+(scope===label?'border-ink bg-ink text-void':'border-edge text-mute hover:text-ink')}>{label}</button>)}
        </div>
        <p role="status" className="text-sm text-mute">{MCU_ITEMS.length} titles &middot; {totals.watched} of {totals.releasedTotal} released watched &middot; {scope==='Complete MCU'?'Includes shorts and One-Shots':scope==='Main MCU'?'Films, series and specials':'Feature films'}</p>
      </div>
      <div role="group" aria-label="Timeline order" className="flex flex-wrap gap-2">
        {MODES.map((m) => (
          <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => setMode(m.id)}
            className={`rounded border px-4 py-2 text-sm font-semibold ${mode === m.id ? 'border-crimson bg-crimson text-white' : 'border-edge text-mute hover:text-ink'}`}>{m.label}</button>
        ))}
      </div>
      <p className="text-sm text-mute" role="status">{current.help}</p>

      {MCU_ITEMS.length === 0 && <EmptyState title="Nothing to show" body="No MCU titles are loaded." />}

      {mode === 'phase' && (
        <>
          <nav aria-label="Jump to phase" className="glass sticky top-[3.6rem] z-30 -mx-1 flex gap-2 overflow-x-auto rounded-lg p-2">
            {phases.map(({ p, items }) => (
              <a key={p.id} href={`#${p.id}`} className="whitespace-nowrap rounded px-3 py-1.5 text-sm font-semibold text-mute hover:bg-raised hover:text-ink">{p.name} ({items.length})</a>
            ))}
          </nav>
          {phases.map(({ p, items }) => {
            const stats = computeStats(state, items);
            const infinity = p.sagaId === 'infinity-saga';
            return (
              <section key={p.id} id={p.id} aria-labelledby={`${p.id}-h`} className="scroll-mt-32">
                <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <p className={`text-sm uppercase tracking-[0.25em] ${infinity ? 'text-crimson' : 'text-steel'}`}>{SAGAS.find((s) => s.id === p.sagaId)?.name}</p>
                    <h2 id={`${p.id}-h`} className="font-display text-4xl font-extrabold uppercase">{p.name}</h2>
                  </div>
                  <p className="text-sm text-mute">{stats.watched} of {stats.releasedTotal} released watched ({stats.percent}%)</p>
                </div>
                <div className="mb-5"><ProgressBar value={stats.percent} label={`${p.name} completion`} /></div>
                <Line items={items} accent={infinity ? 'crimson' : 'steel'} />
              </section>
            );
          })}
        </>
      )}

      {mode === 'release' && <Line items={releaseOrder(MCU_ITEMS)} />}
      {mode === 'recommended' && <Line items={recommendedOrder(MCU_ITEMS, CATALOG)} />}
      {mode === 'chronological' && (
        <>
          <Line items={chrono.placed} />
          {chrono.unplaced.length > 0 && (
            <section aria-labelledby="unplaced">
              <h2 id="unplaced" className="mb-2 font-display text-3xl font-semibold">Not placed in story order</h2>
              <p className="mb-3 text-sm text-mute">Shown in release order because their place in the story is unclear or they sit outside the main timeline.</p>
              <Line items={chrono.unplaced} accent="edge" />
            </section>
          )}
        </>
      )}
    </div>
  );
}
