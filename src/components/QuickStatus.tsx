import { Bookmark, Check, Play } from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import type { WatchStatus } from '../types/progress';
import { allowedStatus, STATUS_LABEL, statusOf } from '../utils/progress';

const ACTIONS: Array<{ status: WatchStatus; Icon: typeof Check }> = [
  { status: 'watched', Icon: Check },
  { status: 'watching', Icon: Play },
  { status: 'want-to-watch', Icon: Bookmark },
];

/** One-tap watch status. Pressing the active status again clears it. */
export function QuickStatus({ id, title, size = 16 }: { id: string; title: string; size?: number }) {
  const { state, setStatus } = useProgress();
  const current = statusOf(state, id);
  return (
    <div role="group" aria-label={`Quick status for ${title}`} className="flex gap-1">
      {ACTIONS.filter(a=>allowedStatus(id,a.status)).map(({ status, Icon }) => {
        const on = current === status;
        return (
          <button
            key={status}
            type="button"
            aria-pressed={on}
            aria-label={`${STATUS_LABEL[status]}: ${title}`}
            title={STATUS_LABEL[status]}
            onClick={() => setStatus(id, on ? 'unwatched' : status)}
            className={`rounded p-2 ${on ? 'bg-crimson text-white' : 'bg-void/70 text-ink hover:bg-void'}`}
          >
            <Icon size={size} aria-hidden />
          </button>
        );
      })}
    </div>
  );
}

/** Small read-only indicator for lists and timelines. */
export function StatusIndicator({ id }: { id: string }) {
  const { state } = useProgress();
  const s = statusOf(state, id);
  const cls = s === 'watched' ? 'border-crimson bg-crimson text-white' : s === 'watching' ? 'border-crimson text-crimson' : 'border-edge text-mute';
  return (
    <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full border ${cls}`} title={STATUS_LABEL[s]}>
      {s === 'watched' ? <Check size={14} aria-hidden /> : s === 'watching' ? <Play size={12} aria-hidden /> : s === 'want-to-watch' ? <Bookmark size={12} aria-hidden /> : null}
      <span className="sr-only">{STATUS_LABEL[s]}</span>
    </span>
  );
}
