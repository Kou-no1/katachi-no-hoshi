import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, join, extname } from 'node:path';
const maxBytes = 12 * 1024 * 1024;
const safeExtensions = new Set(['.html','.js','.mjs','.css','.json','.webmanifest','.svg','.png','.jpg','.jpeg','.webp','.avif','.ico','.woff','.woff2','.ttf','.vtt','.srt','.txt','.wasm']);
const required = ['index.html','manifest.webmanifest','pwa/icon-192.png','pwa/icon-512.png','pwa/icon-180.png','r01-family-paper/index.html','r01-family-paper/worksheets.mjs', ...['contrast','course','deep','motion','paper','space','workshop'].map(s=>'r01-'+s+'/index.html')];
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
const assetUrl = entry => new URL(entry.path,SCOPE).href;
const expected = new Set(FILES.map(assetUrl));
const integrityRequest = entry => new Request(assetUrl(entry),{cache:'reload',credentials:'same-origin',redirect:'error',integrity:entry.integrity});
async function verifiedResponse(entry) {
  const response = await fetch(integrityRequest(entry));
  if (!response.ok || response.redirected || response.type==='opaque') throw Error('Missing offline asset: '+entry.path);
  const bytes = await response.clone().arrayBuffer();
  if (bytes.byteLength!==entry.bytes || hex(await crypto.subtle.digest('SHA-256',bytes))!==entry.sha) throw Error('Version mismatch: '+entry.path);
  return response;
}
async function inventory(cache) {
  const keys = new Set((await cache.keys()).map(req=>req.url));
  const missing = FILES.filter(entry=>!keys.has(assetUrl(entry)));
  return {missing, extra:[...keys].filter(key=>!expected.has(key)), count:keys.size};
}
async function populate(cache, list) {
  // Cache.addAll is a single batch operation; SRI rejects mismatched asset bytes.
  // Unlike sequential puts, a failed batch cannot leave a partially populated release.
  if(list.length) await cache.addAll(list.map(integrityRequest));
}
async function verifyStored(cache) {
  await ensureComplete(cache);
  for(let i=0;i<FILES.length;i+=12){
    await Promise.all(FILES.slice(i,i+12).map(async entry=>{
      const response=await cache.match(assetUrl(entry));
      if(!response)throw Error('Offline asset absent after batch: '+entry.path);
      const data=await response.arrayBuffer();
      if(data.byteLength!==entry.bytes||hex(await crypto.subtle.digest('SHA-256',data))!==entry.sha)
        throw Error('Offline asset integrity check failed: '+entry.path);
    }));
  }
}
async function ensureComplete(cache) {
  let state=await inventory(cache);
  if(state.missing.length) {
    await populate(cache,state.missing);
    state=await inventory(cache);
  }
  if(state.missing.length || state.extra.length)
    throw Error('Incomplete offline cache: '+state.count+'/'+FILES.length+'; missing '+state.missing.slice(0,12).map(e=>e.path).join(', ')+'; extra '+state.extra.slice(0,12).join(', '));
}
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try {
      await populate(cache,FILES);
      await verifyStored(cache);
    } catch (error) {
      await caches.delete(CACHE);
      console.error('Offline install failed',error);
      throw error;
    }
    // No skipWaiting: running lessons stay on their version.
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const cache=await caches.open(CACHE);
    await ensureComplete(cache);
    for(const name of await caches.keys()) if(name.startsWith(PREFIX) && name!==CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if(event.data?.type!=='KATACHI_OFFLINE_STATUS' || !event.ports?.[0]) return;
  const clientUrl=event.source?.url;
  if(!clientUrl || !clientUrl.startsWith(SCOPE.href)) return;
  const port=event.ports[0];
  event.waitUntil((async()=>{
    try{
      const cache=await caches.open(CACHE);
      const state=await inventory(cache);
      port.postMessage({build:BUILD,ready:state.missing.length===0&&state.extra.length===0,stored:state.count,total:FILES.length,missing:state.missing.length});
    }catch{port.postMessage({build:BUILD,ready:false,stored:0,total:FILES.length,missing:FILES.length});}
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
    if(response) return response;
    // Repair only bytes belonging to this precise version; never mix old/new releases.
    const entry=entries.get(new URL(key).pathname.slice(SCOPE.pathname.length));
    try{
      const fresh=await verifiedResponse(entry);
      try{await cache.put(key,fresh.clone());}catch{/* storage may be full */}
      return fresh;
    }catch{
      return new Response('この教材はまだオフラインで利用できません。通信できる状態で開いてください。',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}});
    }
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
      if(new Set(names.map(n=>new URL(n,'https://offline.invalid/app/').href)).size!==names.length) throw Error('Duplicate offline asset URL');
      const files=[];
      for(const path of names){
        const data=await readFile(join(out,path));
        files.push({path,bytes:data.length,sha:digest(data),integrity:'sha256-'+createHash('sha256').update(data).digest('base64')});
      }
      const bytes=files.reduce((n,f)=>n+f.bytes,0);
      if(bytes>maxBytes) throw Error('Offline bundle exceeds 12 MiB: '+bytes);
      const build=digest(JSON.stringify(files)+worker).slice(0,24);
      await writeFile(join(out,'sw.js'),'/* generated from verified dist assets; do not edit */\nconst BUILD = '+JSON.stringify(build)+';\nconst FILES = '+JSON.stringify(files)+';\n'+worker);
      console.log('PWA offline build '+build+': '+files.length+' files, '+bytes+' bytes (audio/video excluded)');
    }
  };
}
