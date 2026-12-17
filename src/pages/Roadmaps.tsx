import { resolveRoadmap } from '../algorithms/roadmap';
import { ArtCard, ProgressRing } from '../components/Art';
import { useProgress } from '../context/ProgressContext';
import { CATALOG } from '../data';
import { ROADMAP_ART } from '../data/art';
import { ROADMAPS, TIERS, TIER_LABEL } from '../data/roadmaps';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { computeStats } from '../utils/progress';
import { formatMinutes } from '../utils/time';

export const RESOLVED = new Map(ROADMAPS.map((r) => [r.id, resolveRoadmap(r, CATALOG)]));

export default function Roadmaps() {
  useDocumentMeta('Roadmaps', 'Twelve editorial Marvel roadmaps, each with Essential, Recommended and Ultimate watchlists and progress tracking.');
  const { state } = useProgress();
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-5xl font-extrabold uppercase">Roadmaps</h1>
        <p className="mt-1 text-mute">Essential, Recommended and Ultimate levels. Each level includes the one before it. Levels are editorial recommendations.</p>
      </div>
      <ul className="grid gap-4 md:grid-cols-2">
        {ROADMAPS.map((rm) => {
          const tiers = RESOLVED.get(rm.id)!;
          const stats = computeStats(state, tiers.ultimate.items);
          return (
            <li key={rm.id}>
              <ArtCard to={`/roadmaps/${rm.id}`} artId={ROADMAP_ART[rm.id]} className="min-w-0 aspect-auto sm:aspect-[16/8]">
                <div className="flex items-end justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="font-display text-3xl font-extrabold uppercase leading-none">{rm.title}</h2>
                    <p className="mt-2 line-clamp-2 text-sm text-ink/80">{rm.blurb}</p>
                    <p className="mt-2 text-xs text-ink/80">{TIERS.map((t) => `${TIER_LABEL[t]} ${tiers[t].releasedCount} · ${formatMinutes(tiers[t].knownMinutes)}`).join('   |   ')}</p>
                  </div>
                  <ProgressRing value={stats.percent} label={`${rm.title}, Ultimate progress`} />
                </div>
              </ArtCard>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
