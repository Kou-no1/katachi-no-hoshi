// Regression gate for the built site. Never contact production or upload learning records.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { resolve, join, extname, sep } from 'node:path';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';

const { chromium } = createRequire(process.env.PLAYWRIGHT_PACKAGE || import.meta.url)('playwright');
const dist = resolve('dist'), output = resolve(process.env.CHECK_OUTPUT || 'work/r01-release-browser');
const mount = '/katachi-no-hoshi/';
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.mp4':'video/mp4','.webm':'video/webm','.vtt':'text/vtt; charset=utf-8','.woff2':'font/woff2'};
await mkdir(output,{recursive:true});
const server = createServer(async (req,res)=>{
  try {
    let pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
    if(pathname.startsWith(mount)) pathname='/'+pathname.slice(mount.length);
    if(pathname==='/favicon.ico'){res.writeHead(204);return res.end();}
    const file=resolve(dist,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
    if(!file.startsWith(dist+sep)) {res.writeHead(403);return res.end();}
    const {size}=await stat(file);
    const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
    const start=range?Number(range[1]):0,end=range&&range[2]?Math.min(size-1,Number(range[2])):size-1;
    if(start>end||start>=size){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end();}
    const headers={'Content-Type':mime[extname(file)]||'application/octet-stream','Content-Length':end-start+1,'Accept-Ranges':'bytes','Cache-Control':'no-store'};
    if(range)headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
    res.writeHead(range?206:200,headers);
    if(req.method==='HEAD')return res.end();
    const stream=createReadStream(file,{start,end});res.on('close',()=>stream.destroy());stream.on('error',()=>res.destroy());stream.pipe(res);
  }catch{if(!res.headersSent)res.writeHead(404);res.end();}
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
const origin='http://127.0.0.1:'+server.address().port;
const base=origin+'/';
const errors=[],results=[];
let browser;
const prefix='manabitane:katachi:r01-course:v1:attempt:';
const topicIds=['lines','left-right','compose','rotate','mirror','fold','blocks','net','school'];
const deepModes=['point','edge','direction','junction','parts','path','person','move','position','self','opposed','limb','mirror-distance','mirror-shape','rotate-shape','fold-one','fold-two','hidden-blocks','support-blocks','view-grid','net-opposite','net-adjacent','diagonal-fold','hand-surface','split-tiles','join-tiles','contour-detail','overlap-trace','slide-shape','diagonal-double','copy-visible','copy-hidden','curve-build','net-build'];
const report=(name)=>{results.push(name);console.log('PASS '+name);};
async function track(page){
  page.on('pageerror',e=>errors.push(page.url()+' '+e.message));
  page.on('response',r=>{if(r.url().startsWith(origin+'/')&&r.status()>=400)errors.push(r.status()+' '+r.url());});
  return page;
}
async function visit(page,site,route,selector){
  const response=await page.goto(new URL(route,site).href);
  if(response)assert.equal(response.status(),200,route);
  await page.locator(selector).first().waitFor({state:'visible'});
}
async function clickLink(page,selector,ready){
  const a=page.locator(selector).first();
  await a.waitFor({state:'visible'});
  const href=await a.getAttribute('href');
  assert.ok(href,selector);
  const next=new URL(href,page.url());
  assert.equal(next.origin,origin);
  await a.click();
  await page.waitForURL(next.href);
  await page.locator(ready).first().waitFor({state:'visible'});
}
async function screenshot(page,name){await page.screenshot({path:join(output,name+'.png')});}
async function navSuite(site,width,label){
  const ctx=await browser.newContext({viewport:{width,height:900},hasTouch:width<1024,reducedMotion:'reduce',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
  const p=await track(await ctx.newPage());
  try{
    await visit(p,site,'#home','.home-entrances');
    await clickLink(p,'[data-home-entrance][href="#check"]','[data-r01-guide="index"]');
    assert.equal(await p.locator('[data-r01-topic]').count(),9);
    for(const id of topicIds){
      await clickLink(p,'[data-r01-topic="'+id+'"]','[data-r01-guide="detail"]');
      assert.equal(await p.locator('.r01g-step').count(),3);
      await clickLink(p,'.r01g-footer a[href="#check"]','[data-r01-guide="index"]');
    }
    report(label+' home + 9 guide topics round trip');
    await screenshot(p,label+'-guide');

    const targets=[
      ['left-right','contrast','#contrast [data-choice]','a[data-back]'],
      ['lines','workshop','#workshop [data-mode]','a[data-back]'],
      ['blocks','space','#space [data-mode]','a[data-back]'],
      ['net','motion','#scene','a[href="../#check"]'],
      ['left-right','course','#course iframe','a[href="../#check"]'],
      ['lines','paper','[data-pack-choice]','[data-app-links] a[href="../#home"]'],
      ['net','deep','#app .r01-player h1','a[href="../index.html#check"]']
    ];
    for(const [topic,kind,ready,back] of targets){
      await visit(p,site,'#check/'+topic,'[data-r01-guide="detail"]');
      await p.locator('details[data-r01-options] > summary').click();
      const entry = kind === 'course' ? '.r01g-course a[href^="./r01-course/index.html"]' :
        'details[data-r01-options] a[href^="./r01-'+kind+'/index.html"]';
      await clickLink(p,entry,ready);
      assert.ok(new URL(p.url()).pathname.includes('/r01-'+kind+'/'));
      if(kind==='paper'){
        assert.equal(await p.locator('.page:not([hidden])').count(),1);
        await p.locator('[data-pack-choice="review"]').click();
        await p.locator('[data-output="both"]').click();
        await p.locator('[data-color="mono"]').click();
        assert.equal(await p.locator('.page:not([hidden])').count(),2);
        assert.equal(await p.locator('.page[data-pack="review"]:not([hidden])').count(),2);
        assert.equal(await p.locator('body.mono').count(),1);
        await p.locator('[data-none]').click();
        assert.equal(await p.locator('.page:not([hidden])').count(),0);
        assert.equal(await p.locator('[data-print]').isDisabled(),true);
      }
      if(kind==='motion'){
        await p.locator('#progress').fill('100');
        assert.equal(await p.locator('#progress').inputValue(),'100');
        await p.locator('[data-act="reset"]').click();
        assert.equal(await p.locator('#progress').inputValue(),'0');
      }
      await clickLink(p,back,kind==='paper'?'.home-entrances':'[data-r01-guide]');
      report(label+' '+kind+' entry and return');
    }
    await visit(p,site,'#task/el-missing-tiles?seed=4&view=check','[data-number]');
    await p.locator('[data-number]').fill('４');
    await clickLink(p,'.el-links a[href^="#print/"]','.el-paper-v27');
    const seeds=await p.locator('[data-paper-group="student"] [data-paper-seed]').evaluateAll(xs=>xs.map(x=>x.dataset.paperSeed));
    assert.ok(seeds.length>0);
    await p.locator('label.el-paper-option:has(input[name="el-paper-scope"][value="both"])').click();
    assert.deepEqual(await p.locator('[data-paper-group="key"] [data-paper-seed]').evaluateAll(xs=>xs.map(x=>x.dataset.paperSeed)),seeds);
    await p.locator('label.el-paper-option:has(input[name="el-paper-scope"][value="key"])').click();
    assert.equal(await p.locator('[data-paper-group="student"]').count(),0);
    await screenshot(p,label+'-worksheet');
    await clickLink(p,'.el-paper-controls a[href^="#task/"]','[data-number]');
    assert.equal(new URL(p.url()).hash,'#task/el-missing-tiles?seed=4&view=check');
    assert.equal(await p.locator('[data-number]').inputValue(),'４');
    await p.reload();
    await p.locator('[data-number]').waitFor();
    assert.equal(await p.locator('[data-number]').inputValue(),'４');
    report(label+' existing worksheet scope, matched seeds, answer draft reload');
  }finally{await ctx.close();}
}
async function deepSuite(){
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  const p=await track(await ctx.newPage());
  try{
    for(const mode of deepModes){
      await visit(p,base+mount.slice(1),'r01-deep/index.html#r01/'+mode+'?seed=7','#app .r01-player h1');
      assert.doesNotMatch(await p.locator('#app h1').first().innerText(),/見つかりません/);
      assert.ok(await p.locator('#app button, #app [role="button"]').count()>0,mode);
    }
    report('34 recovered modes at actual nested URL (render only)');
    await screenshot(p,'deep-net-390');
  }finally{await ctx.close();}
}
async function waitRows(p,count){
  await p.waitForFunction(({prefix,count})=>Object.keys(localStorage).filter(k=>k.startsWith(prefix)).length===count,{prefix,count});
}
async function recordsSuite(){
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',locale:'ja-JP'});
  const p=await track(await ctx.newPage()),q=await track(await ctx.newPage());
  try{
    const site=base+mount.slice(1);
    await visit(p,site,'#task/el-missing-tiles?seed=4&view=check','[data-number]');
    await p.locator('[data-number]').fill('４');
    await p.locator('[data-act="submit"]').click();
    await p.locator('.clear-notice:not([hidden])').waitFor();
    await p.evaluate(()=>localStorage.setItem('katachi-planet:qa-preserve','keep'));
    const old=await p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('katachi-planet:')).map(k=>[k,localStorage.getItem(k)])));
    await visit(p,site,'r01-course/index.html?course=turn','iframe.lesson-frame');
    const frame=p.frameLocator('iframe.lesson-frame');
    await frame.locator('[data-act="hint"]').click();
    await waitRows(p,1);
    const prompt=await frame.locator('#question').innerText();
    const condition=await frame.locator('.condition strong').innerText();
    assert.match(prompt,/右手|左手/);
    const correct=(condition.includes('上')===prompt.includes('右手'))?'B':'A';
    await frame.locator('[data-choice="'+correct+'"]').click();
    await frame.locator('[data-act="check"]').click();
    await frame.locator('[data-choice="'+correct+'"].correct').waitFor();
    await waitRows(p,1);
    await visit(q,site,'r01-course/index.html?view=records','.record-metrics');
    assert.equal(await q.locator('.record-metrics strong').first().innerText(),'1');
    await q.reload();await q.locator('.record-metrics').waitFor();
    assert.equal(await q.locator('.record-metrics strong').first().innerText(),'1');
    report('course hint and answer saved once, reload and second-tab visibility');
    await q.getByText('記録の保存・消去',{exact:true}).click();
    q.once('dialog',d=>d.accept());
    await q.locator('[data-action="clear"]').click();
    await waitRows(q,0);
    await p.waitForFunction(()=>document.querySelector('#save-state')?.textContent.includes('別の画面で記録が消去'));
    await frame.locator('[data-act="compare"]').click();
    await frame.locator('[data-act="hint"]').click();
    await frame.locator('[data-act="hint"][disabled]').waitFor();
    await waitRows(p,0);
    assert.equal(await q.locator('.record-metrics strong').first().innerText(),'0');
    assert.deepEqual(await q.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('katachi-planet:')).map(k=>[k,localStorage.getItem(k)]))),old);
    await p.locator('[data-step="1"]').click();
    await p.frameLocator('iframe.lesson-frame').locator('[data-act="hint"]').click();
    await waitRows(p,1);
    await q.waitForFunction(()=>document.querySelector('.record-metrics strong')?.textContent==='1');
    await screenshot(q,'records-live-390');
    report('cross-tab deletion, stale attempt blocked, next attempt saved, existing keys unchanged');
  }finally{await ctx.close();}
}
async function existingAnswerDrafts(){
  await new Promise((ok,fail)=>{
    const child=spawn(process.execPath,['scripts/verify-answer-drafts.mjs'],{stdio:'inherit',env:{...process.env,CHECK_URL:base}});
    child.on('error',fail);child.on('exit',code=>code===0?ok():fail(Error('existing answer-draft browser regression exit '+code)));
  });
  report('existing daily and standalone answer draft browser regression');
}
try{
  browser=await chromium.launch({headless:true});
  for(const [site,label] of [[base,'root'],[base+mount.slice(1),'nested']]){
    for(const width of [320,390,768,1280])await navSuite(site,width,label+'-'+width);
  }
  await deepSuite();
  await recordsSuite();
  await existingAnswerDrafts();
  assert.deepEqual(errors,[],'browser exceptions / HTTP errors');
  console.log('R01 browser gate passed: '+results.length+' scenarios; 8 layout/mount combinations.');
}catch(e){
  console.error(e);process.exitCode=1;
}finally{
  await writeFile(join(output,'report.json'),JSON.stringify({results,errors,passed:process.exitCode!==1},null,2));
  await browser?.close();
  await new Promise(ok=>server.close(ok));
}
