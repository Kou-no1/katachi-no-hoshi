import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, join, sep } from 'node:path';
import { createRequire } from 'node:module';
import { setTimeout as delay } from 'node:timers/promises';

const { chromium }=createRequire(process.env.PLAYWRIGHT_PACKAGE||import.meta.url)('playwright');
const dist=resolve('dist'), output=resolve(process.env.CHECK_OUTPUT||'work/r01-release-browser/pwa');
await mkdir(output,{recursive:true});
const sw=await readFile(join(dist,'sw.js'),'utf8');
const build=JSON.parse(sw.match(/^const BUILD = (.+);$/m)[1]);
const files=JSON.parse(sw.match(/^const FILES = (.+);$/m)[1]);
const updated=build.slice(0,-1)+(build.endsWith('0')?'1':'0');
const expectedBytes=files.reduce((n,f)=>n+f.bytes,0);
assert.ok(expectedBytes<=12*1024*1024);
assert.ok(files.length>20);
for(const f of files){
  const bytes=await readFile(join(dist,f.path));
  assert.equal(bytes.length,f.bytes,f.path);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),f.sha,f.path);
  assert.equal('sha256-'+createHash('sha256').update(bytes).digest('base64'),f.integrity,f.path);
}
assert.ok(!files.some(f=>/\.(mp4|webm|mp3|wav|ogg|m4a)$/i.test(f.path)));
const nested='/katachi-no-hoshi/';
const revisions=new Set();
// Browser offline emulation alone may not stop a service worker's own network fetch.
// The origin independently rejects ALL requests during the offline phases.
const disconnected=new Set();
const tampered=new Set();
const served=new Map();
const denied=new Map();
const inc=(map,key)=>map.set(key,(map.get(key)||0)+1);
const count=(map,key)=>map.get(key)||0;
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.vtt':'text/vtt'};
const server=createServer(async(req,res)=>{
  try{
    const u=new URL(req.url,'http://127.0.0.1');
    const mount=u.pathname.startsWith(nested)?nested:'/';
    if(disconnected.has(mount)){
      inc(denied,mount);
      req.socket.destroy();
      return;
    }
    inc(served,mount);
    let relative=decodeURIComponent(u.pathname.slice(mount.length));
    if(relative==='unrelated.html'){res.writeHead(200,{'content-type':'text/plain','cache-control':'no-store'});return res.end('outside offline allowlist');}
    if(!relative||relative.endsWith('/'))relative+='index.html';
    const path=resolve(dist,relative);
    if(!path.startsWith(dist+sep)){res.writeHead(403);return res.end();}
    let data=relative==='sw.js'&&revisions.has(mount)?Buffer.from(sw.replace('const BUILD = '+JSON.stringify(build),'const BUILD = '+JSON.stringify(updated))):await readFile(path);
    if(tampered.has(mount)&&relative==='r01-motion/index.html') data=Buffer.concat([data,Buffer.from('<!-- QA corrupted asset -->')]);
    res.writeHead(200,{'content-type':mime[extname(path)]||'application/octet-stream','cache-control':'no-store','content-length':data.length});res.end(data);
  }catch{res.writeHead(404);res.end();}
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
const origin='http://127.0.0.1:'+server.address().port;
const results=[];
const failures=[];
const prefix='manabitane:katachi:r01-course:v1:attempt:';
const report=(text)=>{results.push(text);console.log('PASS PWA '+text);};
let browser;
// Wait for the worker's explicit readiness signal, not merely the controller state.
async function workerStatus(page, target='active'){
  return page.evaluate(async target=>{
    const registration=await navigator.serviceWorker.getRegistration();
    const worker=target==='waiting'?registration?.waiting:navigator.serviceWorker.controller;
    if(!worker)return null;
    return new Promise(resolve=>{
      const channel=new MessageChannel();
      const timer=setTimeout(()=>{channel.port1.close();resolve(null);},3000);
      channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data);};
      try{worker.postMessage({type:'KATACHI_OFFLINE_STATUS'},[channel.port2]);}
      catch{clearTimeout(timer);channel.port1.close();resolve(null);}
    });
  },target);
}
async function waitComplete(page,cacheName,site,target='active'){
  const expected=files.map(f=>new URL(f.path,site).href).sort();
  const until=Date.now()+90000;
  let last;
  do{
    const status=await workerStatus(page,target);
    const actual=await page.evaluate(async name=>(await (await caches.open(name)).keys()).map(r=>r.url).sort(),cacheName);
    last={status,actual:actual.length,missing:expected.filter(u=>!actual.includes(u)),extra:actual.filter(u=>!expected.includes(u))};
    if(status?.ready&&status.stored===expected.length&&status.total===expected.length&&!last.missing.length&&!last.extra.length)return last;
    await delay(250);
  }while(Date.now()<until);
  throw Error('Offline cache never completed: '+JSON.stringify(last));
}
async function visit(page,site,route,ready){
  const response=await page.goto(new URL(route,site).href);
  if(response)assert.equal(response.status(),200,route);
  await page.locator(ready).first().waitFor({state:'visible',timeout:30000});
}
async function suite(mount,width,label){
  const site=origin+mount, scope='katachi-pwa:v1:'+encodeURIComponent(site)+':';
  const cacheName=scope+build, newCache=scope+updated;
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',locale:'ja-JP',serviceWorkers:'allow'});
  let page=await context.newPage();
  const track=p=>p.on('pageerror',error=>failures.push(label+' '+error.message));
  track(page);
  // Seed this disposable browser once, using the v0.66 star and episode schema.
  const legacy={
    'katachi-planet:prototype:v1':JSON.stringify({version:1,completed:{'reconstruction-square':'四角いひろば'}}),
    'katachi-planet:portal:v2':JSON.stringify({version:2,migratedV1:true,epoch:'before67',episodes:[{
      key:'old-square',taskId:'reconstruction-square',version:1,seed:'',source:'portal',eligible:true,
      openedAt:1000,updatedAt:1001,checks:1,firstAnswer:'6',lastAnswer:'6',firstCorrect:true,correct:true,supported:false,hintLevel:0
    }]})
  };
  await page.addInitScript(data=>{
    if(window===top && performance.getEntriesByType('navigation')[0]?.type!=='reload' && !localStorage.getItem('katachi-planet:qa-preserve')){
      for(const [key,value] of Object.entries(data))if(localStorage.getItem(key)===null)localStorage.setItem(key,value);
    }
  },legacy);
  try{
    await visit(page,site,'#home','.home-entrances');
    await page.waitForFunction(async(url)=>{
      const registration=await navigator.serviceWorker.getRegistration();
      return registration?.active?.state==='activated'&&navigator.serviceWorker.controller?.scriptURL===url;
    },site+'sw.js',{timeout:90000});
    const complete=await waitComplete(page,cacheName,site);
    console.log(label+' explicit ready status '+JSON.stringify(complete.status));
    const inventory=await page.evaluate(async({cacheName,site})=>{
      const cache=await caches.open(cacheName);
      const list=await cache.keys();
      const manifest=await (await fetch(new URL('manifest.webmanifest',site))).json();
      const icons=[];
      for(const entry of manifest.icons){
        const bitmap=await createImageBitmap(await (await fetch(new URL(entry.src,site))).blob());
        icons.push([bitmap.width,bitmap.height]);bitmap.close();
      }
      await (await caches.open('another-manabitane-app-qa')).put(new URL('unrelated.html',site).href,new Response('preserve'));
      return {keys:list.map(r=>r.url),icons,manifest};
    },{cacheName,site});
    const expectedUrls=files.map(f=>new URL(f.path,site).href).sort();
    const actualUrls=[...inventory.keys].sort();
    const missing=expectedUrls.filter(u=>!actualUrls.includes(u));
    const extra=actualUrls.filter(u=>!expectedUrls.includes(u));
    console.log(label+' cache inventory '+actualUrls.length+'/'+expectedUrls.length+'; missing='+JSON.stringify(missing)+'; extra='+JSON.stringify(extra));
    await writeFile(join(output,label+'-inventory.json'),JSON.stringify({expectedUrls,actualUrls,missing,extra},null,2));
    assert.deepEqual(actualUrls,expectedUrls,'exact offline URL inventory');
    assert.ok(inventory.keys.every(k=>k.startsWith(site)));
    assert.ok(!inventory.keys.some(k=>/\.(mp4|webm|mp3|wav|ogg|m4a)$/i.test(k)));
    assert.deepEqual(inventory.icons,[[192,192],[512,512]]);
    assert.equal(inventory.manifest.scope,'./');
    assert.equal(inventory.manifest.start_url,'./#home');
    const status=await workerStatus(page);
    assert.equal(status.ready,true);
    assert.equal(status.stored,files.length);
    const mismatches=await page.evaluate(async({cacheName,site,files})=>{
      const cache=await caches.open(cacheName);
      const errors=[];
      for(let i=0;i<files.length;i+=12)await Promise.all(files.slice(i,i+12).map(async f=>{
        const r=await cache.match(new URL(f.path,site).href);
        if(!r){errors.push(f.path+' missing');return;}
        const bytes=await r.arrayBuffer();
        const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
        if(bytes.byteLength!==f.bytes||digest!==f.sha)errors.push(f.path+' integrity');
      }));
      return errors;
    },{cacheName,site,files});
    assert.deepEqual(mismatches,[],'actual cached bytes must match build');
    report(label+' install / '+files.length+' verified files / manifest icons');
    await page.evaluate(()=>localStorage.setItem('katachi-planet:qa-preserve','keep'));
    const servedBeforeOffline=count(served,mount);
    disconnected.add(mount);
    await context.setOffline(true);
    await page.reload();
    await page.locator('.home-entrances').waitFor();
    await page.waitForFunction(() => {
      const image = document.querySelector('[data-home-hero] picture img');
      return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0;
    });
    assert.equal(await page.locator('[data-hero-video]').getAttribute('src'),null,'offline hero uses its cached still without fetching video');
    assert.equal(await page.locator('[data-home-entrance]').count(),4,'offline hero preserves all theme entrances');
    await page.locator('[data-home-entrance][href="#check"]').click();
    await page.locator('[data-r01-guide="index"]').waitFor();
    assert.equal(await page.locator('[data-r01-topic]').count(),9);
    const pages=[
      ['r01-contrast/index.html?topic=left-right','#contrast [data-choice]'],
      ['r01-workshop/index.html?mode=points','#workshop [data-mode]'],
      ['r01-space/index.html?mode=net','#space [data-mode]'],
      ['r01-motion/index.html?mode=net','#scene'],
      ['r01-paper/index.html?unit=net','[data-pack-choice]'],
      ['r01-deep/index.html#r01/guide','#app .r01-player h1'],
      ['r01-course/index.html?course=turn','iframe.lesson-frame']
    ];
    for(const [route,ready] of pages)await visit(page,site,route,ready);
    await page.frameLocator('iframe.lesson-frame').locator('[data-act="hint"]').click();
    await page.waitForFunction(prefix=>Object.keys(localStorage).some(k=>k.startsWith(prefix)),prefix);
    await visit(page,site,'r01-course/index.html?view=records','.record-metrics');
    assert.equal(await page.locator('.record-metrics strong').first().innerText(),'1');
    await page.reload();await page.locator('.record-metrics').waitFor();
    assert.equal(await page.locator('.record-metrics strong').first().innerText(),'1');
    report(label+' offline home + all 7 R01 pages + actual hint record reload');
    await visit(page,site,'#check/net','[data-r01-guide="detail"]');
    assert.equal(await page.locator('details[data-r01-options]').getAttribute('open'),null);
    await page.locator('[data-r01-start="net"]').click();
    await page.locator('#course[data-entry-topic="net"] iframe.lesson-frame').waitFor();
    assert.equal(await page.locator('#course h1').innerText(),'はこの 向かいの面');
    await page.frameLocator('iframe.lesson-frame').locator('#space').waitFor();
    await page.locator('[data-topic-return]').click();
    await page.locator('[data-r01-start="net"]').waitFor();
    assert.equal(new URL(page.url()).hash,'#check/net');
    report(label+' offline selected-topic start and matching return');
    await visit(page,site,'#check/fold','[data-r01-step-choice="fold-two"]');
    await page.locator('[data-r01-step-choice="fold-two"]').click();
    await page.locator('#course[data-entry-topic="fold"] iframe.lesson-frame').waitFor();
    assert.equal(await page.locator('#course h1').innerText(),'2回 おって ひらく');
    assert.equal(await page.frameLocator('iframe.lesson-frame').locator('[data-act="two"]').getAttribute('aria-pressed'),'true');
    await page.locator('[data-topic-return]').click();
    await page.locator('[data-r01-step-choice="fold-two"]').waitFor();
    assert.equal(new URL(page.url()).hash,'#check/fold');
    report(label+' offline specific step selection and same-topic return');
    await visit(page,site,'#check/rotate','[data-r01-mini="rotate"] > summary');
    const beforeExample=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
    await page.locator('[data-r01-mini="rotate"] > summary').click();
    for(const stage of ['1','2','0']){
      await page.locator('[data-mini-stage="'+stage+'"]').click();
      assert.equal(await page.locator('[data-mini-display]').getAttribute('data-stage'),stage);
    }
    assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),beforeExample);
    report(label+' offline mini lab prediction, reveal and reset without saved writes');
    await page.locator('[data-r01-quiz="rotate"] > summary').click();
    await page.locator('[data-quiz-choice="A"]').click();
    await page.locator('[data-quiz-check]').click();
    assert.equal(await page.locator('[data-quiz-feedback]').getAttribute('data-status'),'retry');
    await page.locator('[data-quiz-choice="B"]').click();
    await page.locator('[data-quiz-check]').click();
    assert.equal(await page.locator('[data-quiz-feedback]').getAttribute('data-status'),'correct');
    await page.locator('[data-quiz-next]').click();
    assert.equal(await page.locator('[data-quiz-level="1"]').getAttribute('aria-pressed'),'true');
    assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),beforeExample);
    report(label+' offline mini quiz wrong, hint, correct and next without saved writes');
    for(const [topic,correct] of [['lines','B'],['compose','B'],['fold','A'],['blocks','B']]){
      await visit(page,site,'#check/'+topic,'[data-r01-quiz="'+topic+'"] > summary');
      await page.locator('[data-r01-quiz="'+topic+'"] > summary').click();
      await page.locator('[data-quiz-choice="'+correct+'"]').click();
      await page.locator('[data-quiz-check]').click();
      assert.equal(await page.locator('[data-quiz-feedback]').getAttribute('data-status'),'correct');
      assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),beforeExample);
    }
    report(label+' offline all four new mini quiz topics without record writes');
    await visit(page,site,'#check/rotate','[data-r01-quiz="rotate"] > summary');
    await page.locator('[data-r01-quiz="rotate"] > summary').click();
    const original=await page.locator('[data-quiz-figure] svg').getAttribute('aria-label');
    for(const [v,answer] of [[1,'A'],[2,'C']]){
      await page.locator('[data-quiz-variant]').click();
      assert.equal(await page.locator('[data-quiz-variant-label]').getAttribute('data-variant'),String(v));
      await page.locator('[data-quiz-choice="'+answer+'"]').click();
      await page.locator('[data-quiz-check]').click();
      assert.equal(await page.locator('[data-quiz-feedback]').getAttribute('data-status'),'correct');
    }
    await page.locator('[data-quiz-variant]').click();
    assert.equal(await page.locator('[data-quiz-figure] svg').getAttribute('aria-label'),original);
    assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),beforeExample);
    report(label+' offline different figure cycle and answers without writes');
    await page.locator('[data-quiz-guide] > summary').click();
    await page.locator('[data-guide-choice="1"]').click();
    assert.equal(await page.locator('[data-guide-stage]').getAttribute('data-guide-status'),'retry');
    await page.locator('[data-guide-choice="0"]').click();
    assert.equal(await page.locator('[data-guide-stage]').getAttribute('data-guide-status'),'correct');
    await page.locator('[data-guide-next]').click();
    assert.equal(await page.locator('[data-guide-stage]').getAttribute('data-guide-stage'),'1');
    await page.locator('[data-guide-choice="1"]').click();
    assert.equal(await page.locator('[data-guide-stage]').getAttribute('data-guide-status'),'correct');
    await page.locator('[data-guide-next]').click();
    assert.equal(await page.locator('[data-quiz-guide]').evaluate(el=>el.open),false);
    assert.equal(await page.locator('[data-quiz-check]').isDisabled(),true);
    await page.locator('[data-quiz-choice="B"]').click();await page.locator('[data-quiz-check]').click();
    assert.equal(await page.locator('[data-quiz-feedback]').getAttribute('data-status'),'correct');
    assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),beforeExample);
    report(label+' offline optional two-step scaffold and independent main answer');
    await visit(page,site,'#check/fold','[data-r01-quiz="fold"] > summary');
    await page.locator('[data-r01-quiz="fold"] > summary').click();
    await page.locator('[data-quiz-level="2"]').click();
    await page.locator('[data-visual-hint] > summary').click();
    assert.equal(await page.locator('[data-visual-hint-frame]').getAttribute('data-hint-holes'),'1');
    for(const holes of [2,4]){
     await page.locator('[data-visual-next]').click();
     assert.equal(await page.locator('[data-visual-hint-frame]').getAttribute('data-hint-holes'),String(holes));
    }
    assert.equal(await page.locator('[data-visual-next]').isDisabled(),true);
    await page.locator('[data-visual-prev]').click();
    assert.equal(await page.locator('[data-visual-hint-frame]').getAttribute('data-hint-holes'),'2');
    await page.locator('[data-visual-close]').click();
    assert.equal(await page.locator('[data-quiz-check]').isDisabled(),true);
    await page.locator('[data-quiz-choice="C"]').click();await page.locator('[data-quiz-check]').click();
    assert.equal(await page.locator('[data-quiz-feedback]').getAttribute('data-status'),'correct');
    assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),beforeExample);
    report(label+' offline manually unfolded visual hint and independent answer');
    for(const [topic,last,answer] of [['net',2,'B'],['blocks',4,'B']]){
     await visit(page,site,'#check/'+topic,'[data-r01-quiz="'+topic+'"] > summary');
     await page.locator('[data-r01-quiz="'+topic+'"] > summary').click();
     await page.locator('[data-visual-hint] > summary').click();
     for(let i=1;i<=last;i++){
      await page.locator('[data-visual-next]').click();
      assert.equal(await page.locator('[data-visual-hint-frame]').getAttribute('data-hint-step'),String(i));
     }
     assert.equal(await page.locator('[data-visual-next]').isDisabled(),true);
     assert.equal(await page.locator('[data-visual-hint-frame]').getAttribute(topic==='net'?'data-hint-fold-angle':'data-hint-blocks'),topic==='net'?'90':'6');
     await page.locator('[data-visual-close]').click();
     assert.equal(await page.locator('[data-quiz-check]').isDisabled(),true);
     await page.locator('[data-quiz-choice="'+answer+'"]').click();await page.locator('[data-quiz-check]').click();
     assert.equal(await page.locator('[data-quiz-feedback]').getAttribute('data-status'),'correct');
     assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),beforeExample);
    }
    report(label+' offline spatial block layers and cube folding without writes');
    for(const [topic,attribute,value,answer] of [['left-right','data-hint-mark','2,0','B'],['lines','data-hint-dots','1','B'],['compose','data-hint-placed','1','B']]){
     await visit(page,site,'#check/'+topic,'[data-r01-quiz="'+topic+'"] > summary');
     await page.locator('[data-r01-quiz="'+topic+'"] > summary').click();
     await page.locator('[data-visual-hint] > summary').click();
     for(let i=1;i<=2;i++){
      await page.locator('[data-visual-next]').click();
      assert.equal(await page.locator('[data-visual-hint-frame]').getAttribute('data-hint-step'),String(i));
     }
     assert.equal(await page.locator('[data-visual-hint-frame]').getAttribute(attribute),value);
     assert.equal(await page.locator('[data-visual-next]').isDisabled(),true);
     await page.locator('[data-visual-close]').click();
     assert.equal(await page.locator('[data-quiz-check]').isDisabled(),true);
     await page.locator('[data-quiz-choice="'+answer+'"]').click();await page.locator('[data-quiz-check]').click();
     assert.equal(await page.locator('[data-quiz-feedback]').getAttribute('data-status'),'correct');
     assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),beforeExample);
    }
    report(label+' offline remaining three visual hint topics without writes');
    await visit(page,site,'#check/rotate','[data-r01-mix] > summary');
    const beforeMix=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
    await page.locator('[data-r01-mix] > summary').click();
    await page.locator('[data-mix-choice="right"]').click();await page.locator('[data-mix-check]').click();
    assert.equal(await page.locator('[data-mix-count]').getAttribute('data-count'),'1');
    await page.locator('[data-mix-next]').click();
    await page.locator('[data-mix-choice="mirror"]').click();await page.locator('[data-mix-check]').click();
    assert.equal(await page.locator('[data-mix-count]').getAttribute('data-count'),'2');
    assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),beforeMix);
    report(label+' offline mixed rotation and reflection, two correct answers without saved writes');
    const beforeFamily=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
    await visit(page,site,'r01-family-paper/index.html?sheet=mirror','[data-family-count]');
    await page.locator('[data-family-choice="mirror"][aria-pressed="true"]').waitFor();
    assert.equal(await page.locator('.page:not([hidden])').count(),1);
    await page.locator('[data-family-output="answers"]').click();
    assert.equal(await page.locator('.page:not([hidden])').getAttribute('data-family-side'),'answers');
    await page.locator('[data-family-color="mono"]').click();
    assert.ok(await page.locator('body').evaluate(e=>e.classList.contains('mono')));
    assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),beforeFamily);
    report(label+' offline family C selection and answer page without writes');
    await page.locator('[data-family-cycle="try"]').click();
    await page.locator('[data-r01-paper-return-focus]').waitFor();
    assert.equal(await page.locator('[data-quiz-level="1"]').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('[data-quiz-variant-label]').getAttribute('data-variant'),'1');
    await page.locator('[data-quiz-choice="A"]').click();await page.locator('[data-quiz-check]').click();
    assert.equal(await page.locator('[data-quiz-trail-count]').getAttribute('data-completed'),'1');
    assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),beforeFamily);
    report(label+' offline paper-to-digital followup starts the correct drawing and does not write records');
    const beforeSecrets=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
    await visit(page,site,'#block-secrets','[data-secret-predict="8"]');
    await page.locator('[data-secret-predict="8"]').click();
    await page.locator('[data-secret-confirm]').click();
    assert.match(await page.locator('[data-secret-equation]').textContent(),/= 8こ$/);
    await page.locator('[data-secret-gap]').fill('30');
    assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),beforeSecrets);
    report(label+' offline block secrets: predict, separate and verify without record writes');
    const beforeProjection=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
    await visit(page,site,'#projection-lab','[data-ray-mode][data-mode="2d"]');
    await page.locator('[data-ray-prediction="2"]').click();await page.locator('[data-ray-reveal]').click();
    assert.equal(await page.locator('[data-ray-feedback]').getAttribute('data-count'),'2');
    await page.locator('[data-ray-camera="top"]').click();
    await page.locator('[data-ray-all]').click();
    assert.equal(await page.locator('[data-ray-stage] svg').count(),1);
    assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),beforeProjection);
    report(label+' offline projection observation and isolation without record writes');
    const beforeNetTrace=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
    await visit(page,site,'#net-atlas','[data-net-render-mode][data-mode="2d"]');
    await page.locator('[data-net-predict]').click();
    await page.locator('[data-net-choice="6"]').click();await page.locator('[data-net-check]').click();
    assert.equal(await page.locator('[data-net-feedback]').getAttribute('data-correct'),'true');
    await page.locator('[data-net-fold-step="100"]').click();
    // Force the no-WebGL path after offline lazy module loading.
    await page.evaluate(()=>{const get=HTMLCanvasElement.prototype.getContext;window.__restoreNetContext=()=>{HTMLCanvasElement.prototype.getContext=get;delete window.__restoreNetContext;};HTMLCanvasElement.prototype.getContext=function(type,...args){return String(type).includes('webgl')?null:get.call(this,type,...args);};});
    await page.locator('[data-net-3d]').click();await page.locator('[data-net-render-mode][data-mode="2d"]').waitFor();
    assert.equal(await page.locator('[data-fold]').inputValue(),'100');
    assert.equal(await page.locator('[data-net-feedback]').getAttribute('data-correct'),'true');
    assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),beforeNetTrace);
    await page.evaluate(()=>window.__restoreNetContext?.());
    report(label+' offline net trace, lazy 3D fallback and preserved answer');
    const beforeSection=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
    await visit(page,site,'#section-lab','[data-cut-render-mode][data-mode="2d"]');
    await page.locator('[data-cut-choice="3"]').click();await page.locator('[data-cut-check]').click();
    assert.equal(await page.locator('[data-cut-feedback]').getAttribute('data-correct'),'true');
    await page.locator('[data-cut-mode="observe"]').click();
    await page.locator('[data-cut-step="50"]').click();
    assert.equal(await page.locator('[data-cut-result-text]').getAttribute('data-vertices'),'6');
    assert.equal(await page.locator('[data-cut-result-text]').getAttribute('data-area'),'5.196');
    await page.evaluate(()=>{const get=HTMLCanvasElement.prototype.getContext;window.__restoreSectionContext=()=>{HTMLCanvasElement.prototype.getContext=get;delete window.__restoreSectionContext;};HTMLCanvasElement.prototype.getContext=function(type,...args){return String(type).includes('webgl')?null:get.call(this,type,...args);};});
    await page.locator('[data-cut-3d]').click();await page.locator('[data-cut-render-mode][data-mode="2d"]').waitFor();
    assert.equal(await page.locator('[data-cut-position]').inputValue(),'50');
    assert.equal(await page.locator('[data-cut-result-text]').getAttribute('data-area'),'5.196');
    await page.evaluate(()=>window.__restoreSectionContext?.());
    assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),beforeSection);
    report(label+' offline continuous section observation and lazy 3D fallback');
    await visit(page,site,'#reconstruction','[data-reconstruction-column="0"]');
    const beforeReconstruction=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
    await page.locator('[data-reconstruction-2d]').click();
    await page.locator('[data-reconstruction-compare]').click();
    await page.locator('[data-reconstruction-compare-cell="6"]').click();
    assert.equal(await page.locator('[data-reconstruction-column][data-reconstruction-ray="true"]').count(),3);
    await page.locator('[data-reconstruction-view="top"]').click();
    const buildSurface=page.locator('#reconstruction-mine svg');
    const buildRect=await buildSurface.boundingBox();
    const step=Math.min(buildRect.width,buildRect.height)/4.5;
    await buildSurface.click({position:{x:buildRect.width/2-step,y:buildRect.height/2-step}});
    assert.equal(await page.locator('[data-reconstruction-column="0"] strong').innerText(),'1');
    assert.equal(await page.locator('[data-reconstruction-compare-count]').getAttribute('data-missing'),'2');
    assert.equal(await page.locator('#reconstruction-mine svg').count(),1);
    assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),beforeReconstruction);
    report(label+' offline three-view comparison and board edits without award or persistence');
    await visit(page,site,'#task/el-missing-tiles?seed=4&view=check','[data-number]');
    await page.locator('[data-number]').fill('４');
    await page.reload();await page.locator('[data-number]').waitFor();
    assert.equal(await page.locator('[data-number]').inputValue(),'４');
    const untouched=await page.evaluate(async url=>{
      try{await fetch(url);return false;}catch{return true;}
    },site+'unrelated.html');
    assert.equal(untouched,true,'unknown routes must not be replaced by cached app shell');
    await visit(page,site,'#task/reconstruction-corner?view=check&seed=0','.rp[data-step=predict]');
    const practice=page.locator('.rp');
    const press=async a=>practice.locator('[data-do="'+a+'"]').first().click();
    await press('pick');await press('confirm');
    await practice.locator('.rp-tools').evaluate(el=>{el.open=true;});
    for(const i of [0,0,1,3])await practice.locator('[data-i="'+i+'"]').click();
    for(const a of ['check','explain','reason','paper'])await press(a);
    await practice.locator('[data-value="4"]').click();await press('confirm');await press('finish');
    await page.locator('.rp[data-step=end]').waitFor();
    const practiceKeys=await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('katachi-planet:portal:v2:')&&JSON.parse(localStorage[k]).taskId==='reconstruction-corner'));
    assert.ok(practiceKeys.length>=2);
    report(label+' offline build, reasoning and paper completed');
    report(label+' offline original answer-draft reload and unknown route isolation');
    await visit(page,site,'#task/el-missing-tiles?seed=4&view=check','[data-number]');
    assert.equal(await page.locator('[data-number]').inputValue(),'４');
    const evicted=site+'r01-motion/index.html';
    assert.equal(await page.evaluate(async({cacheName,evicted})=>(await caches.open(cacheName)).delete(evicted),{cacheName,evicted}),true);
    const incomplete=await workerStatus(page);
    assert.equal(incomplete.ready,false);
    assert.equal(incomplete.missing,1);
    const offlineMissing=await page.evaluate(async url=>{const r=await fetch(url,{cache:'no-store'});return {status:r.status,body:await r.text()};},evicted);
    assert.equal(offlineMissing.status,503);
    assert.match(offlineMissing.body,/まだオフラインで利用できません/);
    assert.equal(count(served,mount),servedBeforeOffline,'offline tests must not succeed through the origin');
    console.log(label+' offline origin served=0; blocked requests='+count(denied,mount));
    disconnected.delete(mount);
    await context.setOffline(false);
    // A changed CDN response must not silently replace the currently active build.
    tampered.add(mount);
    const corrupted=await page.evaluate(async url=>{const r=await fetch(url,{cache:'no-store'});return {status:r.status,body:await r.text()};},evicted);
    assert.equal(corrupted.status,503);
    assert.match(corrupted.body,/まだオフラインで利用できません/);
    assert.equal(await page.evaluate(async({cacheName,evicted})=>Boolean(await (await caches.open(cacheName)).match(evicted)),{cacheName,evicted}),false);
    tampered.delete(mount);
    report(label+' server-side network cutoff and corrupted online asset rejected');
    await visit(page,site,'r01-motion/index.html?mode=net','#scene');
    assert.equal(await page.evaluate(async({cacheName,evicted})=>Boolean(await (await caches.open(cacheName)).match(evicted)),{cacheName,evicted}),true);
    await visit(page,site,'#task/el-missing-tiles?seed=4&view=check','[data-number]');
    assert.equal(await page.locator('[data-number]').inputValue(),'４');
    report(label+' eviction detected, online verified repair, draft preserved');
    await context.setOffline(false);
    const snapshot=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])));
    revisions.add(mount);
    await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();});
    await page.waitForFunction(async()=>Boolean((await navigator.serviceWorker.getRegistration())?.waiting),null,{timeout:90000});
    await waitComplete(page,newCache,site,'waiting');
    assert.equal(await page.locator('[data-number]').inputValue(),'４','waiting update must not reload the active exercise');
    const names=await page.evaluate(()=>caches.keys());
    assert.ok(names.includes(cacheName)&&names.includes(newCache));
    assert.ok(names.includes('another-manabitane-app-qa'));
    report(label+' update waits for running lesson; old and new builds coexist');
    await page.close();
    // Observe cache cleanup from the worker, without opening a new controlled document prematurely.
    let activated=false;
    for(let i=0;i<80&&!activated;i++){
      for(const worker of context.serviceWorkers()){
        try{activated=await worker.evaluate(async({cacheName,newCache})=>{
          const keys=await caches.keys();return !keys.includes(cacheName)&&keys.includes(newCache)&&keys.includes('another-manabitane-app-qa');
        },{cacheName,newCache});}catch{}
        if(activated)break;
      }
      if(!activated)await delay(250);
    }
    assert.ok(activated,'new worker activates and removes only its prior version after old tab closes');
    page=await context.newPage();track(page);
    await visit(page,site,'#task/el-missing-tiles?seed=4&view=check','[data-number]');
    assert.equal(await page.locator('[data-number]').inputValue(),'４');
    const after=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])));
    for(const [key,value] of Object.entries(legacy))assert.equal(after[key],value,'keep v0.66 '+key);
    for(const key of practiceKeys)assert.equal(after[key],snapshot[key],'preserve practice record '+key);
    for(const [key,value] of Object.entries(snapshot)){
      // Opening a task may legitimately refresh resume/opened timestamps. No learning data is erased.
      assert.ok(Object.hasOwn(after,key),'missing saved key '+key);
      if(key.startsWith(prefix)||key==='katachi-planet:qa-preserve')assert.equal(after[key],value,key);
    }
    await waitComplete(page,newCache,site);
    const servedBeforeFinal=count(served,mount);
    disconnected.add(mount);
    await context.setOffline(true);
    await page.reload();await page.locator('[data-number]').waitFor();
    assert.equal(await page.locator('[data-number]').inputValue(),'４');
    assert.equal(count(served,mount),servedBeforeFinal,'updated build must load without the origin');
    report(label+' activated update preserves draft, course records, sibling app cache; offline again');
    await page.screenshot({path:join(output,label+'.png')});
  }finally{disconnected.delete(mount);tampered.delete(mount);await context.close();}
}
try{
  browser=await chromium.launch({headless:true});
  await suite('/',390,'root-390');
  await suite(nested,768,'nested-768');
  assert.deepEqual(failures,[],'application exceptions');
  console.log('PWA gate passed: '+results.length+' scenarios; '+files.length+' files / '+expectedBytes+' bytes (video excluded)');
}catch(error){console.error(error);process.exitCode=1;}
finally{
  await writeFile(join(output,'report.json'),JSON.stringify({results,failures,build,files:files.length,bytes:expectedBytes,passed:process.exitCode!==1},null,2));
  await browser?.close();await new Promise(ok=>server.close(ok));
}
