import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';
import { releaseOrder } from '../algorithms/order';
import { ProgressBar } from '../components/ui';
import { useProgress } from '../context/ProgressContext';
import { CATALOG, CATALOG_BY_ID } from '../data';
import { UNIVERSES } from '../data/meta';
import { ROADMAPS } from '../data/roadmaps';
import { useNow } from '../hooks/useNow';
import { calendarDaysUntil, countdownTo } from '../utils/dates';
import { computeStats, idsWithStatus, recentlyWatched } from '../utils/progress';
import { formatMinutes } from '../utils/time';

const DOOMSDAY = CATALOG_BY_ID.get('avengers-doomsday-2026')!;
const FEATURED = ['doomsday', 'brand-new-day', 'infinity-saga'];
const FEATURED_UNIVERSES = ['mcu', 'fox-xmen', 'defenders', 'spider-verse'];

export default function Home() {
  const reduce = useReducedMotion();
  const now = useNow(1000);
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const { state } = useProgress();
  const cd = countdownTo(DOOMSDAY.releaseDate!, now);
  const stats = computeStats(state, CATALOG);
  const watching = idsWithStatus(state, 'watching', CATALOG);
  const recent = recentlyWatched(state, CATALOG, 5);
  const uk = DOOMSDAY.regionalReleases?.find((r) => r.region === 'GB');
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = releaseOrder(CATALOG.filter((i) => i.releaseStatus !== 'released' && i.releaseDate && i.releaseDate >= today));

  return (
    <div className="space-y-14">
      <motion.section aria-labelledby="hero" initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
        className="rounded-lg border border-edge bg-panel px-6 py-10 sm:px-10">
        <p className="text-sm uppercase tracking-[0.25em] text-crimson">Every Universe. Every Story. One Destination.</p>
        <h1 id="hero" className="mt-3 font-display text-5xl font-extrabold leading-none tracking-tight sm:text-7xl">{DOOMSDAY.title}</h1>
        <p className="mt-6 font-display text-4xl font-extrabold text-crimson sm:text-6xl" aria-live="off">{cd.isPast ? 'Out now' : `${cd.days}d ${cd.hours}h ${cd.minutes}m ${cd.seconds}s`}</p>
        <p className="mt-3 text-sm text-mute">US release {DOOMSDAY.releaseDate}{uk ? `, UK ${uk.date}` : ''}. The countdown runs to the start of the US date in your timezone.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/planner" className="rounded bg-crimson px-5 py-3 font-semibold text-white">Generate watchlist</Link>
          <Link to="/timeline" className="rounded border border-edge px-5 py-3 font-semibold">Explore timeline</Link>
        </div>
      </motion.section>

      <section aria-labelledby="road">
        <div className="mb-4 flex items-end justify-between"><h2 id="road" className="font-display text-3xl font-semibold">Featured roadmaps</h2><Link to="/roadmaps" className="text-sm text-crimson underline">All roadmaps</Link></div>
        <ul className="grid gap-4 md:grid-cols-3">
          {FEATURED.map((id) => { const rm = ROADMAPS.find((r) => r.id === id)!; return (
            <li key={id}><Link to={`/roadmaps/${id}`} className="block h-full rounded-lg border border-edge bg-panel p-5 transition-colors hover:border-crimson">
              <h3 className="font-display text-2xl font-semibold leading-tight">{rm.title}</h3><p className="mt-2 text-sm text-mute">{rm.blurb}</p></Link></li>
          ); })}
        </ul>
      </section>

      <section aria-labelledby="up">
        <h2 id="up" className="mb-4 font-display text-3xl font-semibold">Upcoming releases</h2>
        {upcoming.length === 0 ? <p className="text-mute">No confirmed upcoming releases in the dataset.</p> : (
          <ul className="divide-y divide-edge rounded-lg border border-edge bg-panel">
            {upcoming.map((i) => { const d = calendarDaysUntil(i.releaseDate!, now, tz); return (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <span className="font-semibold">{i.title}</span>
                <span className="text-sm text-mute">{i.releaseDate} · {d === 0 ? 'today' : d === 1 ? 'in 1 day' : `in ${d} days`} · {i.releaseStatus}</span>
              </li>
            ); })}
          </ul>
        )}
      </section>

      <section aria-labelledby="uni">
        <div className="mb-4 flex items-end justify-between"><h2 id="uni" className="font-display text-3xl font-semibold">Explore universes</h2><Link to="/universes" className="text-sm text-crimson underline">All universes</Link></div>
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {FEATURED_UNIVERSES.map((id) => { const u = UNIVERSES.find((x) => x.id === id)!; const s = computeStats(state, CATALOG.filter((i) => i.universeId === id)); return (
            <li key={id}><Link to={`/universes/${id}`} className="block h-full rounded-lg border border-edge bg-panel p-4 transition-colors hover:border-crimson">
              <h3 className="font-semibold leading-tight">{u.name}</h3><div className="mt-3"><ProgressBar value={s.percent} label={`${u.name} completion`} /></div><p className="mt-1 text-xs text-mute">{s.percent}% watched</p></Link></li>
          ); })}
        </ul>
      </section>

      <section aria-labelledby="prog">
        <h2 id="prog" className="font-display text-3xl font-semibold">Your progress</h2>
        <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[['Watched', `${stats.watched} of ${stats.releasedTotal}`], ['Complete', `${stats.percent}%`], ['Time watched', formatMinutes(stats.watchedMinutes)], ['Time remaining', formatMinutes(stats.remainingMinutes)]].map(([k, v]) => (
            <div key={k} className="rounded-lg border border-edge bg-panel p-4"><dt className="text-sm text-mute">{k}</dt><dd className="mt-1 font-display text-2xl font-semibold">{v}</dd></div>
          ))}
        </dl>
        <p className="mt-2 text-sm text-mute">Covers every released title in the dataset. Series runtimes are estimates.</p>
      </section>

      <div className="grid gap-8 md:grid-cols-2">
        <section aria-labelledby="cont">
          <h2 id="cont" className="font-display text-2xl font-semibold">Continue watching</h2>
          {watching.length === 0 ? <p className="mt-3 text-mute">Nothing in progress. Set a title to Watching in the <Link to="/library" className="text-crimson underline">library</Link>.</p> :
            <ul className="mt-3 divide-y divide-edge rounded-lg border border-edge bg-panel">{watching.map((c) => <li key={c.id} className="px-4 py-3">{c.title}</li>)}</ul>}
        </section>
        <section aria-labelledby="rec">
          <h2 id="rec" className="font-display text-2xl font-semibold">Recently watched</h2>
          {recent.length === 0 ? <p className="mt-3 text-mute">No titles marked as watched yet.</p> :
            <ul className="mt-3 divide-y divide-edge rounded-lg border border-edge bg-panel">{recent.map((c) => <li key={c.id} className="px-4 py-3">{c.title}</li>)}</ul>}
        </section>
      </div>
    </div>
  );
}
