import { useState, useEffect, useRef } from 'react';
import { UserRound, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabase';
import { prefix } from '../utils/accountSync';
import { useProgress } from '../context/ProgressContext';

function download(data:unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'marvel-nexus-account.json';
  link.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export function AccountPanel() {
  const { session, loading, configured, signIn, signOut } = useAuth();
  const { accountBackup, cloudStatus, cloudAvailable, hasGuest, mergeGuest } = useProgress();
  const mounted = useRef(false);
  useEffect(()=>{
    mounted.current=true;
    return ()=>{mounted.current=false;};
  },[]);
  const uid = session?.user.id;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const act = async () => { setBusy(true); setError(''); try { await (session ? signOut() : signIn()); } catch { setError('Authentication failed. Please try again.'); } finally { setBusy(false); } };
  async function exportAccount() {
    if (!cloudAvailable || !uid || !supabase) return;
    setBusy(true);
    setError('');
    try {
      const { data,error } = await supabase.rpc('nexus_export',{expected_owner:uid}).abortSignal(AbortSignal.timeout(12000));
      if (error || data?.owner !== uid) throw Error();
      if (!mounted.current) return;
      download({ email:session?.user.email, ...data, browser:accountBackup?.() });
    } catch { setError('Cloud export failed. Retry online or download the browser copy.'); }
    finally { setBusy(false); }
  }
  async function remove() {
    if (!cloudAvailable || !uid || !supabase) return;
    const confirmation = window.prompt('Permanently delete your Marvel Nexus account, profile, plans and history? Export first. Type DELETE to confirm.');
    if (confirmation !== 'DELETE') return;
    setBusy(true);
    setError('');
    let deleted = false;
    try {
      const { data,error } = await supabase.rpc('nexus_delete',{expected_owner:uid,confirmation}).abortSignal(AbortSignal.timeout(12000));
      if (error || data !== true) throw Error();
      deleted = true;
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith(prefix(uid))) localStorage.removeItem(key);
      }
      const current = await supabase.auth.getSession();
      if (current.data.session?.user.id === uid) await signOut();
    } catch {
      if (mounted.current) setError(deleted ? 'Account deleted. Clear site data and close all tabs.' :
        'Deletion unconfirmed. Check your connection and sign in again, then retry within ten minutes.');
    } finally { if (mounted.current) setBusy(false); }
  }
  return <section className="glass rounded-xl p-5 sm:p-7 space-y-3" aria-label="Account">
    <div className="flex items-center gap-3"><UserRound size={28}/><h2 className="font-display text-3xl font-semibold">{session ? 'Your account' : 'Your multiverse. Everywhere.'}</h2></div>
    <p className="text-sm text-mute">{loading ? 'Checking your session…' : session ? `Signed in as ${session.user.email ?? 'Google user'}` : 'Sign in with Google or continue using Marvel Nexus as a guest.'}</p>
    <p className="text-sm text-mute">{cloudAvailable
      ? 'Account history and your saved plan sync when connected. Guest data stays separate. Signing out keeps the account cache for offline recovery. On shared devices, sync first and clear site data after signing out.'
      : 'Google sign-in is available, but account progress and saved plans are stored only in this browser. Cloud sync, cloud export and account deletion are unavailable until the database migrations are installed. Guest data stays separate.'}</p>
    <button type="button" disabled={loading || busy || !configured} onClick={act} className="inline-flex items-center gap-3 rounded-lg border border-edge bg-panel px-5 py-3 font-semibold hover:border-crimson disabled:opacity-50">{session ? <><LogOut size={18}/> Sign out</> : <><span aria-hidden="true" className="font-bold text-blue-500">G</span> Continue with Google</>}</button>
    {session && <div className="flex flex-wrap gap-4 text-sm underline">
      {cloudAvailable && <button disabled={busy} onClick={exportAccount}>Export account data</button>}
      <button disabled={busy} onClick={()=>download(accountBackup?.())}>Export browser copy</button>
      {cloudAvailable && <button disabled={busy} className="text-crimson" onClick={remove}>Delete account</button>}
    </div>}
    {session && !cloudAvailable && hasGuest && <button className="text-sm underline" onClick={()=>{
      if (window.confirm('Merge this browser’s guest progress into this signed-in browser copy? Guest history will remain on this browser.')) mergeGuest();
    }}>Merge guest progress into this browser copy</button>}
    {session && cloudAvailable && <p className="text-sm text-mute">Deletion requires a sign-in within the last ten minutes. It removes unsynced changes here. Clear cached copies on other devices separately. {cloudStatus !== 'Synced' && 'Sync is incomplete.'}</p>}
    {!configured && <p className="text-sm text-mute">Account sign-in is not configured on this deployment.</p>}
    {error && <p role="alert" className="text-sm text-crimson">{error}</p>}
  </section>;
}
