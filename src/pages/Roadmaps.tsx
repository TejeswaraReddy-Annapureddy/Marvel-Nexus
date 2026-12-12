import { Link } from 'react-router-dom';
import { resolveRoadmap } from '../algorithms/roadmap';
import { ProgressBar } from '../components/ui';
import { useProgress } from '../context/ProgressContext';
import { CATALOG } from '../data';
import { ROADMAPS, TIERS, TIER_LABEL } from '../data/roadmaps';
import { computeStats } from '../utils/progress';
import { formatMinutes } from '../utils/time';

export const RESOLVED = new Map(ROADMAPS.map((r) => [r.id, resolveRoadmap(r, CATALOG)]));

export default function Roadmaps() {
  const { state } = useProgress();
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-4xl font-extrabold">Roadmaps</h1>
        <p className="mt-1 text-mute">Each roadmap has Essential, Recommended and Ultimate levels. Every level includes the one before it.</p>
      </div>
      <ul className="grid gap-4 md:grid-cols-2">
        {ROADMAPS.map((rm) => {
          const tiers = RESOLVED.get(rm.id)!;
          const stats = computeStats(state, tiers.ultimate.items);
          return (
            <li key={rm.id}>
              <Link to={`/roadmaps/${rm.id}`} className="block h-full rounded-lg border border-edge bg-panel p-5 transition-colors hover:border-crimson">
                <h2 className="font-display text-2xl font-semibold leading-tight">{rm.title}</h2>
                <p className="mt-1 text-sm text-mute">{rm.blurb}</p>
                <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
                  {TIERS.map((t) => (
                    <div key={t}>
                      <dt className="text-mute">{TIER_LABEL[t]}</dt>
                      <dd className="font-semibold">{tiers[t].releasedCount} titles</dd>
                      <dd className="text-mute">{formatMinutes(tiers[t].knownMinutes)}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-4"><ProgressBar value={stats.percent} label={`${rm.title}, Ultimate progress`} /></div>
                <p className="mt-1 text-xs text-mute">Ultimate progress: {stats.watched} of {stats.releasedTotal} watched</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
