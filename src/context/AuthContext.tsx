import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../services/supabase';
interface AuthApi { session: Session | null; loading: boolean; configured: boolean; signIn: () => Promise<void>; signOut: () => Promise<void>; }
const callback = new URL(window.location.href);
const returning = callback.pathname === '/my-nexus' && (callback.searchParams.has('code')
  || callback.searchParams.has('error') || callback.hash.includes('error='));
const Context = createContext<AuthApi | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(!!supabase);
  const [error,setError] = useState('');
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    let received = false;
    const timeout = window.setTimeout(()=>{
      if (!received) setError('Session restoration is taking longer than expected. Retry or continue as a guest.');
    },10000);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!active || (received && _event === 'INITIAL_SESSION')) return;
      received = true;
      window.clearTimeout(timeout);
      setSession(next);
      setLoading(false);
      if (next) setError('');
      else if (returning && _event === 'INITIAL_SESSION') setError('Google sign-in did not complete. Please retry from My Nexus.');
      if (returning && window.location.href === callback.href) window.history.replaceState(window.history.state,'','/my-nexus');
    });
    return () => { active = false; window.clearTimeout(timeout); subscription.unsubscribe(); };
  }, []);
  const signIn = async () => {
    if (!supabase) throw new Error('Sign-in is not configured.');
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { queryParams: { prompt: 'select_account' }, redirectTo: `${window.location.origin}/my-nexus` } });
    if (error) throw error;
  };
  const signOut = async () => {
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    if (data.session && data.session.user.id !== session?.user.id) throw Error('Account changed');
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw error;
  };
  return <Context.Provider value={{ session, loading, configured: !!supabase, signIn, signOut }}>
    {error && <div role="alert" className="bg-panel p-4 text-center">{error}
      <button className="mx-4 underline" onClick={()=>location.reload()}>Retry</button>
      <button className="underline" onClick={()=>{setError(''); setLoading(false);}}>{loading ? 'Continue as guest' : 'Dismiss'}</button>
    </div>}
    {children}
  </Context.Provider>;
}
export function useAuth() { const value = useContext(Context); if (!value) throw new Error('Missing AuthProvider'); return value; }
