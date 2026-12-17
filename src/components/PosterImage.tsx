
import { useState } from 'react';
import { useTitleMeta } from '../context/TmdbContext';
import { useInView } from '../hooks/useInView';
import { imageUrl } from '../services/tmdb';
import type { ContentItem } from '../types/content';

function hash(s: string): number {
  let h = 0;

  for (const c of s) {
    h = (h * 31 + c.charCodeAt(0)) >>> 0;
  }

  return h;
}

/** Typographic fallback when poster artwork is unavailable. */
export function PosterFallback({
  item,
}: {
  item: ContentItem;
}) {
  const h = hash(item.id);

  const size =
    item.title.length < 14
      ? 'text-2xl'
      : item.title.length < 28
        ? 'text-xl'
        : 'text-lg';

  return (
    <div
      role="img"
      aria-label={`${item.title}, no poster available`}
      className="art-fallback flex h-full w-full flex-col justify-between border border-edge p-3"
    >
      <span
        className="h-1 bg-crimson"
        style={{ width: `${30 + (h % 4) * 15}%` }}
        aria-hidden
      />

      <span
        className={`line-clamp-5 font-display font-extrabold uppercase leading-none tracking-tight ${size}`}
      >
        {item.title}
      </span>

      <span className="text-xs uppercase tracking-widest text-mute">
        {item.releaseYear ?? 'TBA'}
      </span>
    </div>
  );
}

function PosterArtwork({
  item,
  path,
  sizes,
}: {
  item: ContentItem;
  path: string;
  sizes: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  if (failed) {
    return <PosterFallback item={item} />;
  }

  return (
    <>
      {!loaded && (
        <div
          className="skeleton absolute inset-0"
          aria-hidden
        />
      )}

      <img
        src={imageUrl(path, 'w342')}
        srcSet={`${imageUrl(path, 'w185')} 185w, ${imageUrl(path, 'w342')} 342w, ${imageUrl(path, 'w500')} 500w`}
        sizes={sizes}
        width={342}
        height={513}
        alt={`${item.title} poster`}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover transition-opacity duration-500 motion-reduce:transition-none ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </>
  );
}

/** Lazy TMDB poster with isolated image loading state. */
export function PosterImage({
  item,
  sizes = '(min-width: 1024px) 18vw, (min-width: 640px) 30vw, 45vw',
}: {
  item: ContentItem;
  sizes?: string;
}) {
  const [ref, seen] = useInView<HTMLDivElement>();

  const { meta, loading } = useTitleMeta(item.id, seen);

  const path = meta?.posterPath;

  return (
    <div
      ref={ref}
      className="relative aspect-[2/3] w-full overflow-hidden rounded-md bg-raised"
    >
      {path ? (
        <PosterArtwork
          key={`${item.id}:${path}`}
          item={item}
          path={path}
          sizes={sizes}
        />
      ) : loading ? (
        <div
          className="skeleton absolute inset-0"
          aria-hidden
        />
      ) : (
        <PosterFallback item={item} />
      )}
    </div>
  );
}

function BackdropArtwork({
  path,
  size,
}: {
  path: string;
  size: 'w780' | 'w1280';
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  if (failed) return null;

  return (
    <img
      src={imageUrl(path, size)}
      alt=""
      loading="lazy"
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      className={`h-full w-full object-cover transition-opacity duration-700 motion-reduce:transition-none ${
        loaded ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
}

/** Wide artwork for heroes and universe cards. */
export function BackdropImage({
  contentId,
  size = 'w780',
  className = '',
}: {
  contentId: string;
  size?: 'w780' | 'w1280';
  className?: string;
}) {
  const [ref, seen] = useInView<HTMLDivElement>('200px');

  const { meta } = useTitleMeta(contentId, seen);

  const path = meta?.backdropPath;

  return (
    <div
      ref={ref}
      className={`absolute inset-0 ${className}`}
      aria-hidden
    >
      {path && (
        <BackdropArtwork
          key={`${contentId}:${size}:${path}`}
          path={path}
          size={size}
        />
      )}
    </div>
  );
}
