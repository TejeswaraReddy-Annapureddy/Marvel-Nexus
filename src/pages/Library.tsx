import { LayoutGrid, List } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { releaseOrder } from '../algorithms/order';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PosterCard } from '../components/Poster';
import { EmptyState, ItemRow, phaseName, universeName } from '../components/ui';
import { useProgress } from '../context/ProgressContext';
import { CATALOG } from '../data';
import { PHASES, UNIVERSES } from '../data/meta';
import type { CanonClass, ContentType } from '../types/content';
import type { WatchStatus } from '../types/progress';
import { STATUS_LABEL, WATCH_STATUSES, statusOf } from '../utils/progress';

const TYPES: Array<[ContentType, string]> = [['movie', 'Films'], ['season', 'Series'], ['special', 'Specials'], ['short', 'Shorts']];
const CANON: Array<[CanonClass, string]> = [['mcu-canon', 'MCU canon'], ['legacy-universe', 'Legacy universe'], ['alternate-universe', 'Alternate universe'], ['disputed', 'Disputed'], ['non-canon', 'Non-canon']];
const field = 'rounded border border-edge bg-panel px-3 py-2 text-ink';
const label = 'flex flex-col gap-1 text-sm text-mute';

export default function Library() {
  const { state, setManyStatus, reset, exportJson, importJson, persisted } = useProgress();
  const [query, setQuery] = useState('');
  const [universe, setUniverse] = useState('all');
  const [phase, setPhase] = useState('all');
  const [type, setType] = useState('all');
  const [canon, setCanon] = useState('all');
  const [status, setStatus] = useState<'all' | WatchStatus>('all');
  const [year, setYear] = useState('all');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmPhase, setConfirmPhase] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const years = useMemo(() => [...new Set(CATALOG.map((c) => c.releaseYear).filter((y): y is number => y !== null))].sort((a, b) => a - b), []);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return releaseOrder(CATALOG.filter((c) => {
      if (universe !== 'all' && c.universeId !== universe) return false;
      if (phase !== 'all' && c.phaseId !== phase) return false;
      if (type !== 'all' && c.contentType !== type) return false;
      if (canon !== 'all' && c.canon !== canon) return false;
      if (year !== 'all' && String(c.releaseYear) !== year) return false;
      if (status !== 'all' && statusOf(state, c.id) !== status) return false;
      return !q || c.title.toLowerCase().includes(q) || c.characters.some((ch) => ch.toLowerCase().includes(q));
    }));
  }, [query, universe, phase, type, canon, year, status, state]);

  const phaseIds = rows.filter((r) => r.releaseStatus === 'released').map((r) => r.id);
  const clear = () => { setQuery(''); setUniverse('all'); setPhase('all'); setType('all'); setCanon('all'); setYear('all'); setStatus('all'); };

  const download = () => {
    const url = URL.createObjectURL(new Blob([exportJson()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'marvel-nexus-progress.json';
    a.click();
    URL.revokeObjectURL(url);
  };
  const onImport = async (file: File | undefined) => {
    if (!file) return;
    try { importJson(await file.text()); setMessage('Progress imported.'); } catch (e) { setMessage(e instanceof Error ? e.message : 'Import failed.'); }
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="space-y-8">
      <h1 className="font-display text-4xl font-extrabold">Library</h1>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className={label}>Search<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Title or character" className={field} /></label>
        <label className={label}>Universe<select value={universe} onChange={(e) => setUniverse(e.target.value)} className={field}><option value="all">All universes</option>{UNIVERSES.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
        <label className={label}>Phase<select value={phase} onChange={(e) => setPhase(e.target.value)} className={field}><option value="all">All phases</option>{PHASES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label className={label}>Type<select value={type} onChange={(e) => setType(e.target.value)} className={field}><option value="all">All types</option>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <label className={label}>Canon<select value={canon} onChange={(e) => setCanon(e.target.value)} className={field}><option value="all">Any canon status</option>{CANON.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <label className={label}>Release year<select value={year} onChange={(e) => setYear(e.target.value)} className={field}><option value="all">Any year</option>{years.map((y) => <option key={y} value={String(y)}>{y}</option>)}</select></label>
        <label className={label}>Status<select value={status} onChange={(e) => setStatus(e.target.value as 'all' | WatchStatus)} className={field}><option value="all">Any status</option>{WATCH_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select></label>
        <div className="flex items-end gap-2" role="group" aria-label="View">
          <button type="button" aria-pressed={view === 'grid'} onClick={() => setView('grid')} className={`flex items-center gap-2 rounded border px-3 py-2 ${view === 'grid' ? 'border-crimson text-crimson' : 'border-edge text-mute'}`}><LayoutGrid size={16} aria-hidden />Grid</button>
          <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')} className={`flex items-center gap-2 rounded border px-3 py-2 ${view === 'list' ? 'border-crimson text-crimson' : 'border-edge text-mute'}`}><List size={16} aria-hidden />List</button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-mute" role="status">{rows.length} title{rows.length === 1 ? '' : 's'}</p>
        {phase !== 'all' && phaseIds.length > 0 && (
          <button type="button" className="rounded border border-edge px-3 py-1 text-sm" onClick={() => setConfirmPhase(true)}>Mark {phaseName(phase)} titles shown as watched</button>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="space-y-3"><EmptyState title="No titles match" body="Try a different search or clear the filters." /><button type="button" onClick={clear} className="rounded border border-edge px-4 py-2 text-sm">Clear filters</button></div>
      ) : view === 'grid' ? (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">{rows.map((c) => <li key={c.id}><PosterCard item={c} /></li>)}</ul>
      ) : (
        <ul className="divide-y divide-edge rounded-lg border border-edge bg-panel">{rows.map((c) => <ItemRow key={c.id} item={c} note={universeName(c.universeId)} />)}</ul>
      )}

      <section aria-labelledby="data" className="rounded-lg border border-edge bg-panel p-6">
        <h2 id="data" className="font-display text-2xl font-semibold">Your data</h2>
        <p className="mt-1 text-sm text-mute">Progress is stored only in this browser. {persisted ? '' : 'Storage is unavailable here, so progress will be lost on refresh. Export it to keep it.'}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={download} className="rounded border border-edge px-4 py-2">Export JSON</button>
          <button type="button" onClick={() => fileRef.current?.click()} className="rounded border border-edge px-4 py-2">Import JSON</button>
          <input ref={fileRef} type="file" accept="application/json" className="sr-only" tabIndex={-1} aria-label="Import progress file" onChange={(e) => void onImport(e.target.files?.[0])} />
          <button type="button" onClick={() => setConfirmReset(true)} className="rounded border border-crimson px-4 py-2 text-crimson">Reset progress</button>
        </div>
        {message && <p className="mt-3 text-sm" role="status">{message}</p>}
      </section>

      <ConfirmDialog open={confirmReset} title="Reset all progress?" body="This clears every watch status in this browser. Export first if you want a backup." confirmLabel="Reset"
        onCancel={() => setConfirmReset(false)} onConfirm={() => { reset(); setConfirmReset(false); setMessage('Progress reset.'); }} />
      <ConfirmDialog open={confirmPhase} title="Mark these titles as watched?" body={`This marks ${phaseIds.length} released titles currently shown as watched.`} confirmLabel="Mark watched"
        onCancel={() => setConfirmPhase(false)} onConfirm={() => { setManyStatus(phaseIds, 'watched'); setConfirmPhase(false); }} />
    </div>
  );
}
