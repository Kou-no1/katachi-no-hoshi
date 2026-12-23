import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(process.env.PLAYWRIGHT_PACKAGE)('playwright');
const browser=await chromium.launch(),origin='https://manabitane.jp/katachi-no-hoshi/',nested='';
async function connected(width,hardware){
  const context=await browser.newContext({viewport:{width,height:width===820?1180:width>=1366?768:844},locale:'ja-JP',reducedMotion:'reduce'});
  const page=await context.newPage();
  page.setDefaultTimeout(8000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const site=origin+nested;
  const q=s=>page.locator(s);
  async function snap(name){
    await page.evaluate(()=>document.fonts.ready);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+name+' '+width);
    if(width>=390&&hardware)await page.screenshot({path:join(output,'v068-'+width+'-'+name+'.png'),fullPage:name!=='success'});
  }
  try{
    if(!hardware)await page.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:get.call(this,type,...args)};
    });
    await page.goto(site+'#home');
    await q('.home-growth-empty').waitFor();
    const course=await page.context().newPage();
    course.on('pageerror',e=>errors.push(e.message));
    await course.goto(site+'r01-course/index.html?topic=left-right');
    const frame=course.frameLocator('iframe.lesson-frame');
    for(let i=0;i<2;i++){
      if(i)await frame.locator('[data-act=compare]').click();
      const prompt=await frame.locator('#question').innerText();
      const condition=await frame.locator('.condition strong').innerText();
      const correct=(condition.includes('上')===prompt.includes('右手'))?'B':'A';
      await frame.locator('[data-choice="'+correct+'"]').click();
      await frame.locator('[data-act=check]').click();
      await frame.locator('[data-choice="'+correct+'"].correct').waitFor();
    }
    await course.locator('#advice-buttons a[href="../#records"]').waitFor();
    await course.close();
    await q('.atlas-resume a[href*="step=left-right"]').waitFor();
    assert.equal(await q('.home-growth-counts dd').first().textContent(),'1こ');
    await page.goto(site+'#task/el-split-shape?seed=0&view=check');
    const panel=q('.clear-notice:not([hidden])');
    for(const [i,letter] of ['C','D'].entries()){
      await q('.el-controls [data-choice="'+letter+'"]').click();
      await q('.el-controls [data-act=submit]').click();
      await panel.waitFor();
      assert.ok(await q('[data-clear-next]').evaluate(el=>document.activeElement===el));
      assert.equal(await q('[data-clear-pause]').isVisible(),false);
      if(!i){
        await page.keyboard.press('Enter');
        await page.waitForURL(/seed=1/);
        await panel.waitFor({state:'hidden'});
      }
    }
    assert.match(await panel.textContent(),/タイル/);
    if(width===390){
      assert.ok((await panel.boundingBox()).height<=422);
      const box=await q('.el-board').boundingBox();
      assert.ok(box.y+box.height>0&&box.y<(await panel.boundingBox()).y);
      const url=page.url();
      await page.waitForTimeout(10100);
      assert.equal(page.url(),url);
    }
    assert.ok(await panel.isVisible());
    assert.deepEqual(errors,[]);
    console.log('PASS course home 1, next tiles after C D, unchanged panel after 10.1s');
  }finally{await context.close()}
}
try{await connected(390,true)}finally{await browser.close()}
