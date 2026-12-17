import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { BackdropImage } from '../components/PosterImage';
import { EmptyState, ItemRow, ProgressBar, runtimeLabel } from '../components/ui';
import { useProgress } from '../context/ProgressContext';
import { CATALOG_BY_ID } from '../data';
import { ROADMAP_ART } from '../data/art';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { TIERS, TIER_LABEL, getRoadmap, type Tier } from '../data/roadmaps';
import { computeStats } from '../utils/progress';
import { copyText, shareText } from '../utils/share';
import { formatMinutes } from '../utils/time';
import { RESOLVED } from './Roadmaps';

export default function RoadmapDetail() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const { state, setManyStatus } = useProgress();
  const [confirm, setConfirm] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const rm = getRoadmap(id);
  useDocumentMeta(rm ? rm.title : 'Roadmap not found', rm ? rm.blurb : 'Marvel Nexus roadmap');
  if (!rm) return <EmptyState title="Roadmap not found" body="That roadmap does not exist." to="/roadmaps" action="All roadmaps" />;

  const requested = params.get('tier');
  const tier: Tier = TIERS.includes(requested as Tier) ? (requested as Tier) : 'recommended';
  const resolved = RESOLVED.get(rm.id)![tier];
  const stats = computeStats(state, resolved.items);
  const target = rm.targetItemId ? CATALOG_BY_ID.get(rm.targetItemId) : undefined;
  const releasedIds = resolved.items.filter((i) => i.releaseStatus === 'released').map((i) => i.id);

  const url = `${window.location.origin}/roadmaps/${rm.id}?tier=${tier}`;
  const text = [
    `${rm.title}: ${TIER_LABEL[tier]} (Marvel Nexus)`,
    ...resolved.items.map((i, n) => `${n + 1}. [ ] ${i.title} (${runtimeLabel(i)})`),
    '',
    url,
    'Unofficial fan-made roadmap. Not affiliated with Marvel or Disney.',
  ].join('\n');

  return (
    <div className="space-y-8">
      <header className="no-print relative -mx-5 overflow-hidden border-y border-edge sm:mx-0 sm:rounded-xl sm:border">
        <div className="art-fallback absolute inset-0" aria-hidden />
        {ROADMAP_ART[rm.id] && <BackdropImage contentId={ROADMAP_ART[rm.id]!} size="w1280" />}
        <div className="hero-scrim absolute inset-0" aria-hidden />
        <div className="relative px-6 pb-8 pt-20 sm:px-10">
          <Link to="/roadmaps" className="text-sm text-crimson underline">All roadmaps</Link>
          <h1 className="mt-2 font-display text-5xl font-extrabold uppercase leading-none sm:text-6xl">{rm.title}</h1>
          <p className="mt-2 max-w-2xl text-ink/80">{rm.blurb}</p>
          {target && target.releaseStatus !== 'released' && (
            <p className="mt-2 text-sm">{target.title} is not released yet{target.releaseDate ? ` (scheduled ${target.releaseDate})` : ''}, so it is not in this list.</p>
          )}
        </div>
      </header>

      <div role="group" aria-label="Roadmap level" className="no-print flex flex-wrap gap-2">
        {TIERS.map((t) => (
          <button key={t} type="button" aria-pressed={tier === t} onClick={() => setParams({ tier: t }, { replace: true })}
            className={`rounded border px-4 py-2 text-sm font-semibold ${tier === t ? 'border-crimson bg-crimson text-white' : 'border-edge text-mute hover:text-ink'}`}>
            {TIER_LABEL[t]}
          </button>
        ))}
      </div>

      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          ['Titles', String(resolved.items.length)],
          ['Total runtime', formatMinutes(resolved.knownMinutes)],
          ['Watched', `${stats.watched} of ${stats.releasedTotal}`],
          ['Remaining', formatMinutes(stats.remainingMinutes)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-lg border border-edge bg-panel p-4">
            <dt className="text-sm text-mute">{k}</dt>
            <dd className="mt-1 font-display text-xl font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      <ProgressBar value={stats.percent} label={`${rm.title} ${TIER_LABEL[tier]} progress`} />
      {resolved.unknownRuntimeCount > 0 && <p className="text-sm text-mute">{resolved.unknownRuntimeCount} title(s) have no runtime on record and are not counted in the totals.</p>}

      <div className="no-print flex flex-wrap gap-3">
        <Link to={`/planner?target=${rm.id}`} className="rounded bg-crimson px-4 py-2 font-semibold text-white">Plan this roadmap</Link>
        <button type="button" className="rounded border border-edge px-4 py-2" onClick={async () => setNote((await copyText(text)) ? 'Copied as plain text.' : 'Copy failed.')}>Copy list</button>
        <button type="button" className="rounded border border-edge px-4 py-2" onClick={async () => { const shared = await shareText(rm.title, text); if(shared !== null) setNote(shared ? 'Shared.' : (await copyText(text)) ? 'Sharing is unavailable here, so the list was copied.' : 'Sharing and copying both failed.'); }}>Share</button>
        <button type="button" className="rounded border border-edge px-4 py-2" onClick={() => window.print()}>Print</button>
        {releasedIds.length > 0 && <button type="button" className="rounded border border-edge px-4 py-2" onClick={() => setConfirm(true)}>Mark level as watched</button>}
      </div>
      {note && <p role="status" className="no-print text-sm">{note}</p>}

      <ol className="divide-y divide-edge rounded-lg border border-edge bg-panel">
        {resolved.items.map((i) => (
          <ItemRow key={i.id} item={i} {...(resolved.requiredIds.has(i.id) ? { tag: 'Required prerequisite' } : {})} {...(i.relevance[rm.id] ? { note: i.relevance[rm.id]!.note } : {})} />
        ))}
      </ol>
      <p className="text-sm text-mute">Order is the recommended viewing order. Scores are editorial and do not confirm what appears in any upcoming film.</p>

      <ConfirmDialog open={confirm} title="Mark this level as watched?" body={`This marks ${releasedIds.length} released titles as watched.`} confirmLabel="Mark watched"
        onCancel={() => setConfirm(false)} onConfirm={() => { setManyStatus(releasedIds, 'watched'); setConfirm(false); }} />
    </div>
  );
}
