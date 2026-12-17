import { itemMinutes } from '../algorithms/packer';
import { ArtCard } from '../components/Art';
import { EarthLabel } from '../components/EarthLabel';
import { ConnectionMap } from '../components/ConnectionMap';
import { ProgressBar } from '../components/ui';
import { useProgress } from '../context/ProgressContext';
import { CATALOG } from '../data';
import { UNIVERSE_ART } from '../data/art';
import { UNIVERSES } from '../data/meta';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { computeStats } from '../utils/progress';
import { formatMinutes } from '../utils/time';

export default function Universes() {
  useDocumentMeta('Universes', 'Explore the MCU, Fox X-Men, Spider-Man, Fantastic Four, Defenders and other Marvel universes with completion tracking.');
  const { state } = useProgress();
  const cards = UNIVERSES.map((u) => {
    const items = CATALOG.filter((i) => i.universeId === u.id);
    return { u, items, stats: computeStats(state, items) };
  }).filter((c) => c.items.length > 0);

  return (
    <div className="space-y-12">
      <div>
        <h1 className="font-display text-5xl font-extrabold uppercase">Universes</h1>
        <p className="mt-2 max-w-2xl text-mute">Explore film and TV collections. Earth numbers identify particular worlds, and some stories cross several timelines.</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(({ u, items, stats }) => {
          const minutes = items.filter((i) => i.releaseStatus === 'released').reduce((s, i) => s + (itemMinutes(i) ?? 0), 0);
          return (
            <li key={u.id}>
              <ArtCard to={`/universes/${u.id}`} artId={UNIVERSE_ART[u.id]}>
                <EarthLabel id={u.id}/>
                <h2 className="font-display text-3xl font-extrabold uppercase leading-none">{u.name}</h2>
                <p className="mt-1 text-sm text-ink/80">{stats.releasedTotal} released titles · about {formatMinutes(minutes)}</p>
                <div className="mt-3"><ProgressBar value={stats.percent} label={`${u.name} completion`} /></div>
                <p className="mt-1 text-xs text-ink/80">{stats.watched} watched ({stats.percent}%)</p>
              </ArtCard>
            </li>
          );
        })}
      </ul>
      <section aria-labelledby="links">
        <h2 id="links" className="mb-3 font-display text-4xl font-extrabold uppercase">How the universes connect</h2>
        <ConnectionMap />
      </section>
    </div>
  );
}
