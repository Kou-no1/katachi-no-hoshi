import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, join, extname } from 'node:path';
const maxBytes = 12 * 1024 * 1024;
const safeExtensions = new Set(['.html','.js','.mjs','.css','.json','.webmanifest','.svg','.png','.jpg','.jpeg','.webp','.avif','.ico','.woff','.woff2','.ttf','.vtt','.srt','.txt','.wasm']);
const required = ['index.html','manifest.webmanifest','pwa/icon-192.png','pwa/icon-512.png','pwa/icon-180.png', ...['contrast','course','deep','motion','paper','space','workshop'].map(s=>'r01-'+s+'/index.html')];
const digest = data => createHash('sha256').update(data).digest('hex');

async function walk(root, prefix='') {
  const entries = await readdir(join(root,prefix),{withFileTypes:true});
  const files=[];
  for(const e of entries) {
    const name=prefix+e.name;
    if(e.isDirectory()) files.push(...await walk(root,name+'/'));
    else if(e.isFile() && name!=='sw.js' && safeExtensions.has(extname(name))) files.push(name);
  }
  return files.sort();
}

// Install a verified, coherent build. Keep heavy audio/video online-only.
// Cache names include the exact scope, so no other app on this host is touched.
const worker = String.raw`
const SCOPE = new URL(self.registration.scope);
const PREFIX = 'katachi-pwa:v1:' + encodeURIComponent(SCOPE.href) + ':';
const CACHE = PREFIX + BUILD;
const entries = new Map(FILES.map(f => [f.path, f]));
const canonical = request => {
  const u = new URL(request.url);
  if (u.origin !== SCOPE.origin || !u.pathname.startsWith(SCOPE.pathname)) return null;
  let p = u.pathname.slice(SCOPE.pathname.length);
  if (!p || p.endsWith('/')) p += 'index.html';
  if (!entries.has(p) || (u.search && !p.endsWith('.html'))) return null;
  return new URL(p,SCOPE).href;
};
const hex = bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2,'0')).join('');
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try {
      // Each response must match the exact bytes of this deployment, not a stale CDN response.
      for (let i=0;i<FILES.length;i+=6) {
        await Promise.all(FILES.slice(i,i+6).map(async entry => {
          const url = new URL(entry.path,SCOPE).href;
          const response = await fetch(url,{cache:'reload',credentials:'same-origin'});
          if(!response.ok || response.redirected || response.type==='opaque') throw Error('Missing offline asset: '+entry.path);
          const bytes = await response.clone().arrayBuffer();
          if(bytes.byteLength!==entry.bytes || hex(await crypto.subtle.digest('SHA-256',bytes))!==entry.sha) throw Error('Version mismatch: '+entry.path);
          await cache.put(url,response);
        }));
      }
    } catch (error) {
      await caches.delete(CACHE);
      throw error;
    }
    // Do not force a running lesson to update. A waiting worker activates after old tabs close.
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for(const name of await caches.keys()) if(name.startsWith(PREFIX) && name!==CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req=event.request;
  if(req.method!=='GET' || req.headers.has('range')) return;
  const key=canonical(req);
  if(!key) return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const response=await cache.match(key);
    // A storage eviction may remove a cached file; use network, never a different lesson as fallback.
    return response || fetch(req);
  })());
});
`;
export function offlineGeometry() {
  let out;
  return {
    name:'katachi-offline-geometry',
    apply:'build',
    configResolved(config){out=resolve(config.root,config.build.outDir);},
    async closeBundle(){
      const names=await walk(out);
      for(const name of required) if(!names.includes(name)) throw Error('PWA missing '+name);
      if(!names.some(n=>n.startsWith('assets/')&&n.endsWith('.js'))) throw Error('PWA build chunks missing');
      const files=[];
      for(const path of names){
        const data=await readFile(join(out,path));
        files.push({path,bytes:data.length,sha:digest(data)});
      }
      const bytes=files.reduce((n,f)=>n+f.bytes,0);
      if(bytes>maxBytes) throw Error('Offline bundle exceeds 12 MiB: '+bytes);
      const build=digest(JSON.stringify(files)+worker).slice(0,24);
      await writeFile(join(out,'sw.js'),'/* generated from verified dist assets; do not edit */\nconst BUILD = '+JSON.stringify(build)+';\nconst FILES = '+JSON.stringify(files)+';\n'+worker);
      console.log('PWA offline build '+build+': '+files.length+' files, '+bytes+' bytes (audio/video excluded)');
    }
  };
}
