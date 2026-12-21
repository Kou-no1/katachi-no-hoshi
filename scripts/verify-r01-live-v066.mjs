// Only interact with static lessons in a fresh, isolated profile.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(process.env.PLAYWRIGHT_PACKAGE)('playwright');
const url='https://manabitane.jp/katachi-no-hoshi/';
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  for (const width of [768,390]) {
    const page=await browser.newPage({viewport:{width,height:width===768?1024:844},hasTouch:true,locale:'ja-JP',reducedMotion:'reduce'});
    page.setDefaultTimeout(16000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.url().startsWith(url)&&r.status()>=400)errors.push(r.url()+' '+r.status());});
    const el=s=>page.locator(s);
    const snapshot=()=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
    const direct=width===390;
    const response=await page.goto(url+(direct?'#reconstruction':''),{waitUntil:'domcontentloaded'});
    assert.equal(response.status(),200);
    if(!direct){
      await el('[data-secret-entry]').tap();
      await el('[data-block-secrets][data-mode="3d"]').waitFor();
      await el('[data-block-secrets] a[href="#reconstruction"]').tap();
    }
    await el('[data-reconstruction-render-mode][data-mode="3d"]').waitFor();
    assert.equal(new URL(page.url()).hash,'#reconstruction');
    const before=await snapshot();
    const heightOf=i=>el('[data-reconstruction-column="'+i+'"] strong').innerText();
    const tap=async (surface,i)=>{
      const b=await surface.boundingBox();
      const u=Math.min(b.width,b.height)/4.5;
      await surface.tap({position:{x:b.width/2+(i%3-1)*u,y:b.height/2+(Math.floor(i/3)-1)*u}});
    };
    await el('[data-reconstruction-view="top"]').tap();
    const board=el('#reconstruction-mine canvas');
    for (const i of [0,0,1,3])await tap(board,i);
    assert.equal(await heightOf(0),'2');
    for (const d of ['front','side','top']) {
      const grid=el('[data-reconstruction-projection="'+d+'"] [role="img"]');
      const states=n=>grid.nth(n).locator('rect').evaluateAll(rs=>rs.map(r=>r.dataset.filled));
      const current=await states(1);
      assert.equal(current.filter(v=>v==='true').length,3);
      assert.deepEqual(current,await states(0));
    }
    await el('[data-reconstruction-action="remove"]').tap();
    await tap(board,0);
    assert.equal(await heightOf(0),'1');
    await el('#reconstruction-undo').tap();
    assert.equal(await heightOf(0),'2');
    await el('[data-reconstruction-2d]').tap();
    await tap(el('#reconstruction-mine svg'),3);
    assert.equal(await heightOf(3),'0');
    await el('[data-reconstruction-3d]').tap();
    await board.waitFor();
    await el('#reconstruction-undo').tap();
    assert.equal(await heightOf(3),'1');
    await el('[data-reconstruction-view="diagonal"]').tap();
    assert.equal(await el('[data-reconstruction-projection].is-match').count(),0);
    assert.deepEqual(await snapshot(),before);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    console.log('PASS live '+width+'px '+(direct?'deep link':'home > block secrets')+' > reconstruction: WebGL picking, projections, undo, 2D and 3D, no progress writes');
    await el('#reconstruction-check').tap();
    assert.equal(await el('[data-reconstruction-projection].is-match').count(),3);
    assert.deepEqual(errors,[]);
    console.log('PASS live '+width+'px explicit grading, no page or local asset errors');
    await page.close();
  }
} finally {await browser.close();}
