import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../services/supabase';
import { ACCOUNT_SYNC_MODE, guardAccountRequest } from '../config/accountSyncMode';
import { accountKey, exchange, readCache, reconcile, same, writeCache,
  type Cache, type Data, type RequestSync, type Snapshot } from '../utils/accountSync';
import { emptyProgress } from '../utils/progress';

class SessionRejected extends Error {}
export class SyncValidationError extends Error {}
export class StaleEdit extends Error {}

export function classifyRpcError(
  error: { code?: string; message?: string } | null | undefined,
): 'session' | 'validation' | 'transient' {
  if (!error) return 'transient';
  if (error.code === 'P0001' && ['Account mismatch', 'Account unavailable'].includes(error.message ?? '')) {
    return 'session';
  }
  if ((error.code === 'P0001' && ['Invalid plan', 'Invalid progress', 'Snapshot too large'].includes(error.message ?? ''))
      || error.code === '23514') {
    return 'validation';
  }
  return 'transient';
}

const rpcRequest: RequestSync = async (uid, revision, data) => {
  const { data: response, error } = await supabase!.rpc('nexus_sync', {
    expected_owner:uid, expected_revision:revision, proposed:data,
  }).abortSignal(AbortSignal.timeout(12000));
  if (error) {
    const kind = classifyRpcError(error);
    if (kind === 'session') throw new SessionRejected();
    if (kind === 'validation') throw new SyncValidationError(error.message || 'Invalid snapshot');
    throw error;
  }
  return response;
};
const request = guardAccountRequest(ACCOUNT_SYNC_MODE, rpcRequest);

function initial(uid: string) {
  try { return { cache:readCache(localStorage,uid), healthy:true }; }
  catch {
    const blank = { progress:emptyProgress(), plan:null, epoch:'', planStamp:'' };
    return { cache:{ revision:null, base:blank, local:blank }, healthy:false };
  }
}

const unavailable = 'Account storage unavailable or invalid. Changes blocked. Export a backup before recovery.';
const localOnlyStatus = 'Local-only mode · saved in this browser';
type Conflict = { reply:Snapshot; conflicts:string[]; original:Cache };

