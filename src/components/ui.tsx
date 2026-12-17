import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { itemMinutes } from '../algorithms/packer';
import { useProgress } from '../context/ProgressContext';
import { PHASES, UNIVERSES } from '../data/meta';
import type { ContentItem, ContentType } from '../types/content';
import type { WatchStatus } from '../types/progress';
import { allowedStatus, STATUS_LABEL, WATCH_STATUSES, statusOf } from '../utils/progress';
import { formatMinutes } from '../utils/time';
import { PosterImage } from './PosterImage';

export const universeName = (id: string): string => UNIVERSES.find((u) => u.id === id)?.name ?? id;
export const phaseName = (id: string | null): string | null => PHASES.find((p) => p.id === id)?.name ?? null;
const TYPE_LABEL: Record<ContentType, string> = { movie: 'Film', season: 'Series', special: 'Special', short: 'Short' };

export function runtimeLabel(it: ContentItem): string {
  const m = itemMinutes(it);
  if (m === null) return 'Runtime unknown';
  return `${it.runtimeConfidence === 'estimated' ? '≈' : ''}${formatMinutes(m)}`;
}

/** One-line spoiler-free summary: year, type, runtime and data flags. */
export function itemMeta(it: ContentItem, dateLabel = String(it.releaseYear ?? 'TBA')): string {
  const parts = [dateLabel, TYPE_LABEL[it.contentType], runtimeLabel(it)];
  if (it.releaseStatus !== 'released') parts.push(it.releaseStatus === 'unknown' ? 'status unconfirmed' : it.releaseStatus);
  return parts.join(' · ');
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} className="h-2 w-full overflow-hidden rounded bg-raised">
      <div className="h-full bg-crimson transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${value}%` }} />
    </div>
  );
}

export function StatusSelect({ id, title }: { id: string; title: string }) {
  const { state, setStatus } = useProgress();
  return (
    <label className="block text-sm">
      <span className="sr-only">Watch status for {title}</span>
      <select
        value={statusOf(state, id)}
        onChange={(e) => setStatus(id, e.target.value as WatchStatus)}
        className="w-full rounded border border-edge bg-panel px-2 py-1.5 text-ink"
      >
        {WATCH_STATUSES.filter(s=>allowedStatus(id,s)).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
      </select>
    </label>
  );
}

export function ItemRow({ item, tag, note }: { item: ContentItem; tag?: string; note?: string }) {
  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3">
      <div className="w-12 shrink-0"><PosterImage item={item} sizes="48px" /></div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          <Link to={`/title/${item.id}`} className="hover:text-crimson">{item.title}</Link>
          {tag && <span className="ml-2 rounded border border-crimson px-1.5 py-0.5 align-middle text-xs font-normal text-crimson">{tag}</span>}
        </p>
        <p className="text-sm text-mute">{itemMeta(item)}</p>
        {note && <p className="text-sm text-mute">{note}</p>}
      </div>
      <div className="w-40"><StatusSelect id={item.id} title={item.title} /></div>
    </li>
  );
}

export function EmptyState({ title, body, to, action }: { title: string; body: string; to?: string; action?: string }) {
  return (
    <div className="rounded-lg border border-dashed border-edge bg-panel p-8 text-center">
      <p className="font-display text-2xl font-semibold">{title}</p>
      <p className="mt-1 text-mute">{body}</p>
      {to && action && <Link to={to} className="mt-4 inline-block rounded bg-crimson px-4 py-2 font-semibold text-white">{action}</Link>}
    </div>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-lg border border-edge bg-panel ${className}`}>{children}</div>;
}
