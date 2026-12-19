// Use only the dedicated free staging project. Never fall back to the dev environment.
import { readFileSync, readdirSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { build, createServer, preview } from 'vite';

function read(name) {
  try { return parseEnv(readFileSync(name,'utf8')); }
  catch { throw Error('Missing or invalid ' + name); }
}
const existing = read('.env.local');
const staging = read('.env.staging.local');
const project = env => {
  const url = env.VITE_SUPABASE_URL?.trim().replace(/\/$/,'');
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url ?? '')) throw Error('Expected a hosted Supabase URL');
  return url;
};
const url = project(staging);
const key = staging.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key ?? '') || key === existing.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
    || url === project(existing)) {
  throw Error('A distinct staging project and publishable key are required.');
}
const candidate = process.argv.includes('--candidate');
const cloud = process.argv.includes('--cloud');
const syncMode = cloud ? 'cloud' : 'local';
const headers = Object.fromEntries(JSON.parse(readFileSync('vercel.json','utf8')).headers
  .filter(rule=>rule.source==='/(.*)').flatMap(rule=>rule.headers.map(({key,value})=>[key,value])));
const config = {
  envDir:false,
  plugins:[{
    name:'staging-banner',
    transformIndexHtml(html) {
      const label = candidate ? `136 titles · ${syncMode.toUpperCase()} | Test accounts only` : `${syncMode.toUpperCase()} | Test accounts only`;
      return html.replace('<div id="root"', `<aside style="background:#ffdf80;color:#231a00;text-align:center;padding:6px;font-weight:700">STAGING · ${label}</aside><div id="root"`);
    },
  }],
  define:{
    'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(url),
    'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY':JSON.stringify(key),
    'import.meta.env.VITE_ACCOUNT_SYNC_MODE':JSON.stringify(syncMode),
  },
  build:{outDir:candidate ? 'node_modules/.nexus-staging-candidate' : 'node_modules/.nexus-staging-preview'},
  preview:{host:'127.0.0.1',port:43841,strictPort:true,headers},
};
await build(config);
const assets = config.build.outDir + '/assets';
const bundle = readdirSync(assets).filter(name=>name.endsWith('.js'))
  .map(name=>readFileSync(assets+'/'+name,'utf8')).join('\n');
const prohibited = Object.values(existing).filter(value=>value.length>=12 && value!==key && value!==url);
if (!bundle.includes(url) || !bundle.includes(key) || prohibited.some(value=>bundle.includes(value))) {
  throw Error('Staging build isolation failed. Preview stopped.');
}
console.log(`Staging configuration isolated. Sync mode: ${syncMode}.`);
if (process.argv.includes('--build-only')) process.exit(0);
// Keep the TMDB token server-side. No other local credentials enter this handler.
if (candidate && process.argv.includes('--artwork')) {
  const loader = await createServer({envDir:false, server:{middlewareMode:true,hmr:false},logLevel:'error'});
  const {handleChunk,handleDetail} = await loader.ssrLoadModule('/api/_lib/tmdb.ts')
    .finally(() => loader.close());
  const deps = {token:existing.TMDB_READ_ACCESS_TOKEN};
  const origin = 'http://127.0.0.1:43841';
  config.plugins.push({
    name:'staging-artwork',
    configurePreviewServer(server) {
      server.middlewares.use(async (req,res,next) => {
        if (!req.url?.startsWith('/api/')) return next();
        if (req.headers.host !== '127.0.0.1:43841' ||
            (req.headers.origin && req.headers.origin !== origin) ||
            (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')) {
          res.writeHead(403).end();
          return;
        }
        try {
          const target = new URL(origin + req.url);
          const handler = target.pathname === '/api/titles' ? handleChunk :
            target.pathname === '/api/title' ? handleDetail : null;
          if (!handler || req.method !== 'GET') { res.writeHead(404).end(); return; }
          const reply = await handler(new Request(target),deps);
          res.writeHead(reply.status,{'Content-Type':'application/json'}).end(await reply.text());
        } catch { res.writeHead(503).end(); }
      });
    },
  });
}
const server = await preview(config);
server.printUrls();