export function useAccountSync(uid: string) {
  const [start] = useState(() => initial(uid));
  const [cache,setCache] = useState<Cache>(start.cache);
  const [status,setStatus] = useState(start.healthy
    ? ACCOUNT_SYNC_MODE === 'cloud' ? 'Checking cloud data…' : localOnlyStatus
    : unavailable);
  const [conflict,setConflict] = useState<Conflict>();
  const [healthy,setHealthy] = useState(start.healthy);
  const [rejected,setRejected] = useState(false);
  const active = useRef(false);
  const validationBlocked = useRef(false);
  const wake = useRef(() => {});
  const syncNow = useCallback(() => {
    validationBlocked.current = false;
    wake.current();
  }, []);
  const storageError = useCallback(() => {
    setHealthy(false);
    setStatus(unavailable);
  }, []);

  // Never hold a browser lock during the network round trip. Reread under
  // the lock before applying the result so edits made in flight survive.
  const commit = useCallback((next: Cache) => {
    setCache(writeCache(localStorage,uid,next));
    setHealthy(true);
    setConflict(undefined);
  }, [uid]);

  const edit = useCallback(async (change: (data: Data) => Data, resolution?: Conflict) => {
    try {
      return await navigator.locks.request(accountKey(uid), () => {
        if (!active.current) return false;
        const latest = readCache(localStorage,uid);
        if (resolution && !same(latest,resolution.original)) {
          syncNow();
          return false;
        }
        const local = change(latest.local);
        commit(resolution ? { revision:resolution.reply.revision, base:resolution.reply.data, local }
          : { ...latest, local });
        validationBlocked.current = false;
        setStatus(ACCOUNT_SYNC_MODE === 'cloud' ? 'Changes pending' : localOnlyStatus);
        if (ACCOUNT_SYNC_MODE === 'cloud') syncNow();
        return true;
      });
    } catch (error) {
      if (active.current && error instanceof StaleEdit) {
        setCache(readCache(localStorage,uid));
        window.alert('Another tab changed this record. Check the latest version and retry.');
      } else if (active.current) storageError();
      return false;
    }
  }, [uid,commit,syncNow,storageError]);

  useEffect(() => {
    if (ACCOUNT_SYNC_MODE === 'local') {
      active.current = true;
      const changed = (event: StorageEvent) => {
        if (event.key !== accountKey(uid) && event.key !== null) return;
        try {
          setCache(readCache(localStorage,uid));
          setHealthy(true);
          setStatus(localOnlyStatus);
        } catch { storageError(); }
      };
      window.addEventListener('storage',changed);
      return () => {
        active.current = false;
        window.removeEventListener('storage',changed);
      };
    }
    active.current = true;
    let alive = true, running = false, again = false;
    let timer = 0;
    function queue() {
      if (!alive) return;
      if (running) { again = true; return; }
      window.clearTimeout(timer);
      timer = window.setTimeout(run,150);
    }
    async function run() {
      if (!alive || running) return;
      running = true;
      let network = false;
      try {
        const before = readCache(localStorage,uid);
        network = true;
        const result = await exchange(uid,before,request);
        network = false;
        if (!alive) return;
        await navigator.locks.request(accountKey(uid), () => {
          if (!alive) return;
          setRejected(false);
          const latest = readCache(localStorage,uid);
          if (!same(latest,before)) {
            // Advance only the acknowledged baseline if a newer edit raced this write.
            if (before.revision && latest.revision === before.revision &&
                same(result.reply.data,before.local) && !same(before.local,before.base)) {
              commit({ ...latest, base:result.reply.data, revision:result.reply.revision });
            }
            again = true;
            return;
          }
          if (result.conflicts.length) {
            setConflict({ ...result, original:before });
            setStatus('Conflicting edits. Review both versions in My Nexus.');
            return;
          }
          if (!same(result.cache,before)) commit(result.cache);
          else { setCache(latest); setConflict(undefined); setHealthy(true); }
          again = again || !same(result.cache.base,result.cache.local);
          setStatus(again ? 'Changes pending' : 'Synced');
        });
      } catch (error) {
        if (alive) {
          if (error instanceof SessionRejected) setRejected(true);
          else if (error instanceof SyncValidationError) {
            validationBlocked.current = true;
            setStatus(`Cloud sync rejected local data (${error.message}). Local changes retained. Export a backup before fixing or resetting.`);
          } else if (network) setStatus('Sync failed. Check connection, account and cloud data. Local changes retained. Retrying automatically.');
          else storageError();
        }
      } finally {
        running = false;
        if (alive && again && !validationBlocked.current) { again = false; queue(); }
      }
    }
    function changed(event: StorageEvent) {
      if (event.key !== accountKey(uid) && event.key !== null) return;
      try {
        setCache(readCache(localStorage,uid));
        setConflict(undefined);
        validationBlocked.current = false;
        setStatus('Checking cloud data…');
        queue();
      } catch { storageError(); }
    }
    const autoQueue = () => { if (!validationBlocked.current) queue(); };
    wake.current = queue;
    queue();
    const poll = window.setInterval(() => { if (!document.hidden) autoQueue(); },30000);
    window.addEventListener('online',autoQueue);
    window.addEventListener('focus',autoQueue);
    window.addEventListener('storage',changed);
    return () => {
      alive = active.current = false;
      window.clearInterval(poll);
      window.clearTimeout(timer);
      window.removeEventListener('online',autoQueue);
      window.removeEventListener('focus',autoQueue);
      window.removeEventListener('storage',changed);
    };
  },[uid,commit,storageError]);

  const resolve = (choice:'local'|'cloud') => {
    if (conflict) void edit(() => reconcile(conflict.original,conflict.reply.data,choice).data,conflict);
  };
  return { cache, edit, rejected, healthy, status, conflict, resolve, syncNow };
}
