import { useState } from 'react';
import { posterUrl } from '../config/posters';
import type { ContentItem } from '../types/content';
import { StatusSelect, itemMeta } from './ui';

function hash(s: string): number {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

/** Original typographic poster used whenever licensed artwork is unavailable. */
export function PosterFallback({ item }: { item: ContentItem }) {
  const h = hash(item.id);
  const size = item.title.length < 14 ? 'text-3xl' : item.title.length < 28 ? 'text-2xl' : 'text-xl';
  return (
    <div
      role="img"
      aria-label={`${item.title}, no poster available`}
      className={`relative flex aspect-[2/3] flex-col justify-between overflow-hidden rounded-md border border-edge p-3 ${h % 2 === 0 ? 'bg-raised' : 'bg-panel'}`}
    >
      <span className="h-1 bg-crimson" style={{ width: `${30 + (h % 4) * 15}%` }} aria-hidden />
      <span className={`line-clamp-5 font-display font-extrabold uppercase leading-none tracking-tight ${size}`}>{item.title}</span>
      <span className="text-xs uppercase tracking-widest text-mute">{item.releaseYear ?? 'TBA'}</span>
    </div>
  );
}

export function PosterImage({ item }: { item: ContentItem }) {
  const [failed, setFailed] = useState(false);
  const url = posterUrl(item.posterRef);
  if (!url || failed) return <PosterFallback item={item} />;
  return <img src={url} alt={`${item.title} poster`} loading="lazy" onError={() => setFailed(true)} className="aspect-[2/3] w-full rounded-md object-cover" />;
}

export function PosterCard({ item }: { item: ContentItem }) {
  return (
    <article className="flex flex-col gap-2 transition-transform duration-200 hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <PosterImage item={item} />
      <div>
        <h3 className="text-sm font-semibold leading-tight">{item.title}</h3>
        <p className="text-xs text-mute">{itemMeta(item)}</p>
      </div>
      <StatusSelect id={item.id} title={item.title} />
    </article>
  );
}
