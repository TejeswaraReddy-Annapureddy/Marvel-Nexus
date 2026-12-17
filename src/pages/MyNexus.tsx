import { AccountPanel } from '../components/AccountPanel';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCollection } from '../components/BadgeCollection';
import { Bookmark } from 'lucide-react';
import { PosterCard } from '../components/Poster';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/ui';
import { useProgress } from '../context/ProgressContext';
import { CATALOG } from '../data';
import { UNIVERSES } from '../data/meta';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { achievements } from '../utils/achievements';
import { computeStats, episodeNumbers, watchedEpisodes, idsWithStatus, recentlyWatched, parseProgress } from '../utils/progress';
import { formatMinutes } from '../utils/time';
import type { ContentItem } from '../types/content';

const button = 'rounded-lg border border-edge px-4 py-2 text-sm font-semibold hover:border-crimson';
function Bar({ value, label }: { value: number; label: string }) {
  return <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} className="h-2 overflow-hidden rounded-full bg-raised"><div className="h-full rounded-full bg-green-600" style={{width: `${value}%`}} /></div>;
}
function Shelf({ title, items }: { title: string; items: ContentItem[] }) {
  const [all, setAll] = useState(false);
  return <section className="space-y-4"><div className="flex items-center justify-between gap-3"><h2 className="font-display text-3xl font-semibold">{title} <span className="text-lg text-mute">{items.length}</span></h2>{items.length > 6 && <button className={button} onClick={() => setAll(v => !v)}>{all ? 'Show less' : 'Show all'}</button>}</div>{items.length ? <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">{(all ? items : items.slice(0,6)).map(i => <li key={i.id}><PosterCard item={i}/></li>)}</ul> : <EmptyState title="Nothing here yet" body="Update your watch status in the library to fill this shelf." to="/library" action="Explore library"/>}</section>;
}
export default function MyNexus() {
  useDocumentMeta('My Nexus', 'Your personal Marvel watch history, achievements and progress.');
  const { state, exportJson, importJson, reset, persisted, cloudStatus, cloudAvailable, mergeGuest, syncNow, hasGuest, saved, savePlan, conflict, resolve } = useProgress();
  const stats = computeStats(state, CATALOG);
  const badges = achievements(state, CATALOG);
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const episodeTotal = CATALOG.reduce((n,i) => n + episodeNumbers(i).length,0);
  const episodeSeen = CATALOG.reduce((n,i) => n + watchedEpisodes(state,i).length,0);
  const sorted = (items: ContentItem[]) => [...items].sort((a,b) => (state.entries[b.id]?.updatedAt ?? '').localeCompare(state.entries[a.id]?.updatedAt ?? ''));
  const download = () => { const url = URL.createObjectURL(new Blob([exportJson()], {type:'application/json'})); const a = document.createElement('a'); a.href=url; a.download='marvel-nexus-progress.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url),1000); };
  return <div className="space-y-10">
    <header className="glass rounded-xl p-6 sm:p-9"><p className="text-xs font-semibold uppercase tracking-widest text-crimson">Your Marvel journey</p><h1 className="mt-2 font-display text-5xl font-extrabold uppercase sm:text-7xl">My Nexus</h1><p className="mt-2 text-mute">Every story you watch brings your multiverse together.</p><p className="mt-3 text-sm text-mute">{cloudStatus} · {persisted ? 'Saved in this browser' : 'Storage unavailable; export your progress'}</p><div className="mt-5 flex flex-wrap gap-3"><Link to="/library" className="rounded-lg bg-crimson px-5 py-3 font-semibold text-white">Explore library</Link><Link to="/planner" className={button}>Build a watch plan</Link></div></header>
    <AccountPanel />
    {conflict && <section role="alert" className="glass space-y-3 rounded-xl p-5">
      <h2 className="font-semibold">Conflicting changes to {conflict.conflicts.join(', ')}</h2>
      <p>Review or export both versions before choosing. Reset and import affect the entire history. Other independent changes will merge automatically.</p>
      <details><summary>Compare versions</summary><pre className="max-h-72 overflow-auto text-xs">{JSON.stringify({browser:conflict.original.local,cloud:conflict.reply.data},null,2)}</pre></details>
      {(['local','cloud'] as const).map(choice=><button key={choice} className={button} onClick={()=>{if(window.confirm(`Keep the ${choice} version of all listed conflicts? This replaces the other version.`)) resolve?.(choice);}}>Keep {choice} changes</button>)}
    </section>}
    {cloudAvailable && cloudStatus !== 'Guest mode' && <section className="glass rounded-xl p-5 space-y-3"><h2 className="font-semibold">Cloud progress and plan</h2><p role="status">{cloudStatus}</p><button className={button} onClick={syncNow}>Sync now</button>{hasGuest && <button className={button} onClick={()=>{if(window.confirm('Merge guest history into this account? Newer title progress wins. Guest data remains on this browser.')) mergeGuest();}}>Merge guest progress</button>}</section>}
    <section aria-label="Personal statistics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[['Titles watched',`${stats.watched} / ${stats.releasedTotal}`],['Watch time',formatMinutes(stats.watchedMinutes)],['Time remaining',formatMinutes(stats.remainingMinutes)],['Episodes watched',`${episodeSeen} / ${episodeTotal}`]].map(([label,value]) => <div key={label} className="glass rounded-xl p-4"><p className="text-sm text-mute">{label}</p><p className="mt-2 font-display text-3xl font-semibold">{value}</p></div>)}</section>
    <div className="glass rounded-xl p-5"><div className="mb-3 flex justify-between"><h2 className="font-semibold">Overall catalog completion</h2><span className="text-green-500">{stats.percent}%</span></div><Bar value={stats.percent} label="Overall completion"/><p className="mt-3 text-xs text-mute">Released titles only. Runtimes are estimates where marked; remaining time excludes skipped titles and unknown runtimes.</p></div>
    <Shelf title="Continue watching" items={sorted(idsWithStatus(state,'watching',CATALOG))}/>
    <Shelf title="Want to watch" items={sorted(idsWithStatus(state,'want-to-watch',CATALOG))}/>
    <section className="glass flex flex-wrap items-center justify-between gap-4 rounded-xl p-5"><div><h2 className="flex items-center gap-2 font-display text-3xl"><Bookmark size={22}/> Saved watch plan</h2><p className="mt-1 text-mute">{saved?.title ?? 'No saved plan yet.'}</p></div><Link className={button} to={saved ? '/planner?saved=1' : '/planner'}>{saved ? 'Open saved plan' : 'Create plan'}</Link>{saved && <button className={button} onClick={async()=>{if(window.confirm(cloudAvailable ? 'Delete the saved plan here and from your account?' : 'Delete the saved plan from this browser?') && !await savePlan(null)) window.alert('Plan deletion failed. Check storage and retry.');}}>Delete saved plan</button>}</section>
    <section className="space-y-4"><h2 className="font-display text-3xl font-semibold">Universe progress</h2><div className="grid gap-3 sm:grid-cols-2">{UNIVERSES.map(u => ({u,s:computeStats(state,CATALOG.filter(i => i.universeId===u.id))})).filter(({s}) => s.releasedTotal>0).map(({u,s}) => <Link key={u.id} to={`/universes/${u.id}`} className="glass space-y-3 rounded-lg p-4 hover:border-crimson"><div className="flex justify-between gap-3"><strong>{u.name}</strong><span className="shrink-0 text-sm text-mute">{s.watched}/{s.releasedTotal}</span></div><Bar value={s.percent} label={u.name}/></Link>)}</div></section>
    <BadgeCollection badges={badges} />
    <Shelf title="Watch history" items={recentlyWatched(state,CATALOG,CATALOG.length)}/>
    <section className="glass space-y-4 rounded-xl p-5"><h2 className="font-display text-3xl">Your data</h2><p className="text-sm text-mute">{cloudAvailable ? 'Guest progress is stored locally. Signed-in progress is synchronized when connected. Export a backup before changing browsers. Import replaces known watch progress, not saved plans. Guest plans stay in this browser. Account plans sync separately.' : 'Guest progress and signed-in browser copies are stored locally and remain separate. Export a backup before changing browsers. Import replaces known watch progress, not saved plans. Cloud sync, cloud export and account deletion are unavailable until the database migrations are installed.'}</p><div className="flex flex-wrap gap-3"><button className={button} onClick={download}>Export progress</button><button className={button} onClick={() => file.current?.click()}>Import progress</button><button className={button+' text-crimson'} onClick={()=>setConfirmReset(true)}>Reset progress</button><input ref={file} type="file" accept="application/json,.json" className="sr-only" aria-label="Import progress" onChange={async e => {const f=e.target.files?.[0]; e.target.value=''; if(!f)return; try {const raw=await f.text(); parseProgress(raw); setPending(raw);}catch(err){setMessage(err instanceof Error?err.message:'Import failed');}}}/></div>{message && <p role="status" className="text-sm">{message}</p>}</section>
    <ConfirmDialog open={pending!==null} title="Replace watch progress?" body="This replaces current watch history. Export a backup first if needed." confirmLabel="Import" onCancel={()=>setPending(null)} onConfirm={()=>{if(pending!==null){try{importJson(pending);setMessage('Import requested. Check the storage status above.');}catch{setMessage('Import failed.');}}setPending(null);}}/>
    <ConfirmDialog open={confirmReset} title="Reset watch progress?" body="This clears all watch statuses and episode selections. Saved plans are not removed." confirmLabel="Reset" onCancel={()=>setConfirmReset(false)} onConfirm={()=>{reset();setConfirmReset(false);setMessage(cloudAvailable ? 'Reset requested. Check sync status.' : 'Progress reset in this browser copy.');}}/>
  </div>;
}
