import { useEffect, useRef, useState } from 'react';
import { LockKeyhole, Sparkles } from 'lucide-react';
import type { Achievement } from '../utils/achievements';
import { badgeArt, badgeFile } from '../utils/badgeArt';
import { ProgressBar } from './ui';

function Celebration({badge,close}:{badge:Achievement;close:()=>void}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [file,setFile] = useState<File>();
  const [message,setMessage] = useState('');
  useEffect(()=>{
    ref.current?.showModal();
    let active = true;
    badgeFile(badge.id,badge.title).then(f=>{if(active) setFile(f);})
      .catch(()=>setMessage('Image unavailable. Try opening this badge in another browser.'));
    return ()=>{ active = false; };
  },[badge.id,badge.title]);

  function download() {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  async function share() {
    if (!file) return;
    try {
      if (navigator.share && navigator.canShare?.({files:[file]})) {
        await navigator.share({files:[file],title:badge.title});
        return;
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
    }
    setMessage('Image sharing is unavailable here. Use the downloaded card to share.');
    download();
  }
  return <dialog ref={ref} aria-labelledby="badge-title" onClose={close}
    className="m-auto w-[min(92vw,27rem)] rounded-2xl border border-edge bg-panel p-6 text-center text-ink backdrop:bg-black/80">
    <button className="float-right text-sm underline" onClick={()=>ref.current?.close()}>Close</button>
    <p className="clear-both text-sm font-bold uppercase tracking-widest text-crimson">Achievement unlocked</p>
    <img className="medal-reveal mx-auto my-6" src={badgeArt(badge.id,true)} alt="" width="176" height="176"/>
    <h3 id="badge-title" className="font-display text-4xl font-bold">{badge.title}</h3>
    <p className="mt-3 text-sm text-mute">Your image includes only the medal, achievement name and Marvel Nexus branding.</p>
    <div className="mt-6 flex flex-wrap justify-center gap-2">
      <button disabled={!file} className="rounded bg-crimson px-4 py-3 font-semibold text-white" onClick={share}>Share image</button>
      <button disabled={!file} className="rounded border border-edge px-4 py-3" onClick={download}>Download image</button>
    </div>
    <p role="status" className="mt-2 text-sm">{message}</p>
  </dialog>;
}

export function BadgeCollection({badges}:{badges:Achievement[]}) {
  const [remaining,setRemaining] = useState(false);
  const [selected,setSelected] = useState('');
  const earned = badges.filter(b=>b.unlocked);
  const badge = earned.find(b=>b.id===selected);
  return <section className="space-y-4" aria-labelledby="achievements">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h2 id="achievements" className="font-display text-3xl font-semibold">Achievements</h2>
        <p className="text-sm text-mute" role="status">{earned.length} of {badges.length} unlocked · Select an earned medal to celebrate and share.</p></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={remaining} onChange={e=>setRemaining(e.target.checked)}/> Show remaining only</label>
    </div>
    {remaining && earned.length===badges.length && <p role="status">All achievements unlocked.</p>}
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {badges.filter(b=>!remaining || !b.unlocked).map(b=>
        <article key={b.id} className="glass flex flex-col justify-between gap-4 rounded-xl p-4">
          <div className="flex items-center gap-4">
            <img src={badgeArt(b.id,b.unlocked)} className={b.unlocked?'medal-reveal':'opacity-70'} alt="" width="76" height="76"/>
            <div><h3 className="font-display text-xl font-semibold">{b.title}</h3><p className="text-sm text-mute">{b.description}</p></div>
          </div>
          <div>
            <ProgressBar value={Math.round(b.current/b.total*100)} label={b.title}/>
            <div className="mt-1 flex min-h-10 items-center justify-between text-sm">
              {b.unlocked ? <button className="flex items-center gap-2 font-semibold text-crimson" aria-label={'Celebrate and share '+b.title} onClick={()=>setSelected(b.id)}><Sparkles size={16}/>Celebrate &amp; share</button>
                : <span className="flex items-center gap-2 text-mute"><LockKeyhole size={14}/>Locked</span>}
              <span>{b.current} / {b.total}</span>
            </div>
          </div>
        </article>)}
    </div>
    {badge && <Celebration badge={badge} close={()=>setSelected('')}/>}
  </section>;
}
