import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { releaseOrder } from '../algorithms/order';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState, ItemRow, ProgressBar, universeName } from '../components/ui';
import { EarthLabel } from '../components/EarthLabel';
import { useProgress } from '../context/ProgressContext';
import { CATALOG } from '../data';
import { CONNECTIONS } from '../data/connections';
import { UNIVERSES } from '../data/meta';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { computeStats } from '../utils/progress';
import { formatMinutes } from '../utils/time';

export default function UniverseDetail() {
  const { id = '' } = useParams();
  const { state, setManyStatus } = useProgress();
  const [confirm, setConfirm] = useState(false);
  const universe = UNIVERSES.find((u) => u.id === id);
  useDocumentMeta(universe ? universe.name : 'Universe not found', universe ? `Checklist and completion tracking for ${universe.name}.` : 'Marvel Nexus universe');
  if (!universe) return <EmptyState title="Universe not found" body="That collection does not exist." to="/universes" action="All universes" />;

  const items = releaseOrder(CATALOG.filter((i) => i.universeId === id));
  const stats = computeStats(state, items);
  const links = CONNECTIONS.filter((c) => c.a === id || c.b === id);
  const releasedIds = items.filter((i) => i.releaseStatus === 'released').map((i) => i.id);

  return (
    <div className="space-y-8">
      <div>
        <Link to="/universes" className="text-sm text-crimson underline">All universes</Link>
        <h1 className="mt-2 font-display text-4xl font-extrabold">{universe.name}</h1>
        <EarthLabel id={universe.id} detail/>
      </div>

      <div className="rounded-lg border border-edge bg-panel p-5">
        <ProgressBar value={stats.percent} label={`${universe.name} completion`} />
        <p className="mt-3 text-sm">{stats.watched} of {stats.releasedTotal} released titles watched ({stats.percent}%)</p>
        <p className="text-sm text-mute">Watched {formatMinutes(stats.watchedMinutes)} · remaining {formatMinutes(stats.remainingMinutes)}</p>
        {releasedIds.length > 0 && (
          <button type="button" onClick={() => setConfirm(true)} className="mt-4 rounded border border-edge px-4 py-2 text-sm">Mark all released titles as watched</button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState title="No titles yet" body="This collection has no entries in the dataset." />
      ) : (
        <ul className="divide-y divide-edge rounded-lg border border-edge bg-panel">{items.map((i) => <ItemRow key={i.id} item={i} />)}</ul>
      )}

      {links.length > 0 && (
        <section aria-labelledby="conn">
          <h2 id="conn" className="mb-2 font-display text-2xl font-semibold">Connections</h2>
          <ul className="space-y-2 text-sm">
            {links.map((c) => {
              const other = c.a === id ? c.b : c.a;
              return (
                <li key={c.a + c.b}>
                  <Link to={`/universes/${other}`} className="font-semibold text-crimson underline">{universeName(other)}</Link>{' '}
                  <span className="rounded border border-edge px-1.5 py-0.5 text-xs">{c.status}</span>
                  <span className="block text-mute">{c.evidence}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <ConfirmDialog open={confirm} title="Mark everything as watched?" body={`This marks ${releasedIds.length} released titles in ${universe.name} as watched.`} confirmLabel="Mark watched"
        onCancel={() => setConfirm(false)} onConfirm={() => { setManyStatus(releasedIds, 'watched'); setConfirm(false); }} />
    </div>
  );
}
