import assert from 'node:assert/strict';

// Test-only observer, installed before Three.js loads. Keep the actual GL
// contexts reachable so GC cannot hide a missing dispose on a detached canvas.
function observeThree() {
  const cameras = new WeakMap();
  const contexts = new Set();
  window.__THREE_DEVTOOLS__ = new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener('observe', ({detail}) => {
    if (!detail.isWebGLRenderer) return;
    contexts.add(detail.getContext());
    const render = detail.render;
    detail.render = function(scene, camera) {
      cameras.set(this.domElement, camera);
      return render.apply(this, arguments);
    };
  });
  window.cameraState = canvas => {
    const c = cameras.get(canvas);
    return {
      up: c.up.toArray(), position: c.position.toArray(), rotation: c.quaternion.toArray(),
      rightY: c.matrixWorld.elements[1], screenUpY: c.matrixWorld.elements[5],
    };
  };
  window.contextCounts = () => ({
    created: contexts.size, live: [...contexts].filter(gl => !gl.isContextLost()).length,
  });
}

async function checkView(page, canvas, preset) {
  await canvas.scrollIntoViewIfNeeded();
  const state = () => canvas.evaluate(node => window.cameraState(node));
  const before = await state();
  assert.deepEqual(before.up, [0,0,-1], 'start in exact overhead view');
  await canvas.tap();
  const after = await state();
  assert.deepEqual(after.position, before.position, 'tap must not move the camera');
  assert.deepEqual(after.rotation, before.rotation, 'tap must not tilt the camera');
  // Re-enter the preset so the drag is also checked without a preceding tap.
  await preset.click();
  await canvas.scrollIntoViewIfNeeded();
  assert.deepEqual((await state()).up,before.up);
  const {x,y,width,height} = await canvas.boundingBox();
  const cx=x+width/2, cy=y+height/2;
  await page.mouse.move(cx,cy);
  await page.mouse.down();
  await page.mouse.move(cx,cy-height*.12,{steps:5});
  await page.mouse.up();
  const vertical=await state();
  assert.notDeepEqual(vertical.position, before.position);
  await page.mouse.down();
  await page.mouse.move(cx+Math.min(width*.2,height*.2),cy-height*.12,{steps:5});
  await page.mouse.up();
  const horizontal=await state();
  assert.notDeepEqual(horizontal.position, vertical.position);
  for (const s of [vertical,horizontal]) {
    assert.deepEqual(s.up,[0,1,0], 'free rotation uses world Y');
    assert.ok(Math.abs(s.rightY)<1e-6 && s.screenUpY>0, 'horizon remains level and upright');
  }
}

async function cycleRenderer(page) {
  for (let i=0; i<20; i++) {
    await page.locator('[data-reconstruction-2d]').click();
    await page.locator('#reconstruction-mine svg').waitFor();
    await page.locator('[data-reconstruction-3d]').click();
    await page.locator('#reconstruction-mine canvas').waitFor();
  }
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
  assert.deepEqual(await page.evaluate(()=>window.contextCounts()), {created:21,live:1});
  assert.equal(await page.locator('[data-reconstruction-render-mode]').getAttribute('data-mode'),'3d');
  assert.equal(await page.locator('[data-reconstruction-column="4"] strong').innerText(),'2');
}

export async function verifyCamera(browser, base, report) {
  for (const [route, setup, selector] of [
    ['reconstruction',['[data-reconstruction-column="4"]','[data-reconstruction-view="top"]'],'#reconstruction-mine canvas'],
    ['projection-lab',['[data-ray-3d]','[data-ray-camera="top"]'],'[data-ray-stage] canvas'],
    ['section-lab',['[data-cut-direction="horizontal"]','[data-cut-3d]','[data-cut-view="plane"]'],'[data-cut-3d-host] canvas'],
  ]) {
    const page=await browser.newPage({viewport:{width:768,height:1024},hasTouch:true,reducedMotion:'reduce'});
    try {
      const issues=[];
      page.on('pageerror',e=>issues.push(e.message));
      page.on('console',m=>{if(m.type()==='error'||/too many active WebGL contexts/i.test(m.text()))issues.push(m.text());});
      await page.addInitScript(observeThree);
      await page.goto(base+'#'+route);
      const canvas=page.locator(selector);
      for (const button of setup) {
        await page.locator(button).click();
        if (button.endsWith('-3d]')) await canvas.waitFor();
      }
      await checkView(page,canvas,page.locator(setup.at(-1)));
      if(route==='reconstruction') await cycleRenderer(page);
      assert.deepEqual(issues,[]);
      report(base+' '+route+' overhead tap, vertical and horizontal rotation'+(route==='reconstruction'?', 20 renderer switches':''));
    } finally {await page.close();}
  }
}
