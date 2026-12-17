import { useEffect, useRef, useState } from 'react';
import { useProgress } from '../context/ProgressContext';
import { CATALOG } from '../data';
import { achievements, type Achievement } from '../utils/achievements';
import { badgeArt } from '../utils/badgeArt';

// Mounted below the owner-keyed progress provider. Never carry a celebration
// across sign-out, and don't congratulate someone for restoring a cloud cache.
export function UnlockNotice() {
  const {state,cloudStatus,cloudAvailable} = useProgress();
  const previous = useRef<Set<string> | null>(null);
  const [medal,setMedal] = useState<Achievement>();
  useEffect(()=>{
    const earned = achievements(state,CATALOG).filter(b=>b.unlocked);
    const prior = previous.current;
    previous.current = new Set(earned.map(b=>b.id));
    const fresh = prior && earned.reverse().find(b=>!prior.has(b.id));
    if (fresh && (!cloudAvailable || cloudStatus==='Changes pending')) setMedal(fresh);
    else setMedal(old=>earned.find(b=>b.id===old?.id) ? old : undefined);
  },[state,cloudStatus,cloudAvailable]);
  useEffect(()=>{
    if (!medal) return;
    const timer = window.setTimeout(()=>setMedal(undefined),4500);
    return ()=>window.clearTimeout(timer);
  },[medal]);
  return <div role="status" className="no-print pointer-events-none fixed inset-x-4 bottom-5 z-50">
    {medal && <div className="mx-auto flex w-fit max-w-full items-center gap-3 rounded-xl border border-edge bg-panel px-5 py-3 shadow-xl">
      <img className="medal-reveal" width="58" height="58" alt="" src={badgeArt(medal.id,true)}/>
      <div><p className="text-xs font-semibold uppercase tracking-widest text-crimson">Achievement unlocked</p>
        <p className="font-display text-2xl font-bold">{medal.title}</p></div>
    </div>}
  </div>;
}
