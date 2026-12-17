import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BackdropImage } from './PosterImage';

/** Card with a TMDB backdrop (when available), a designed fallback and a readable scrim. */
export function ArtCard({ to, artId, children, className = '' }: { to: string; artId: string | undefined; children: ReactNode; className?: string }) {
  return (
    <Link to={to} className={`group relative flex min-h-56 h-full flex-col justify-end overflow-hidden rounded-xl border border-edge/70 bg-panel shadow-sm transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:border-crimson/70 hover:shadow-[0_18px_45px_-30px_rgb(0_0_0/0.8)] motion-reduce:transform-none motion-reduce:transition-none ${className}`}>
      <div className="art-fallback absolute inset-0" aria-hidden />
      {artId && <BackdropImage contentId={artId} className="transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100" />}
      <div className="card-scrim absolute inset-0" aria-hidden />
      <div className="relative p-5 sm:p-6">{children}</div>
    </Link>
  );
}

export function ProgressRing({ value, size = 56, label }: { value: number; size?: number; label: string }) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(var(--nx-edge))" strokeWidth={4} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(var(--nx-crimson))" strokeWidth={4} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} />
      </svg>
      <span className="absolute text-xs font-semibold tabular">{value}%</span>
    </div>
  );
}
