import { regionalRelease, regionalCountdown } from '../data/regions';
import { useRegion } from '../hooks/useRegion';
import { RegionSelect } from '../components/RegionSelect';
import { ArrowRight, CalendarDays } from 'lucide-react';
import { EarthLabel } from '../components/EarthLabel';
import { Link } from 'react-router-dom';

import { resolveRoadmap } from '../algorithms/roadmap';
import { ArtCard, ProgressRing } from '../components/Art';
import { PosterCard } from '../components/Poster';
import { EmptyState, ProgressBar } from '../components/ui';
import { useProgress } from '../context/ProgressContext';
import { CATALOG, CATALOG_BY_ID } from '../data';
import { FEATURED_EVENT } from '../data/events';
import { ROADMAP_ART, UNIVERSE_ART } from '../data/art';
import { UNIVERSES } from '../data/meta';
import { ROADMAPS, getRoadmap } from '../data/roadmaps';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useNow } from '../hooks/useNow';

import { computeStats, idsWithStatus } from '../utils/progress';
import { formatMinutes } from '../utils/time';

const FEATURED_TITLE = CATALOG_BY_ID.get(FEATURED_EVENT.contentId)!;
const FEATURED_TITLE_TIERS = resolveRoadmap(getRoadmap(FEATURED_EVENT.roadmapId)!, CATALOG);
const FEATURED = Array.from(new Set([FEATURED_EVENT.roadmapId, 'doomsday', 'infinity-saga', 'complete-mcu'])).slice(0,3);
const FEATURED_UNIVERSES = ['mcu', 'fox-xmen', 'defenders', 'spider-verse'];

function Unit({ value, label }: { value: number; label: string }) {
  return (
    <div className="min-w-0 text-center">
      <div className="font-display text-3xl font-extrabold leading-none tabular sm:text-5xl">{String(value).padStart(2, '0')}</div>
      <div className="mt-1 text-[10px] uppercase tracking-widest text-zinc-300">{label}</div>
    </div>
  );
}

function Countdown({date,zone}:{date:string;zone:string}) {
  const now = useNow(1000);
  const cd = regionalCountdown(date,now,zone);
  if (cd.isPast) return <p className="mt-6 font-semibold">The scheduled release date has arrived. Check local listings.</p>;
  return <div role="timer" aria-label="Time until release" className="mt-6 grid max-w-sm grid-cols-4 divide-x divide-white/20">
    <Unit value={cd.days} label="Days" /><Unit value={cd.hours} label="Hours" />
    <Unit value={cd.minutes} label="Minutes" /><Unit value={cd.seconds} label="Seconds" />
  </div>;
}

