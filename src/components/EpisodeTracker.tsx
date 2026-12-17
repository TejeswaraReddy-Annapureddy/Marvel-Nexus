import { useProgress } from '../context/ProgressContext';
import type { ContentItem } from '../types/content';
import { episodeNumbers, watchedEpisodes } from '../utils/progress';

export function EpisodeTracker({ item }: { item: ContentItem }) {
  const { state, toggleEpisode, setStatus } = useProgress();
  const numbers = episodeNumbers(item);
  const seen = watchedEpisodes(state, item);
  if (!numbers.length) return null;
  return <section aria-labelledby="episodes" className="glass rounded-lg p-5">
    <h2 id="episodes" className="font-display text-3xl font-semibold">Episode progress</h2>
    <p className="mt-2 text-sm text-mute">{seen.length} of {numbers.length} episodes watched. Your planner uses the remaining episodes.</p>
    <progress className="mt-3 w-full accent-crimson" value={seen.length} max={numbers.length} aria-label="Episodes watched" />
    <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
      {numbers.map(n => <button key={n} type="button" aria-pressed={seen.includes(n)} aria-label={`Episode ${n}, ${seen.includes(n) ? 'watched' : 'unwatched'}`} onClick={() => toggleEpisode(item,n)} className={`rounded border px-2 py-3 text-sm ${seen.includes(n) ? 'border-green-600 bg-green-700 text-white' : 'border-edge bg-panel'}`}>{seen.includes(n) ? "✓ " : ""}Ep {n}</button>)}
    </div>
    <div className="mt-4 flex flex-wrap gap-2">
      <button type="button" className="rounded border border-edge px-3 py-2 text-sm" onClick={() => setStatus(item.id,'watched')}>Mark all watched</button>
      <button type="button" className="rounded border border-edge px-3 py-2 text-sm" onClick={() => setStatus(item.id,'unwatched')}>Clear episodes</button>
    </div>
  </section>;
}
