import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(process.env.PLAYWRIGHT_PACKAGE)('playwright');
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const origin='https://manabitane.jp/katachi-no-hoshi/', nested='',report=console.log;
async function practiceReview(){
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const href='#task/reconstruction-corner?view=check&seed=paper:2';
  const issues=[];
  page.on('pageerror',e=>issues.push(e.message));
  page.on('console',m=>{if(m.type()==='error')issues.push(m.text());});
  page.setDefaultTimeout(10000);
  try {
    await page.clock.setFixedTime(new Date('2026-12-21T03:00:00Z'));
    await page.goto(origin+nested+href);
    const paper=page.locator('.rp[data-step=paper]');
    const answer=async value=>{
      await paper.locator('[data-value="'+value+'"]').click();
      await paper.locator('[data-do=confirm]').click();
      await page.locator('.rp [data-do=finish]').waitFor();
    };
    await answer(4);
    await page.clock.setFixedTime(new Date('2026-12-22T03:00:00Z'));
    await page.goto(origin+nested+'#home');
    const retry=page.locator('.atlas-more a[href="'+href+'"]');
    await retry.click();
    assert.equal(new URL(page.url()).hash,href);
    await answer(5);
    await page.goto(origin+nested+'#home');
    await page.locator('[data-r01-home-topic]').first().waitFor();
    assert.equal(await retry.count(),0);
    assert.deepEqual(issues,[]);
    report('practice paper mistake, next-day review link and independent completion');
  } finally {await page.close();}
}

try {
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const root=page.locator('.rp'), act=k=>root.locator('[data-do="'+k+'"]');
 const at=s=>page.locator('.rp[data-step="'+s+'"]').waitFor();
 const snap=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 const save=false,heights='210100000',reason=2,answer=4;
 const response=await page.goto(origin+'#task/reconstruction-corner?view=check&seed=0');
 assert.equal(response.status(),200);
 await page.waitForTimeout(2500);
 console.log('diagnostic',page.url(),await page.locator('body').innerText().then(t=>t.slice(0,140).replaceAll('\n',' ')),await page.locator('script[src]').evaluateAll(ns=>ns.map(n=>n.src).join(',')),JSON.stringify(errors));
 if(!await root.count())await page.goto(origin+'?release=14e42a9#task/reconstruction-corner?view=check&seed=0');
 await at('predict');await act('pick').first().click();await act('confirm').click();await at('build');
 assert.equal(await root.getAttribute('data-mode'),'3d');
 
      await root.locator('.rp-tools').evaluate(el=>{el.open=true;});
      await root.evaluate((r,plan)=>{
        for(const [n,h] of Array.from(plan,Number).entries()){
          for(let k=0;k<h;k++)r.querySelector('[data-i="'+n+'"]').click();
        }
        if(r.querySelector('[data-plans=live],[aria-label^="いま。"]'))throw Error('unrequested comparison');
        r.querySelector('[data-do=check]').click();
      },heights);
      await at('success');await snap('success',save);
      await act('explain').click();await at('reason');await snap('reason',save);
      await act('reason').nth(reason-1).click();
      assert.equal(await root.locator('.rp-plans .rp-mark').count(),2);
      await snap('explanation',save);
      await act('paper').click();await at('paper');
      assert.equal(await root.locator('.rp-model,canvas,[data-help]').count(),0);
      await snap('paper',save);
      await root.locator('[data-value="'+answer+'"]').click();await act('confirm').click();
      await act('finish').waitFor();
      assert.ok((await root.locator('.rp-ask').textContent()).includes('✓'));
      await snap('answer',save);
      await act('finish').click();await at('end');await snap('end',save);
 await at('end');
 assert.deepEqual(errors,[]);
 report('PASS live 390px 3D predict build reason paper end');
 await practiceReview();
} finally {await browser.close()}
