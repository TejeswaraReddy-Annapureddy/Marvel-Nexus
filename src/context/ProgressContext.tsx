import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { StaleEdit, useAccountSync } from '../hooks/useAccountSync';
import { ACCOUNT_SYNC_MODE } from '../config/accountSyncMode';
import { PLAN_KEY, same, validatePlan, type Saved } from '../utils/accountSync';
import { mergeProgress, withTombstones } from '../utils/cloudProgress';
import type { ContentItem } from '../types/content';
import type { ProgressState, WatchStatus } from '../types/progress';
import {
  toggleEpisode as applyEpisode, emptyProgress, readProgress, parseProgress, saveProgress, serializeProgress, setMany, setStatus as applyStatus, STORAGE_KEY,
} from '../utils/progress';

interface ProgressApi {
  state: ProgressState;
  setStatus: (id: string, status: WatchStatus) => void;
  setManyStatus: (ids: readonly string[], status: WatchStatus) => void;
  toggleEpisode: (item: ContentItem, episode: number) => void;
  reset: () => void;
  exportJson: () => string;
  importJson: (json: string) => void; // throws Error with a readable message
  persisted: boolean;
  cloudStatus: string;
  cloudAvailable: boolean;
  mergeGuest: () => void;
  syncNow: () => void;
  hasGuest: boolean;
  saved: Saved | null;
  savePlan: (plan:Saved|null) => Promise<boolean>;
  conflict?: ReturnType<typeof useAccountSync>['conflict'];
  resolve?: (choice:'local'|'cloud') => void;
  accountBackup?: () => unknown;
}

const Ctx = createContext<ProgressApi | null>(null);
const store = (): Storage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export function ProgressProvider({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  if (loading) return <main className="mx-auto max-w-xl p-10"><h1 className="font-display text-5xl">Marvel Nexus</h1><p role="status" className="mt-5">Restoring your session…</p><button className="mt-6 underline" onClick={() => location.reload()}>Retry</button></main>;
  const uid = session?.user.id;
  return uid ? <Account key={uid} uid={uid}>{children}</Account> : <Guest>{children}</Guest>;
}


type Change = (state:ProgressState) => ProgressState;
function actions(state:ProgressState, update:(change:Change,replace?:boolean)=>void) {
  return {
    state,
    setStatus:(id:string,status:WatchStatus) => update(s=>applyStatus(s,id,status)),
    setManyStatus:(ids:readonly string[],status:WatchStatus) => update(s=>setMany(s,ids,status)),
    toggleEpisode:(item:ContentItem,episode:number) => update(s=>applyEpisode(s,item,episode)),
    reset:()=>update(emptyProgress,true),
    exportJson:()=>serializeProgress(state),
    importJson:(json:string)=>{
      const next = parseProgress(json);
      update(()=>next,true);
    },
  };
}

function Account({uid,children}:{uid:string;children:ReactNode}) {
  const { signOut } = useAuth();
  const { cache, edit, rejected, status, healthy, conflict, resolve, syncNow } = useAccountSync(uid);
  if (rejected) return <main role="alert" className="mx-auto max-w-xl space-y-5 p-10">
    <h1 className="font-display text-4xl">Session no longer active</h1>
    <p>Your browser copy is retained. Sign out and sign in again to reconnect.</p>
    <button className="mr-6 underline" onClick={syncNow}>Retry</button>
    <button className="underline" onClick={()=>void signOut().catch(()=>window.alert('Sign-out failed. Reconnect and retry.'))}>Sign out</button>
  </main>;
  const { progress, plan } = cache.local;
  const guest = readProgress(store());
  function update(change:Change,replace=false) {
    void edit(d=>{
      const next = withTombstones(d.progress,change(d.progress));
      if (d.epoch !== cache.local.epoch || (replace && !same(progress,d.progress))) throw new StaleEdit();
      for (const [id,entry] of Object.entries(next.entries)) {
        const latest = d.progress.entries[id];
        if (!same(entry,latest) && !same(latest,progress.entries[id])) throw new StaleEdit();
      }
      return { ...d,progress:next,epoch:replace ? crypto.randomUUID() : d.epoch };
    });
  }
  async function savePlan(next:Saved|null) {
    return edit(d=>{
      if (d.planStamp !== cache.local.planStamp || !same(d.plan,plan)) throw new StaleEdit();
      return { ...d, plan:next, planStamp:crypto.randomUUID() };
    });
  }
  const api:ProgressApi = {
    ...actions(progress,update), saved:plan, savePlan, persisted:healthy,
    cloudStatus:status, cloudAvailable:ACCOUNT_SYNC_MODE === 'cloud', syncNow, conflict, resolve,
    hasGuest:guest.healthy && Object.keys(guest.state.entries).length > 0,
    mergeGuest:()=>{ if (guest.healthy) update(s=>mergeProgress(guest.state,s)); },
    accountBackup:()=>({cache,conflictingCloud:conflict?.reply}),
  };
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

function loadPlan() {
  try { return validatePlan(JSON.parse(localStorage.getItem(PLAN_KEY) ?? 'null')); }
  catch { return null; }
}
function Guest({children}:{children:ReactNode}) {
  const [saved,setSaved] = useState(loadPlan);
  const [initial] = useState(()=>readProgress(store()));
  const [state,setState] = useState(initial.state);
  const [persisted,setPersisted] = useState(initial.healthy);
  const current = useRef(initial.state);
  const dirty = useRef(false);
  const publish = useCallback((next:ProgressState,ok:boolean)=>{
    current.current=next;
    setState(next);
    setPersisted(ok);
  },[]);
  function update(change:Change,replace=false) {
    const latest = readProgress(store());
    const next = change(!dirty.current && latest.healthy ? latest.state : current.current);
    const ok = (!dirty.current || replace) && saveProgress(store(),next,replace);
    dirty.current = !ok;
    publish(next,ok);
  }
  useEffect(()=>{
    function sync(e:StorageEvent) {
      if (e.storageArea !== store()) return;
      if (e.key === PLAN_KEY || e.key === null) setSaved(loadPlan());
      if ((e.key === STORAGE_KEY || e.key === null) && !dirty.current) {
        const latest = readProgress(store());
        if (latest.healthy) publish(latest.state,true);
        else setPersisted(false);
      }
    }
    window.addEventListener('storage',sync);
    return ()=>window.removeEventListener('storage',sync);
  },[publish]);
  async function savePlan(next:Saved|null) {
    try {
      if (!same(validatePlan(JSON.parse(localStorage.getItem(PLAN_KEY) ?? 'null')),saved)) return false;
      if (next) localStorage.setItem(PLAN_KEY,JSON.stringify(validatePlan(next)));
      else localStorage.removeItem(PLAN_KEY);
      setSaved(next);
      return true;
    } catch { return false; }
  }
  return <Ctx.Provider value={{...actions(state,update),persisted,saved,savePlan,
    cloudStatus:'Guest mode',cloudAvailable:false,syncNow:()=>{},mergeGuest:()=>{},hasGuest:false}}>{children}</Ctx.Provider>;
}

export function useProgress(): ProgressApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useProgress must be used inside ProgressProvider');
  return v;
}
