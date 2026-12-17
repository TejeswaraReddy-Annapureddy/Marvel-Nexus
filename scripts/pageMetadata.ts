import type { Plugin } from 'vite';
import { CATALOG } from '../src/data';
import { UNIVERSES } from '../src/data/meta';
import { ROADMAPS } from '../src/data/roadmaps';
import { FEATURED_EVENT } from '../src/data/events';

const origin = 'https://marvel-nexus-psi.vercel.app';
const escape = (text:string) => text.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const routes = new Map<string,string>([
  ['/', 'Marvel Nexus'], ['/library','Library'], ['/roadmaps','Watch roadmaps'],
  ['/timeline','Marvel timeline'], ['/universes','Universes'], ['/planner','Watchlist planner'],
  ['/how-it-works','How it works'], ['/privacy','Privacy and credits'],
  ['/my-nexus','My Nexus'], ['/404','Page not found'],
]);
for (const item of CATALOG) routes.set('/title/'+item.id,item.title);
for (const item of UNIVERSES) routes.set('/universes/'+item.id,item.name);
for (const item of ROADMAPS) routes.set('/roadmaps/'+item.id,item.title);
const isPublic = (path:string) => path !== '/404' && path !== '/my-nexus';
const event = CATALOG.find(i=>i.id===FEATURED_EVENT.contentId)!;

export function pageMetadata():Plugin {
  return {
    name:'public-page-metadata', enforce:'post', apply:'build',
    generateBundle: {order:'post', handler(_,bundle) {
      const entry = bundle['index.html'];
      if (entry?.type !== 'asset' || typeof entry.source !== 'string') throw new Error('Missing HTML template');
      const template = entry.source;
      const urls:string[] = [];
      for (const [path,name] of routes) {
        if (!/^\/[a-z0-9/-]*$/.test(path)) throw new Error('Invalid route '+path);
        const url = origin+path;
        const title = escape(path==='/' ? 'Marvel Nexus | Unofficial Marvel watchlist planner' : name+' | Marvel Nexus');
        const description = escape(path==='/' ? 'Plan your road to '+event.title+'. Track episodes and fit Marvel films into your available time.' :
          path.startsWith('/title/') ? name+' viewing guide, runtime, watch progress and related Marvel roadmaps.' :
          name+' on Marvel Nexus, an unofficial Marvel watchlist planner and multiverse guide.');
        const html = template.replace(/<title>.*?<\/title>/,()=>'<title>'+title+'</title>')
          .replace(/(name="twitter:title"|property="og:title") content="[^"]*"/g,(_,key)=>key+' content="'+title+'"')
          .replace(/((?:name|property)="(?:twitter:|og:)?description") content="[^"]*"/g,(_,key)=>key+' content="'+description+'"')
          .replaceAll(origin+'/"',url+'"')
          .replace('</head>',isPublic(path)?'</head>':'<meta name="robots" content="noindex" /></head>');
        if (isPublic(path)) urls.push('<url><loc>'+url+'</loc></url>');
        if (path==='/') entry.source = html;
        else this.emitFile({type:'asset',fileName:path.slice(1)+'.html',source:html});
      }
      this.emitFile({type:'asset',fileName:'sitemap.xml',source:'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.join('\n')+'\n</urlset>'});
    }},
  };
}
