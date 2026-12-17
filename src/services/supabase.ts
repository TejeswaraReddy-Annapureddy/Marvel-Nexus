import { createClient } from '@supabase/supabase-js';
const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
export const supabase = (() => {
  if (!url || !key || !key.startsWith('sb_publishable_')) return null;
  try { if (new URL(url).protocol !== 'https:') return null; return createClient(url, key, { auth: { flowType: 'pkce' } }); } catch { return null; }
})();
