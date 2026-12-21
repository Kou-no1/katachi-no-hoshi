// Public, read-only lesson smoke test. An ephemeral profile never uses a learner's saved state.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(process.env.PLAYWRIGHT_PACKAGE)('playwright');
const url='https://manabitane.jp/katachi-no-hoshi/';
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage({viewport:{width:768,height:1024},hasTouch:true,locale:'ja-JP',reducedMotion:'reduce'});
  page.setDefaultTimeout(20000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const el=s=>page.locator(s);
  const snapshot=()=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
  const response=await page.goto(url,{waitUntil:'domcontentloaded'});
  assert.equal(response.status(),200);
  await el('[data-secret-entry]').waitFor();
  const before=await snapshot();
  await el('[data-secret-entry]').tap();
  await el('[data-block-secrets][data-mode="3d"]').waitFor();
  const canvas=el('[data-block-secrets] canvas');
  const front=await canvas.screenshot();
  await el('[data-secret-view="above"]').click();
  assert.ok(!front.equals(await canvas.screenshot()));
  await el('[data-secret-predict="8"]').tap();
  await el('[data-secret-confirm]').tap();
  assert.match(await el('[data-secret-equation]').textContent(),/= 8こ$/);
  await el('[data-secret-gap]').fill('47');
  assert.equal(await el('[data-secret-gap]').inputValue(),'47');
  console.log('PASS live #block-secrets: WebGL, changed view, prediction and gap');
  await page.goto(url+'#section-lab');
  await el('[data-cut-3d]').click();
  await el('[data-cut-render-mode][data-mode="3d"]').waitFor();
  await el('[data-cut-mode="observe"]').click();
  for(const [position,vertices] of [['50','6'],['20','3']]) {
    await el('[data-cut-drag]').fill(position);
    assert.equal(await el('[data-cut-result-text]').getAttribute('data-vertices'),vertices);
  }
  console.log('PASS live #section-lab: WebGL, six to three vertices');
  await page.goto(url+'#net-atlas');
  await el('[data-net-3d]').click();
  await el('[data-net-render-mode][data-mode="3d"]').waitFor();
  await el('[data-net-predict]').click();
  const net=el('[data-net-3d-host] canvas');
  await net.scrollIntoViewIfNeeded();
  const box=await net.boundingBox(),unit=Math.min(box.width,box.height)/5.25;
  await net.tap({position:{x:box.width/2,y:box.height/2-5*unit/3}});
  assert.equal(await el('[data-net-choice="6"]').getAttribute('aria-pressed'),'true');
  await el('[data-net-check]').tap();
  assert.equal(await el('[data-net-feedback]').getAttribute('data-correct'),'true');
  await el('[data-net-fold-step="100"]').tap();
  assert.equal(await el('[data-fold]').inputValue(),'100');
  console.log('PASS live #net-atlas: WebGL face picking, check and fold');
  assert.deepEqual(await snapshot(),before);
  assert.deepEqual(errors,[]);
  console.log('PASS live: unchanged localStorage and no page errors');
} finally {await browser.close();}
