import { Link } from 'react-router-dom';
import { useProgress } from '../context/ProgressContext';
import type { ContentItem } from '../types/content';
import { statusOf } from '../utils/progress';
import { PosterImage } from './PosterImage';
import { QuickStatus } from './QuickStatus';
import { itemMeta } from './ui';

export { PosterFallback } from './PosterImage';

export function PosterCard({ item }: { item: ContentItem }) {
  const { state } = useProgress();
  const watched = statusOf(state, item.id) === 'watched';
  return (
    <article className="group">
      <div className="relative">
        <Link to={`/title/${item.id}`} aria-label={`${item.title}, details`} className="block rounded-md shadow-sm transition duration-300 group-hover:-translate-y-0.5 group-hover:shadow-[0_14px_34px_-22px_rgb(0_0_0/0.9)] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0">
          <PosterImage item={item} />
        </Link>
        {watched && <span className="pointer-events-none absolute left-2 top-2 rounded bg-crimson px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white">Watched</span>}
        <div className="absolute inset-x-0 bottom-0 flex justify-center p-2 opacity-100 transition-opacity md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
          <div className="glass rounded-md p-1"><QuickStatus id={item.id} title={item.title} /></div>
        </div>
      </div>
      <h3 className="mt-2 text-sm font-semibold leading-tight">{item.title}</h3>
      <p className="text-xs text-mute">{itemMeta(item)}</p>
    </article>
  );
}
