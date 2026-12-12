import { Menu, Moon, Sun, X } from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useTheme } from '../hooks/useTheme';

const LINKS: Array<[string, string]> = [
  ['/', 'Home'], ['/timeline', 'Timeline'], ['/universes', 'Universes'], ['/roadmaps', 'Roadmaps'], ['/library', 'Library'], ['/planner', 'Planner'],
];
const link = ({ isActive }: { isActive: boolean }) =>
  `block rounded px-3 py-2 text-sm font-semibold ${isActive ? 'bg-raised text-ink' : 'text-mute hover:text-ink'}`;

export default function AppLayout() {
  const [theme, toggle] = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-crimson focus:px-3 focus:py-2 focus:text-white">Skip to content</a>
      <header className="no-print sticky top-0 z-40 border-b border-edge bg-panel/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3">
          <NavLink to="/" className="font-display text-2xl font-extrabold tracking-tight" onClick={() => setOpen(false)}>
            Marvel <span className="text-crimson">Nexus</span>
          </NavLink>
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {LINKS.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={link}>{label}</NavLink>)}
          </nav>
          <div className="flex items-center gap-1">
            <button type="button" onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} className="rounded p-2 text-mute hover:text-ink">
              {theme === 'dark' ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
            </button>
            <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? 'Close menu' : 'Open menu'} className="rounded p-2 text-mute hover:text-ink md:hidden">
              {open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
            </button>
          </div>
        </div>
        {open && (
          <nav id="mobile-nav" aria-label="Mobile" className="border-t border-edge px-5 py-2 md:hidden">
            {LINKS.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={link} onClick={() => setOpen(false)}>{label}</NavLink>)}
          </nav>
        )}
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
        <Outlet />
      </main>
      <footer className="no-print border-t border-edge px-5 py-6 text-center text-sm text-mute">
        Marvel Nexus is an unofficial, fan-made project. It is not affiliated with or endorsed by Marvel, Disney, Sony or any other rights holder. Runtimes marked ≈ are estimates.
      </footer>
    </div>
  );
}
