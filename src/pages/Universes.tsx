import { Link } from 'react-router-dom';
import { ConnectionMap } from '../components/ConnectionMap';
import { ProgressBar } from '../components/ui';
import { useProgress } from '../context/ProgressContext';
import { CATALOG } from '../data';
import { UNIVERSES } from '../data/meta';
import { computeStats } from '../utils/progress';
import { formatMinutes } from '../utils/time';
import { itemMinutes } from '../algorithms/packer';

export default function Universes() {
  const { state } = useProgress();
  const cards = UNIVERSES.map((u) => {
    const items = CATALOG.filter((i) => i.universeId === u.id);
    return { u, items, stats: computeStats(state, items) };
  }).filter((c) => c.items.length > 0);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-4xl font-extrabold">Universes</h1>
        <p className="mt-1 text-mute">Each collection has its own checklist and completion percentage.</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(({ u, items, stats }) => {
          const minutes = items.filter((i) => i.releaseStatus === 'released').reduce((s, i) => s + (itemMinutes(i) ?? 0), 0);
          return (
            <li key={u.id}>
              <Link to={`/universes/${u.id}`} className="block h-full rounded-lg border border-edge bg-panel p-5 transition-colors hover:border-crimson">
                <h2 className="font-display text-2xl font-semibold leading-tight">{u.name}</h2>
                <p className="mt-1 text-sm text-mute">{stats.releasedTotal} released titles · about {formatMinutes(minutes)}</p>
                <div className="mt-4"><ProgressBar value={stats.percent} label={`${u.name} completion`} /></div>
                <p className="mt-2 text-sm">{stats.watched} watched ({stats.percent}%)</p>
              </Link>
            </li>
          );
        })}
      </ul>
      <section aria-labelledby="links">
        <h2 id="links" className="mb-3 font-display text-3xl font-semibold">How the universes connect</h2>
        <ConnectionMap />
      </section>
    </div>
  );
}
