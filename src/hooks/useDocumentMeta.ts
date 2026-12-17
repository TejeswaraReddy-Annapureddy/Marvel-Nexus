import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const SITE = 'Marvel Nexus';

function setMeta(attr: 'name' | 'property', key: string, value: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

/** Per-page title and description (and matching Open Graph tags) for client-side navigation. */
export function useDocumentMeta(title: string, description: string): void {
  const { pathname: path } = useLocation();
  useEffect(() => {
    const full = title === SITE ? `${SITE}: unofficial Marvel watchlist planner` : `${title} · ${SITE}`;
    document.title = full;
    setMeta('name', 'description', description);
    setMeta('property', 'og:title', full);
    setMeta('property', 'og:description', description);
    const canonical = new URL('https://marvel-nexus-psi.vercel.app');
    canonical.pathname = path;
    document.querySelector<HTMLLinkElement>('link[rel=canonical]')?.setAttribute('href',canonical.href);
    setMeta('property', 'og:url', canonical.href);
    setMeta('name','robots', /not found/i.test(title) || /^\/my-nexus\/?$/i.test(path) ? 'noindex' : 'index,follow');
    setMeta('name', 'twitter:title', full);
    setMeta('name', 'twitter:description', description);
  }, [title, description, path]);
}
