import { useEffect, useId, useRef } from 'react';

interface Props {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Native <dialog>: focus trap, Esc to close and backdrop come from the browser. */
export function ConfirmDialog({ open, title, body, confirmLabel, onConfirm, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      className="w-[min(92vw,26rem)] rounded-lg border border-edge bg-panel p-6 text-ink backdrop:bg-black/70"
    >
      <h2 id={titleId} className="font-display text-2xl font-semibold">{title}</h2>
      <p className="mt-2 text-mute">{body}</p>
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" onClick={onCancel} className="rounded border border-edge px-4 py-2">Cancel</button>
        <button type="button" onClick={onConfirm} className="rounded bg-crimson px-4 py-2 font-semibold text-white">{confirmLabel}</button>
      </div>
    </dialog>
  );
}
