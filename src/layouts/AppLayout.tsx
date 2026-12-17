import { UnlockNotice } from '../components/UnlockNotice';
import { Menu, Moon, Sun, X, UserRound } from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { TmdbAttribution } from '../components/TmdbAttribution';
import { useAuth } from '../context/AuthContext';
import { useProgress } from '../context/ProgressContext';
import { useTheme } from '../hooks/useTheme';

const LINKS: Array<[string, string]> = [
  ['/', 'Home'], ['/timeline', 'Timeline'], ['/universes', 'Universes'], ['/roadmaps', 'Roadmaps'], ['/library', 'Library'], ['/planner', 'Planner'], ['/my-nexus', 'My Nexus'],
];
const link = ({ isActive }: { isActive: boolean }) =>
  `block rounded-lg px-3 py-2 text-sm font-semibold tracking-[.01em] transition-colors duration-200 ${isActive ? 'bg-raised text-ink shadow-sm' : 'text-mute hover:bg-raised/65 hover:text-ink'}`;

export default function AppLayout() {
  const { session } = useAuth();
  const [theme, toggle] = useTheme();
  const [open, setOpen] = useState(false);
  const { persisted, cloudStatus, cloudAvailable, syncNow, exportJson } = useProgress();
  const { pathname, hash } = useLocation();
  useEffect(() => {
    setOpen(false);
    if (hash) return;
    window.scrollTo(0, 0);
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [pathname, hash]);
  useEffect(() => {
    if (!open) return;
    const close = (e:KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        document.getElementById('menu-toggle')?.focus();
      }
    };
    document.addEventListener('keydown',close);
    return () => document.removeEventListener('keydown',close);
  },[open]);
  const exportRecovery = () => {
    const url = URL.createObjectURL(new Blob([exportJson()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'marvel-nexus-progress-recovery.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-crimson focus:px-3 focus:py-2 focus:text-white">Skip to content</a>
      <header className="no-print glass sticky top-0 z-40 border-x-0 border-t-0">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-2.5 sm:py-3">
          <NavLink to="/" className="rounded font-display text-[1.65rem] font-extrabold tracking-tight" onClick={() => setOpen(false)}>
            Marvel <span className="text-crimson">Nexus</span>
          </NavLink>
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {LINKS.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={link}>{label}</NavLink>)}
          </nav>
          <div className="flex items-center gap-1 sm:gap-1.5">
            <NavLink to="/my-nexus" aria-label={session ? "Your account" : "Sign in or view My Nexus"} className={`grid min-h-10 min-w-10 place-items-center rounded-lg p-2 transition-colors hover:bg-raised/70 ${session ? "text-green-500" : "text-mute hover:text-ink"}`}><UserRound size={20} aria-hidden /></NavLink>
            <button type="button" onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} className="grid min-h-10 min-w-10 place-items-center rounded-lg p-2 text-mute hover:bg-raised/70 hover:text-ink">
              {theme === 'dark' ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
            </button>
            <button type="button" onClick={() => setOpen((o) => !o)} id="menu-toggle" aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? 'Close menu' : 'Open menu'} className="grid min-h-10 min-w-10 place-items-center rounded-lg p-2 text-mute hover:bg-raised/70 hover:text-ink lg:hidden">
              {open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
            </button>
          </div>
        </div>
        {open && (
          <nav id="mobile-nav" aria-label="Mobile" className="max-h-[75dvh] space-y-1 overflow-auto border-t border-edge px-5 py-3 lg:hidden">
            {LINKS.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={link} onClick={() => setOpen(false)}>{label}</NavLink>)}
          </nav>
        )}
      </header>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
        {session && cloudStatus !== 'Synced' && <div role="status" className="mb-5 rounded-lg border border-edge bg-panel p-4 text-sm">
          {cloudStatus} <NavLink className="underline" to="/my-nexus">My Nexus</NavLink>
          {cloudAvailable && <button className="ml-4 underline" onClick={syncNow}>Sync now</button>}
        </div>}
        {!session && !persisted && (
          <div role="alert" className="mb-5 rounded-lg border border-crimson p-4 text-sm">
            Progress storage is unavailable or needs recovery. Changes may exist only in this tab.
            Export your progress before refreshing. Import that backup from Library to restore saving.
            <button type="button" onClick={exportRecovery} className="ml-2 font-semibold text-crimson underline">Export progress</button>
          </div>
        )}
        <Suspense fallback={<p className="py-12 text-center text-mute" role="status">Loading page...</p>}><Outlet /></Suspense>
      </main>
      <UnlockNotice/>
      <footer className="no-print border-t border-edge px-5 py-4 text-xs text-mute">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <p>Marvel Nexus is an unofficial fan project, unaffiliated with Marvel, Disney, Sony or other rights holders.</p>
          <nav aria-label="Information" className="flex gap-4 font-semibold text-ink">
            <NavLink to="/how-it-works" className="hover:underline">How it works</NavLink>
            <NavLink to="/privacy" className="hover:underline">Privacy and credits</NavLink>
          </nav>
          <TmdbAttribution />
        </div>
      </footer>
    </div>
  );
}