export default function Home() {
  useDocumentMeta('Marvel Nexus', `Plan your road to ${FEATURED_TITLE.title}. Track episodes, explore Marvel universes and build a watchlist around your deadline.`);
  const [region, setRegion] = useRegion();
  const release = regionalRelease(FEATURED_TITLE.id, FEATURED_TITLE.releaseDate, region);
  const { state } = useProgress();
  const stats = computeStats(state, CATALOG);
  const eligible = FEATURED_TITLE_TIERS.essential.items.filter(i=>i.releaseStatus==='released');
  const essentials = computeStats(state,eligible);
  const skipped = idsWithStatus(state,'skipped',eligible).length;
  const left = essentials.releasedTotal-essentials.watched-skipped;
  const watching = idsWithStatus(state, 'watching', CATALOG);

  return (
    <div className="space-y-12">
      <section aria-labelledby="hero" className="event-hero relative isolate -mx-5 overflow-hidden sm:mx-0 sm:rounded-xl">
        <div aria-hidden className="event-sky absolute inset-0" />
        <div className="event-shade absolute inset-0" aria-hidden />
        <div className="relative px-5 py-9 sm:px-12 sm:py-14">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em] text-zinc-200">
            <CalendarDays size={16} aria-hidden />{release.date ? new Date(release.date+'T00:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'}) : 'Release date pending'}{release.date && release.label.startsWith('US reference') && ' (US)'}
          </p>
          <h1 id="hero" className="mt-6 font-display font-extrabold uppercase leading-[.94]">
            <span className="block text-[.46em] tracking-[.16em]">{FEATURED_EVENT.heroLine1}</span>
            {FEATURED_EVENT.heroLine2}
          </h1>
          <p className="mt-5 max-w-md text-base text-zinc-200 sm:text-lg">Turn the time you have into a day-by-day Marvel watchlist. Pick up from the last episode you watched.</p>
          {FEATURED_EVENT.countdown && release.date && <Countdown date={release.date} zone={release.zone}/>}
          <div className="mt-5"><RegionSelect region={region} onChange={setRegion}/></div>
          <p className="mt-2 text-xs text-zinc-300">{release.label}{release.date && FEATURED_EVENT.countdown && ` · Midnight in ${release.zone}`}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link to={`/planner?target=${FEATURED_EVENT.roadmapId}`} className="inline-flex items-center gap-3 rounded-md bg-crimson px-5 py-3 font-semibold text-white hover:brightness-110">Build my watchlist <ArrowRight size={17} aria-hidden/></Link>
            <Link to={`/roadmaps/${FEATURED_EVENT.roadmapId}`} className="rounded-md border border-white/40 bg-black/25 px-5 py-3 font-semibold text-white hover:border-white">View roadmap</Link>
          </div>
          <div className="mt-5 max-w-md space-y-2 text-sm text-zinc-100">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <strong>{FEATURED_EVENT.heroLine2} preparation</strong>
              <Link className="essential-link underline underline-offset-4" to={`/roadmaps/${FEATURED_EVENT.roadmapId}?tier=essential`}>Essential roadmap</Link>
            </div>
            <p>{essentials.watched} of {essentials.releasedTotal} essential titles watched</p>
            <ProgressBar value={essentials.percent} label={FEATURED_EVENT.heroLine2+' essential viewing'}/>
            <p>{left} {left===1?'title':'titles'} left &middot; About {formatMinutes(essentials.remainingMinutes)} remaining{skipped>0 && ' / '+skipped+' skipped'}</p>
            {FEATURED_EVENT.roadmapId==='secret-wars' && <p className="text-xs text-zinc-300">Preliminary, spoiler-free recommendations</p>}
          </div>
        </div>
      </section>

      <section aria-labelledby="prog">
        <div className="mb-5 flex items-center justify-between gap-3"><h2 id="prog" className="font-display text-3xl font-semibold">Your progress</h2><Link to="/my-nexus" className="text-sm text-crimson underline">Open My Nexus</Link></div>
        <div className="grid gap-4 md:grid-cols-[auto_1fr]">
          <div className="glass flex items-center gap-5 rounded-lg p-5">
            <ProgressRing value={stats.percent} size={88} label="Overall completion" />
            <div><p className="font-display text-3xl font-semibold">{stats.watched} <span className="text-lg text-mute">of {stats.releasedTotal}</span></p><p className="text-sm text-mute">released titles watched</p></div>
          </div>
          <dl className="grid grid-cols-2 gap-4">
            {[['Time watched', formatMinutes(stats.watchedMinutes)], ['Time remaining', formatMinutes(stats.remainingMinutes)]].map(([k, v]) => (
              <div key={k} className="glass rounded-lg p-5"><dt className="text-sm text-mute">{k}</dt><dd className="mt-1 font-display text-3xl font-semibold">{v}</dd></div>
            ))}
          </dl>
        </div>
        <p className="mt-2 text-sm text-mute">Covers every released title in the library. Series runtimes are estimates.</p>
      </section>

      <section aria-labelledby="cont">
        <h2 id="cont" className="mb-5 font-display text-3xl font-semibold">Continue watching</h2>
        {watching.length === 0 ? (
          <EmptyState title="Nothing in progress" body="Mark a title as Watching in the library and it will show up here." to="/library" action="Browse the library" />
        ) : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">{watching.slice(0, 6).map((c) => <li key={c.id}><PosterCard item={c} /></li>)}</ul>
        )}
      </section>

      <section aria-labelledby="road">
        <div className="mb-5 flex items-end justify-between"><h2 id="road" className="font-display text-3xl font-semibold">Featured roadmaps</h2><Link to="/roadmaps" className="text-sm text-crimson underline">All roadmaps</Link></div>
        <ul className="grid gap-4 md:grid-cols-3">
          {FEATURED.map((id) => { const rm = ROADMAPS.find((r) => r.id === id)!; return (
            <li key={id}><ArtCard to={`/roadmaps/${id}`} artId={ROADMAP_ART[id]}>
              <h3 className="font-display text-3xl font-extrabold uppercase leading-none">{rm.title}</h3>
              <p className="mt-2 line-clamp-2 text-sm text-ink/80">{rm.blurb}</p>
            </ArtCard></li>
          ); })}
        </ul>
      </section>

      <section aria-labelledby="uni">
        <div className="mb-5 flex items-end justify-between"><h2 id="uni" className="font-display text-3xl font-semibold">Explore universes</h2><Link to="/universes" className="text-sm text-crimson underline">All universes</Link></div>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURED_UNIVERSES.map((id) => { const u = UNIVERSES.find((x) => x.id === id)!; const s = computeStats(state, CATALOG.filter((i) => i.universeId === id)); return (
            <li key={id}><ArtCard to={`/universes/${id}`} artId={UNIVERSE_ART[id]} className="min-h-52">
              <EarthLabel id={id}/><h3 className="font-display text-2xl font-extrabold uppercase leading-none">{u.name}</h3>
              <div className="mt-3"><ProgressBar value={s.percent} label={`${u.name} completion`} /></div>
              <p className="mt-1 text-xs text-ink/80">{s.percent}% watched</p>
            </ArtCard></li>
          ); })}
        </ul>
      </section>


    </div>
  );
}
