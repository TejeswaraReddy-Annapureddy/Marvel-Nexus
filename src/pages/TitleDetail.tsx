import { EarthLabel } from '../components/EarthLabel';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { itemMinutes } from '../algorithms/packer';
import { priorityFromScore } from '../algorithms/planner';
import { BackdropImage, PosterImage } from '../components/PosterImage';
import { EpisodeTracker } from '../components/EpisodeTracker';
import { QuickStatus } from '../components/QuickStatus';
import { EmptyState, StatusSelect, phaseName, runtimeLabel, universeName } from '../components/ui';
import { useTitleMeta } from '../context/TmdbContext';
import { CATALOG_BY_ID } from '../data';
import { SAGAS } from '../data/meta';
import { ROADMAPS } from '../data/roadmaps';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { loadDetail } from '../services/tmdb';
import type { TitleMeta } from '../types/tmdb';
import { formatMinutes } from '../utils/time';

export default function TitleDetail() {
  const { id = '' } = useParams();
  const item = CATALOG_BY_ID.get(id);
  useDocumentMeta(item ? item.title : 'Title not found', item ? `${item.title}: runtime, release date, universe, roadmap priority and watch status on Marvel Nexus.` : 'This title does not exist in Marvel Nexus.');
  const { meta } = useTitleMeta(id, true);
  const [detail, setDetail] = useState<TitleMeta | null>(null);
  const [showSynopsis, setShowSynopsis] = useState(false);

  useEffect(() => {
    let live = true;
    setDetail(null);
    setShowSynopsis(false);
    void loadDetail(id).then((d) => { if (live) setDetail(d); });
    return () => { live = false; };
  }, [id]);

  if (!item) return <EmptyState title="Title not found" body="That title does not exist in the library." to="/library" action="Back to the library" />;

  const curated = itemMinutes(item);
  const tmdbRuntime = detail?.runtimeMinutes ?? meta?.runtimeMinutes ?? null;
  const overview = detail?.overview ?? meta?.overview ?? null;
  const cast = detail?.cast ?? [];
  const saga = SAGAS.find((s) => s.id === item.sagaId)?.name;
  const scored = ROADMAPS.filter((r) => item.relevance[r.id]).map((r) => ({ r, rel: item.relevance[r.id]! }));
  const differs = curated !== null && tmdbRuntime !== null && Math.abs(curated - tmdbRuntime) > 3;
  const titleOf = (x: string) => CATALOG_BY_ID.get(x)?.title ?? x;

  return (
    <article className="space-y-10">
      <header className="relative -mx-5 overflow-hidden border-y border-edge sm:mx-0 sm:rounded-xl sm:border">
        <div className="art-fallback absolute inset-0" aria-hidden />
        <BackdropImage contentId={item.id} size="w1280" />
        <div className="hero-scrim absolute inset-0" aria-hidden />
        <div className="relative grid gap-6 px-6 pb-8 pt-16 sm:grid-cols-[11rem_1fr] sm:px-10 sm:pt-24">
          <div className="w-36 sm:w-44"><PosterImage item={item} sizes="176px" /></div>
          <div className="flex flex-col justify-end">
            <Link to="/library" className="text-sm text-crimson underline">Library</Link>
            <h1 className="mt-1 font-display text-4xl font-extrabold uppercase leading-none sm:text-6xl">{item.title}</h1>
            <p className="mt-2 text-sm text-ink/80">
              {[item.releaseYear ?? 'TBA', item.contentType === 'season' ? 'Series' : item.contentType === 'movie' ? 'Film' : item.contentType === 'short' ? 'Short film' : 'Special', runtimeLabel(item), phaseName(item.phaseId), saga].filter(Boolean).join(' · ')}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <QuickStatus id={item.id} title={item.title} size={18} />
              <div className="w-44"><StatusSelect id={item.id} title={item.title} /></div>
            </div>
          </div>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-8">
          <EpisodeTracker item={item} />
          <section aria-labelledby="syn">
            <h2 id="syn" className="font-display text-3xl font-semibold">Synopsis</h2>
            <p className="mt-2 text-mute">{item.synopsis || 'No curated synopsis yet.'}</p>
            {overview && (showSynopsis ? (
              <div className="mt-3"><p>{overview}</p><p className="mt-1 text-xs text-mute">Synopsis provided by TMDB.</p></div>
            ) : (
              <button type="button" onClick={() => setShowSynopsis(true)} className="mt-3 rounded border border-edge px-4 py-2 text-sm">Show TMDB synopsis (may contain spoilers)</button>
            ))}
          </section>

          <section aria-labelledby="road">
            <h2 id="road" className="font-display text-3xl font-semibold">Where it fits</h2>
            {scored.length === 0 ? <p className="mt-2 text-mute">This title is not scored for any roadmap.</p> : (
              <ul className="mt-3 divide-y divide-edge rounded-lg border border-edge bg-panel">
                {scored.map(({ r, rel }) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <div><Link to={`/roadmaps/${r.id}`} className="font-semibold hover:text-crimson">{r.title}</Link><p className="text-sm text-mute">{rel.note}</p></div>
                    <span className="rounded border border-edge px-2 py-0.5 text-xs capitalize">{priorityFromScore(rel.score)} · editorial {rel.score}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-xs text-mute">Priorities are editorial recommendations, not facts about any film.</p>
          </section>

          {(item.prerequisiteIds.length > 0 || (item.softPrerequisiteIds?.length ?? 0) > 0) && (
            <section aria-labelledby="pre">
              <h2 id="pre" className="font-display text-3xl font-semibold">Before you watch</h2>
              {item.prerequisiteIds.length > 0 && <p className="mt-2"><span className="font-semibold">Required: </span>{item.prerequisiteIds.map((p, i) => <span key={p}>{i > 0 && ', '}<Link to={`/title/${p}`} className="text-crimson underline">{titleOf(p)}</Link></span>)}</p>}
              {(item.softPrerequisiteIds?.length ?? 0) > 0 && <p className="mt-2"><span className="font-semibold">Recommended background: </span>{item.softPrerequisiteIds!.map((p, i) => <span key={p}>{i > 0 && ', '}<Link to={`/title/${p}`} className="text-crimson underline">{titleOf(p)}</Link></span>)}</p>}
            </section>
          )}

          {cast.length > 0 && (
            <section aria-labelledby="cast">
              <h2 id="cast" className="font-display text-3xl font-semibold">Top-billed cast</h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">{cast.map((c) => <li key={c.name + c.character} className="glass rounded-lg px-4 py-2"><span className="font-semibold">{c.name}</span>{c.character && <span className="block text-sm text-mute">{c.character}</span>}</li>)}</ul>
              <p className="mt-2 text-xs text-mute">Cast data provided by TMDB.</p>
            </section>
          )}
        </div>

        <aside aria-labelledby="facts" className="glass h-fit space-y-3 rounded-lg p-5 text-sm">
          <h2 id="facts" className="font-display text-2xl font-semibold">Facts and sources</h2>
          <dl className="space-y-2">
            <div><dt className="text-mute">Universe</dt><dd><Link to={`/universes/${item.universeId}`} className="text-crimson underline">{universeName(item.universeId)}</Link>{["raimi-spider-man","amazing-spider-man"].includes(item.universeId) && <EarthLabel id={item.universeId}/>}</dd></div>
            <div><dt className="text-mute">Release date</dt><dd>{item.releaseDate ?? 'Unknown'} ({item.releaseStatus}){item.lastVerified ? `, checked ${item.lastVerified}` : ', not independently checked'}</dd></div>
            <div><dt className="text-mute">Runtime (curated)</dt><dd>{curated === null ? 'Unknown' : `${item.runtimeConfidence === 'estimated' ? '≈' : ''}${formatMinutes(curated)} (${item.runtimeConfidence})`}</dd></div>
            <div><dt className="text-mute">Runtime (TMDB)</dt><dd>{tmdbRuntime === null ? 'Not available' : formatMinutes(tmdbRuntime)}{differs ? '. Differs from the curated runtime, which the planner keeps using.' : ''}</dd></div>
            <div><dt className="text-mute">Canon</dt><dd className="capitalize">{item.canon.replace('-', ' ')}</dd></div>
          </dl>
          <p className="text-xs text-mute">Curated data and editorial scores come from Marvel Nexus. Artwork, synopses and cast come from TMDB and never replace curated runtimes, chronology or scores.</p>
          <ul className="list-disc pl-4 text-xs text-mute">{item.sources.map((s, i) => <li key={i}>{s.url ? <a href={s.url} target="_blank" rel="noreferrer" className="underline">{s.label}</a> : s.label}</li>)}</ul>
        </aside>
      </div>
    </article>
  );
}
