import { useState } from 'react';
import { chronologicalOrder, recommendedOrder, releaseOrder } from '../algorithms/order';
import { EmptyState, ProgressBar, StatusSelect, itemMeta } from '../components/ui';
import { useProgress } from '../context/ProgressContext';
import { CATALOG, MCU_ITEMS } from '../data';
import { PHASES, SAGAS } from '../data/meta';
import type { ContentItem } from '../types/content';
import { computeStats } from '../utils/progress';

type Mode = 'phase' | 'release' | 'chronological' | 'recommended';
const MODES: Array<{ id: Mode; label: string; help: string }> = [
  { id: 'phase', label: 'By phase', help: 'Release order, grouped into Marvel Studios phases. Starts with Iron Man (2008).' },
  { id: 'release', label: 'Release order', help: 'The order everything came out.' },
  { id: 'chronological', label: 'Story order', help: 'One editorial in-universe order. Story chronology is debated, so treat it as a guide.' },
  { id: 'recommended', label: 'Recommended', help: 'Release order, adjusted so known prerequisites and background always come first.' },
];

function Entry({ item }: { item: ContentItem }) {
  return (
    <li className="relative ml-6 pb-4">
      <span className="absolute -left-[31px] top-5 h-3 w-3 rounded-full border-2 border-crimson bg-void" aria-hidden />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-edge bg-panel px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{item.title}</p>
          <p className="text-sm text-mute">{item.releaseDate ?? 'Date unknown'} · {itemMeta(item)}</p>
        </div>
        <div className="w-40"><StatusSelect id={item.id} title={item.title} /></div>
      </div>
    </li>
  );
}

const Line = ({ items }: { items: ContentItem[] }) => (
  <ol className="ml-2 border-l border-edge">{items.map((i) => <Entry key={i.id} item={i} />)}</ol>
);

export default function Timeline() {
  const { state } = useProgress();
  const [mode, setMode] = useState<Mode>('phase');
  const current = MODES.find((m) => m.id === mode)!;
  const chrono = chronologicalOrder(MCU_ITEMS);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-4xl font-extrabold">MCU timeline</h1>
        <p className="mt-1 text-mute">From Iron Man (2008) onwards.</p>
      </div>

      <div role="group" aria-label="Timeline order" className="flex flex-wrap gap-2">
        {MODES.map((m) => (
          <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => setMode(m.id)}
            className={`rounded border px-4 py-2 text-sm font-semibold ${mode === m.id ? 'border-crimson bg-crimson text-white' : 'border-edge text-mute hover:text-ink'}`}>
            {m.label}
          </button>
        ))}
      </div>
      <p className="text-sm text-mute" role="status">{current.help}</p>

      {MCU_ITEMS.length === 0 && <EmptyState title="Nothing to show" body="No MCU titles are loaded." />}

      {mode === 'phase' && PHASES.map((p) => {
        const items = releaseOrder(MCU_ITEMS.filter((i) => i.phaseId === p.id));
        if (items.length === 0) return null;
        const stats = computeStats(state, items);
        return (
          <section key={p.id} aria-labelledby={p.id}>
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-sm uppercase tracking-widest text-crimson">{SAGAS.find((s) => s.id === p.sagaId)?.name}</p>
                <h2 id={p.id} className="font-display text-3xl font-semibold">{p.name}</h2>
              </div>
              <p className="text-sm text-mute">{stats.watched} of {stats.releasedTotal} released watched ({stats.percent}%)</p>
            </div>
            <div className="mb-4"><ProgressBar value={stats.percent} label={`${p.name} completion`} /></div>
            <Line items={items} />
          </section>
        );
      })}

      {mode === 'release' && <Line items={releaseOrder(MCU_ITEMS)} />}
      {mode === 'recommended' && <Line items={recommendedOrder(MCU_ITEMS, CATALOG)} />}
      {mode === 'chronological' && (
        <>
          <Line items={chrono.placed} />
          {chrono.unplaced.length > 0 && (
            <section aria-labelledby="unplaced">
              <h2 id="unplaced" className="mb-2 font-display text-2xl font-semibold">Not placed in story order</h2>
              <p className="mb-3 text-sm text-mute">These are shown in release order because their place in the story is unclear or they sit outside the main timeline.</p>
              <Line items={chrono.unplaced} />
            </section>
          )}
        </>
      )}
    </div>
  );
}
