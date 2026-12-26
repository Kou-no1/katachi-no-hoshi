// Release candidate route smoke gate: all registered tasks and movies in a built local site.
// Fresh browser context only. Does not submit answers, mark videos watched, or touch production.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { resolve, join, extname, sep } from 'node:path';
import { createRequire } from 'node:module';
import { createServer as viteServer } from 'vite';

const {chromium}=createRequire(process.env.PLAYWRIGHT_PACKAGE||import.meta.url)('playwright');
const label=process.env.CATALOG_MOUNT||'root';
assert.ok(['root','nested'].includes(label),'CATALOG_MOUNT must be root or nested');
const mount=label==='root'?'/':'/katachi-no-hoshi/';
const dist=resolve('dist'),output=resolve(process.env.CHECK_OUTPUT||'work/r01-full-catalog/'+label);
await mkdir(output,{recursive:true});
const vite=await viteServer({configFile:false,appType:'custom',server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});
let TASKS,MOVIES;
try{
 ({TASKS}=await vite.ssrLoadModule('/src/portal/catalog.ts'));
 ({MOVIES}=await vite.ssrLoadModule('/src/movies/catalog.ts'));
}finally{await vite.close();}
assert.equal(TASKS.length,416);
assert.equal(MOVIES.length,75);
assert.equal(new Set(TASKS.map(t=>t.id)).size,TASKS.length);
assert.equal(new Set(MOVIES.map(m=>m.id)).size,MOVIES.length);
assert.equal(MOVIES.filter(m=>m.mp4).length,18);
const taskIds=new Set(TASKS.map(t=>t.id)),movieIds=new Set(MOVIES.map(m=>m.id));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.mp4':'video/mp4','.webm':'video/webm','.vtt':'text/vtt; charset=utf-8','.srt':'application/x-subrip','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.wasm':'application/wasm'};
const server=createServer(async(req,res)=>{
 try{
  const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
  if(pathname==='/favicon.ico'){res.writeHead(204);return res.end();}
  if(!pathname.startsWith(mount)){res.writeHead(404);return res.end();}
  let relative=pathname.slice(mount.length);
  if(!relative||relative.endsWith('/'))relative+='index.html';
  const file=resolve(dist,relative);
  if(!file.startsWith(dist+sep)){res.writeHead(403);return res.end();}
  const info=await stat(file);
  if(!info.isFile()){res.writeHead(404);return res.end();}
  const size=info.size,range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
  const start=range?Number(range[1]):0,end=range?.[2]?Math.min(size-1,Number(range[2])):size-1;
  if(start>end||start>=size){res.writeHead(416,{'content-range':'bytes */'+size});return res.end();}
  const headers={'content-type':mime[extname(file)]||'application/octet-stream','content-length':end-start+1,'accept-ranges':'bytes','cache-control':'no-store'};
  if(range)headers['content-range']='bytes '+start+'-'+end+'/'+size;
  res.writeHead(range?206:200,headers);
  if(req.method==='HEAD')return res.end();
  const stream=createReadStream(file,{start,end});
  res.on('close',()=>stream.destroy());stream.on('error',()=>res.destroy());stream.pipe(res);
 }catch{if(!res.headersSent)res.writeHead(404);res.end();}
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
const origin='http://127.0.0.1:'+server.address().port,base=origin+mount;
const report={mount:label,expected:{tasks:TASKS.length,movies:MOVIES.length,mp4:MOVIES.filter(m=>m.mp4).length},tasks:[],movies:[],media:[],links:[],issues:[],ok:false};
const links=new Set();
let browser,context,page;
let active='';
function issue(kind,detail){report.issues.push({route:active,kind,detail:String(detail)});}
async function fresh(){
 await context?.close();
 context=await browser.newContext({viewport:{width:390,height:844},locale:'ja-JP',timezoneId:'Asia/Tokyo',reducedMotion:'reduce',serviceWorkers:'block'});
 page=await context.newPage();page.setDefaultTimeout(15000);
 page.on('pageerror',e=>issue('pageerror',e.message));
 page.on('response',r=>{if(r.url().startsWith(origin+'/')&&r.status()>=400)issue('HTTP '+r.status(),r.url());});
 // Establish the app document before holding a DOM handle across same-document hash changes.
 const response=await page.goto(base+'#home');
 assert.equal(response.status(),200);
 await page.locator('[data-home-entrance][href="#check"]').waitFor({state:'visible'});
}
async function openRoute(kind,id,query=''){
 active=kind+'/'+id;
 const previous=await page.evaluateHandle(()=>document.querySelector('#lab-content')?.firstElementChild??null);
 try{
  const response=await page.goto(base+'#'+kind+'/'+encodeURIComponent(id)+query);
  if(response)assert.equal(response.status(),200);
  // Require the old view to detach, so a hash change cannot accidentally pass using the last task.
  await page.waitForFunction(({previous,kind,id})=>{
   const host=document.querySelector('#lab-content');
   if(previous?.isConnected||document.body.dataset.page!==kind||!host?.children.length)return false;
   return decodeURIComponent(location.hash.split('?')[0])==='#'+kind+'/'+id;
  },{previous,kind,id});
  await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
  const view=await page.locator('#lab-content').evaluate(root=>{
   const copy=root.cloneNode(true);copy.querySelectorAll('rt,rp').forEach(e=>e.remove());
   return {text:copy.textContent.trim(),links:[...root.querySelectorAll('a[href^="#"]')].map(a=>a.getAttribute('href'))};
  });
  assert.ok(view.text.length>0,'empty exercise');
  assert.doesNotMatch(view.text,/この教材は見つかりません|この単元は見つかりません|教材をひらけませんでした|この動画は見つかりません/);
  view.links.forEach(h=>links.add(h));
 }finally{await previous.dispose();}
}
async function verifyAsset(href,ext){
 const url=new URL(href,page.url());
 assert.equal(url.origin,origin);
 assert.ok(url.pathname.startsWith(mount+'media/movies/'));
 assert.ok(url.pathname.endsWith('.'+ext));
 const head=await context.request.head(url.href);
 assert.equal(head.status(),200,url.href);
 assert.ok(Number(head.headers()['content-length'])>0,url.href);
 if(ext==='mp4'){
  assert.match(head.headers()['content-type'],/^video\/mp4/);
  const range=await context.request.get(url.href,{headers:{Range:'bytes=0-31'}});
  assert.equal(range.status(),206,url.href);
  assert.match(range.headers()['content-range'],/^bytes 0-31\/\d+$/);
  assert.equal((await range.body()).length,32);
  await range.dispose();
 }
 await head.dispose();
 return url.pathname.slice(mount.length);
}
try{
 browser=await chromium.launch({headless:true,args:['--disable-webgl'],executablePath:process.env.CHROME_PATH||undefined});
 for(let i=0;i<TASKS.length;i++){
  if(i%50===0)await fresh();
  const t=TASKS[i];
  await openRoute('task',t.id,'?view=check&seed=0');
  if(t.lab==='senior')await page.locator('.hs-sheet').first().waitFor({state:'visible'});
  report.tasks.push(t.id);
  if((i+1)%50===0||i===TASKS.length-1)console.log(label+' tasks '+(i+1)+'/'+TASKS.length);
 }
 for(let i=0;i<MOVIES.length;i++){
  if(i%25===0)await fresh();
  const m=MOVIES[i];
  await openRoute('movie',m.id);
  await page.locator('.film').waitFor({state:'visible'});
  assert.equal(await page.locator('.film a[href="#task/'+m.taskId+'?view=check"]').count()>0,true,'linked practice '+m.id);
  const thumb=await page.evaluate(async id=>{
   const image=new Image();image.src=new URL('movie-thumbs/'+id+'.png',document.baseURI).href;
   try{await image.decode();return image.naturalWidth>0&&image.naturalHeight>0;}catch{return false;}
  },m.id);
  assert.ok(thumb,'thumbnail '+m.id);
  const panel=page.locator('[data-file-panel]');
  assert.equal(await panel.count(),m.mp4?1:0,'MP4 metadata '+m.id);
  if(m.mp4){
   await panel.locator('summary').click();
   const native=panel.locator('video');
   await native.waitFor({state:'attached'});
   const assets={};
   for(const ext of ['mp4','vtt','srt','png']){
    const href=await panel.locator('a[download="'+m.id+'.'+ext+'"]').getAttribute('href');
    assets[ext]=await verifyAsset(href,ext);
   }
   assert.equal(await native.getAttribute('src'),new URL(assets.mp4,base).href);
   report.media.push({id:m.id,assets});
  }
  report.movies.push(m.id);
  if((i+1)%25===0||i===MOVIES.length-1)console.log(label+' movies '+(i+1)+'/'+MOVIES.length);
 }
 report.links=[...links].sort();
 for(const href of report.links){
  const [kind,rawId]=href.slice(1).split('?')[0].split('/');
  const id=decodeURIComponent(rawId||'');
  if(['task','print','proof','compass'].includes(kind)&&id&&!taskIds.has(id))issue('missing task link',href);
  if(kind==='movie'&&!movieIds.has(id))issue('missing movie link',href);
 }
 assert.equal(report.tasks.length,TASKS.length);
 assert.equal(report.movies.length,MOVIES.length);
 assert.equal(report.media.length,report.expected.mp4);
 assert.deepEqual(report.issues,[]);
 report.ok=true;
 console.log('Full catalog smoke passed: '+label+' '+report.tasks.length+' tasks, '+report.movies.length+' movies, '+report.media.length+' MP4 asset sets.');
}catch(e){
 issue('assertion',e.stack||e);
 throw e;
}finally{
 await context?.close();await browser?.close();
 server.closeAllConnections();await new Promise(ok=>server.close(ok));
 await writeFile(join(output,'report.json'),JSON.stringify(report,null,2)+'\n');
}
