// Integrated home regression gate. Serves only the local build; never contacts production.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { resolve, join, extname, sep } from 'node:path';
import { createRequire } from 'node:module';

const { chromium } = createRequire(process.env.PLAYWRIGHT_PACKAGE || import.meta.url)('playwright');
const dist = resolve('dist');
const output = resolve(process.env.CHECK_OUTPUT || 'work/r01-release-browser/home');
const nested = '/katachi-no-hoshi/';
const portalKey = 'katachi-planet:portal:v2';
const prefKey = 'katachi-planet:portal-preferences:v1';
const topics = ['lines', 'left-right', 'compose', 'rotate', 'mirror', 'fold', 'blocks', 'net', 'school'];
const materials = ['rotate', 'tiles', 'angle', 'net', 'mirror', 'blocks', 'perpendicular', 'congruent', 'similar', 'split', 'section', 'vector'];
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.webm': 'video/webm', '.vtt': 'text/vtt', '.woff2': 'font/woff2' };
const errors = [], results = [];
let browser;
await mkdir(output, { recursive: true });
const server = createServer(async (req, res) => {
  try {
    let pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    if (pathname.startsWith(nested)) pathname = '/' + pathname.slice(nested.length);
    if (pathname === '/favicon.ico') { res.writeHead(204); return res.end(); }
    const file = resolve(dist, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(dist + sep)) { res.writeHead(403); return res.end(); }
    const info = await stat(file);
    if (!info.isFile()) { res.writeHead(404); return res.end(); }
    const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
    const start = range ? Number(range[1]) : 0;
    const end = range?.[2] ? Math.min(info.size - 1, Number(range[2])) : info.size - 1;
    if (start > end || start >= info.size) { res.writeHead(416); return res.end(); }
    const headers = { 'Content-Type': mime[extname(file)] || 'application/octet-stream', 'Content-Length': end - start + 1, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' };
    if (range) headers['Content-Range'] = `bytes ${start}-${end}/${info.size}`;
    res.writeHead(range ? 206 : 200, headers);
    if (req.method === 'HEAD') return res.end();
    const stream = createReadStream(file, { start, end });
    res.on('close', () => stream.destroy());
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  } catch { if (!res.headersSent) res.writeHead(404); res.end(); }
});
await new Promise((ok, fail) => { server.once('error', fail); server.listen(0, '127.0.0.1', ok); });
const origin = 'http://127.0.0.1:' + server.address().port;
const report = (name, detail = {}) => { results.push({ name, ...detail }); console.log('PASS ' + name); };
const settled = (p) => p.locator('.home-entrances').waitFor({ state: 'visible' });
const check = async p => { await p.locator('.home-entrances a[href="#check"]').click(); await p.locator('[data-r01-guide="index"]').waitFor(); };
const index = async p => { await p.locator('.home-index-link').click(); await p.locator('#home-choices').waitFor(); };
const savedState = (p) => p.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)])));
const materialOrder = (p) => p.locator('[data-material]').evaluateAll(items => items.map(e => e.dataset.material).filter(id => !id.startsWith('film-')));
const plainText = (locator) => locator.evaluate(el => { const copy = el.cloneNode(true); copy.querySelectorAll('rt,rp').forEach(e => e.remove()); return copy.textContent; });

async function makePage(mount, width = 390, size = 'standard', episodes = [], preferences) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: width < 1024, reducedMotion: 'reduce', locale: 'ja-JP', timezoneId: 'Asia/Tokyo', serviceWorkers: 'block' });
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(page.url() + ' ' + e.message));
  page.on('response', r => { if (r.url().startsWith(origin + '/') && r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  await page.addInitScript(({ portalKey, prefKey, episodes, size, preferences }) => {
    if (!localStorage.getItem(portalKey)) {
      localStorage.setItem(portalKey, JSON.stringify({ version: 2, migratedV1: true, epoch: 'home-qa', episodes }));
      localStorage.setItem('katachi-planet:text-size', size);
      localStorage.setItem('katachi-planet:ruby', 'on');
      if (preferences !== undefined) localStorage.setItem(prefKey, JSON.stringify(preferences));
    }
  }, { portalKey, prefKey, episodes, size, preferences });
  const response = await page.goto(origin + mount + '#home');
  assert.equal(response.status(), 200);
  await settled(page);
  return { context, page };
}

async function entranceWrappingSuite(mount, width) {
  const { context, page } = await makePage(mount, width);
  try {
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const headings = await page.locator('.home-entrances strong').evaluateAll(items => items.map(el => {
      // Ruby annotations sit above the baseline. Measure only the base characters.
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const split = [];
      let word = '', firstY;
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (node.parentElement.closest('rt,rp')) continue;
        for (const match of node.data.matchAll(/./gu)) {
          const char = match[0];
          if (/\s/u.test(char)) { word = ''; continue; }
          const range = document.createRange();
          range.setStart(node, match.index);
          range.setEnd(node, match.index + char.length);
          const rect = range.getBoundingClientRect();
          const y = rect.top + rect.height / 2;
          if (!word) firstY = y;
          word += char;
          if (!rect.height || Math.abs(y - firstY) > rect.height / 2) split.push(word);
        }
      }
      return { title: el.textContent, split, overflow: el.scrollWidth - el.clientWidth };
    }));
    assert.equal(headings.length, 4);
    for (const heading of headings) {
      const label = width + 'px ' + heading.title;
      assert.deepEqual(heading.split, [], label);
      assert.equal(heading.overflow, 0, label);
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, mount + width);
    report(mount + width + 'px entrance word wrapping', headings);
  } finally {
    await context.close();
  }
}

async function fits(page, selector, width) {
  const boxes = await page.locator(selector).evaluateAll(items => items.map(e => {
    const b = e.getBoundingClientRect();
    return { x: b.x, right: b.right, width: b.width, height: b.height, fits: e.scrollWidth <= e.clientWidth + 1 };
  }));
  for (const box of boxes) {
    assert.ok(box.width >= 48 && box.height >= 48, `${selector}: touch target ${JSON.stringify(box)}`);
    assert.ok(box.fits && box.x >= -1 && box.right <= width + 1, `${selector}: no clipping ${JSON.stringify(box)}`);
  }
  const overflow = await page.evaluate(() => {
    const fits = document.documentElement.scrollWidth <= innerWidth + 1;
    if (fits) return { fits, offenders: [] };
    const offenders = [...document.querySelectorAll('header,main,main *')].filter(el => {
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && (rect.right > innerWidth + 1 || rect.left < -1);
    }).slice(0, 30).map(el => ({ tag: el.tagName, class: el.className?.baseVal ?? el.className,
      text: el.textContent.trim().slice(0, 80), left: el.getBoundingClientRect().left, right: el.getBoundingClientRect().right }));
    return { fits, offenders };
  });
  assert.ok(overflow.fits, 'page has no horizontal overflow: ' + JSON.stringify(overflow.offenders));
}

async function layoutSuite(mount, width, size) {
  const label = (mount === '/' ? 'root' : 'nested') + '-' + width + '-' + size;
  const { context, page } = await makePage(mount, width, size);
  try {
    assert.equal(await page.locator('.home-growth-empty').count(), 1);
    assert.equal(await page.locator('.home-growth-latest').count(), 0, 'new learner has no invented achievement');
    assert.equal(await page.locator('.home-growth a[href="./r01-course/index.html?view=records"]').count(), 1);
    if (width === 390 || width === 1280)
      await page.screenshot({ path: join(output, label + '-home-top.png') });
    await check(page);
    const cards = page.locator('[data-r01-home-topic]');
    assert.deepEqual(await cards.evaluateAll(items => items.map(e => e.dataset.r01HomeTopic)), topics);
    assert.deepEqual(await cards.evaluateAll(items => items.map(e => e.getAttribute('href'))), topics.map(id => '#check/' + id));
    for (const card of await cards.all()) {
      assert.ok(await card.isVisible(), 'topic card visible');
      const image = await card.locator('svg').boundingBox();
      assert.ok(image && image.width >= 40 && image.height >= 35, 'topic has a visible diagram');
    }
    assert.equal(await page.locator('html').getAttribute('data-text-size'), size);
    await fits(page, '[data-r01-home-topic]', width);
    await page.locator('.r01g-home').screenshot({ path: join(output, label + '-topics.png') });
    await page.locator('.r01g-footer a[href="#home"]').click(); await settled(page);
    await index(page);
    assert.deepEqual((await materialOrder(page)).sort(), [...materials].sort(), 'all original activities appear exactly once');
    await page.locator('[data-home-preferences] > summary').click();
    assert.equal(await page.locator('[data-home-preferences] select').count(), 0);
    await fits(page, '.home-pref-option', width);
    await page.locator('[data-home-preferences]').screenshot({ path: join(output, label + '-preferences.png') });
    report(label + ' diagrams, touch targets, text size, preferences and no overflow');
  } finally { await context.close(); }
}

async function topicHistorySuite(mount) {
  const label = mount === '/' ? 'root' : 'nested';
  const {context,page}=await makePage(mount,320,'large');
  const prefix='manabitane:katachi:r01-course:v1:attempt:',reset='manabitane:katachi:r01-course:v1:reset';
  const slot=topic=>page.locator('[data-r01-topic-history="'+topic+'"]');
  const row=(id,step,seed,flags={})=>({version:1,id,step,seed,started:1,updated:2,hint:false,support:false,wrong:false,reveal:false,complete:true,...flags});
  let writer;
  try {
    await check(page);
    assert.equal(await page.locator('[data-r01-topic-history]:visible').count(),0,'no invented history');
    const recommendation=page.locator('[data-r01-recommend]');
    const suggested=page.locator('[data-r01-recommend-slot]:visible');
    assert.equal(await recommendation.isVisible(),false);
    writer=await context.newPage();
    await writer.goto(origin+mount+'#home');
    const rows=[row('qa-points-001','points',7),row('qa-lines-0001','lines',44,{started:3,updated:4,hint:true,complete:false}),
      row('qa-rotate-001','rotate',11,{wrong:true}),row('qa-mirror-001','mirror',8,{reveal:true}),row('qa-fold-00001','fold-one',11,{complete:false,wrong:true}),
      row('qa-net-000001','net',17,{complete:false}),row('qa-bad-seed01','compose',999)];
    await writer.evaluate(({prefix,rows})=>{for(const r of rows)localStorage.setItem(prefix+r.id,JSON.stringify(r));},{prefix,rows});
    await page.waitForFunction(()=>document.querySelector('[data-r01-topic-history="lines"]')?.getAttribute('data-result')==='help-only');
    assert.match(await slot('lines').textContent(),/せんを つなぐ.*てがかりを みた/);
    assert.equal(await slot('rotate').getAttribute('data-result'),'supported');
    assert.equal(await slot('mirror').getAttribute('data-result'),'observed');
    assert.equal(await slot('fold').getAttribute('data-result'),'retry');
    assert.equal(await slot('net').isVisible(),false);
    assert.equal(await slot('compose').isVisible(),false);
    assert.equal(await slot('school').count(),0);
    await recommendation.waitFor({state:'visible'});
    assert.deepEqual(await suggested.evaluateAll(items=>items.map(e=>[e.dataset.sourceStep,e.dataset.targetStep,e.getAttribute('href')])),[
      ['fold-one','mirror','./r01-course/index.html?topic=mirror&step=mirror'],
      ['rotate','rotate','./r01-course/index.html?topic=rotate&step=rotate']
    ]);
    await fits(page,'[data-r01-recommend-slot]:visible',320);
    await fits(page,'[data-r01-home-topic]',320);
    await page.locator('.r01g-home').screenshot({path:join(output,label+'-topic-history-320-large.png')});
    const before=await savedState(page);
    await page.locator('.r01g-footer a[href="#home"]').click(); await settled(page); await check(page);
    await page.locator('[data-r01-guide="index"]').waitFor();
    await page.locator('[data-r01-recommend-slot="0"]').waitFor({state:'visible'});
    assert.equal(await page.locator('[data-r01-recommend-slot="0"]').getAttribute('href'),'./r01-course/index.html?topic=mirror&step=mirror');
    await page.locator('.r01g-footer a[href="#home"]').click();await settled(page); await check(page);
    assert.deepEqual(await savedState(page),before);
    await page.locator('[data-r01-home-topic="rotate"]').click();
    await page.locator('[data-r01-guide="detail"]').waitFor();
    assert.match(await slot('rotate').textContent(),/やりなおしで できた/);
    await page.locator('.r01g-footer a[href="#home"]').click();
    await settled(page); await check(page);
    assert.deepEqual(await savedState(page),before,'history viewing never writes learning credit');
    // The existing reset generation is authoritative, even if old keys remain.
    await writer.evaluate(reset=>localStorage.setItem(reset,'qa-reset-generation'),reset);
    await page.waitForFunction(()=>document.querySelectorAll('[data-r01-topic-history]:not([hidden])').length===0);
    assert.equal(await recommendation.isVisible(),false);
    const valid=row('qa-new-net001','net',17,{epoch:'qa-reset-generation'});
    await writer.evaluate(({prefix,valid})=>localStorage.setItem(prefix+valid.id,JSON.stringify(valid)),{prefix,valid});
    await page.waitForFunction(()=>document.querySelector('[data-r01-topic-history="net"]')?.getAttribute('data-result')==='direct');
    assert.equal(await slot('lines').isVisible(),false);
    assert.equal(await recommendation.isVisible(),false,'direct completion alone does not trigger review');
    const needsReview=row('qa-new-rotate1','transform',19,{epoch:'qa-reset-generation',complete:false,wrong:true});
    await writer.evaluate(({prefix,needsReview})=>localStorage.setItem(prefix+needsReview.id,JSON.stringify(needsReview)),{prefix,needsReview});
    await page.locator('[data-r01-recommend-slot="0"]').waitFor({state:'visible'});
    assert.equal(await page.locator('[data-r01-recommend-slot="0"]').getAttribute('href'),'./r01-course/index.html?topic=rotate&step=rotate');
    const direct=row('qa-new-rotate2','transform',20,{epoch:'qa-reset-generation',started:5,updated:6});
    await writer.evaluate(({prefix,direct})=>localStorage.setItem(prefix+direct.id,JSON.stringify(direct)),{prefix,direct});
    await recommendation.waitFor({state:'hidden'});
    const saved=await savedState(page);
    await page.reload();await page.locator('[data-r01-guide="index"]').waitFor();
    assert.equal(await slot('net').getAttribute('data-result'),'direct');
    assert.deepEqual(await savedState(page),saved,'reload does not alter existing journal');
    report(label+' topic journal: actual step, support/reveal/retry, reset epoch, cross-tab refresh, optional recommendations, 320px large and no writes');
  }finally{await writer?.close();await context.close();}
}

async function parentDashboardSuite(mount,width,size){
 const {context,page}=await makePage(mount,width,size);
 const prefix='manabitane:katachi:r01-course:v1:attempt:',reset='manabitane:katachi:r01-course:v1:reset';
 const row=(id,step,seed,flags={})=>({version:1,id,step,seed,started:1,updated:2,hint:false,support:false,wrong:false,reveal:false,complete:true,...flags});
 const counts=()=>page.locator('[data-parent-count]').evaluateAll(items=>Object.fromEntries(items.map(e=>[e.dataset.parentCount,Number(e.textContent)])));
 const expectedEmpty={direct:0,supported:0,observed:0,retry:0,'help-only':0,unrecorded:15};
 let writer;
 try{
  const before=await savedState(page);
  await check(page);
  const entrance=page.locator('[data-r01-parent-entry]');
  assert.equal(await entrance.getAttribute('href'),'#records');
  await fits(page,'[data-r01-parent-entry]',width);
  await entrance.focus();await page.keyboard.press('Enter');
  const panel=page.locator('[data-r01-parent]');await panel.waitFor({state:'visible'});
  assert.deepEqual(await counts(),expectedEmpty);
  assert.equal(await panel.locator('[data-parent-topic]').count(),8);
  assert.equal(await panel.locator('[data-parent-step-link]').count(),15);
  assert.deepEqual(await savedState(page),before,'reading the dashboard adds no progress');
  writer=await context.newPage();await writer.goto(origin+mount+'#home');
  const rows=[row('parent-points1','points',7,{complete:false,wrong:true}),
   row('parent-points2','points',8,{started:3,updated:4}),
   row('parent-lines01','lines',44,{hint:true}),row('parent-mirror1','mirror',8,{reveal:true}),
   row('parent-fold001','fold-one',11,{complete:false,wrong:true}),
   row('parent-blocks1','total',9,{complete:false,support:true}),
   row('parent-net0001','net',17,{complete:false}),row('parent-invalid','compose',999)];
  const focus=panel.locator('[data-parent-step-link="points"]');await focus.focus();
  await writer.evaluate(({prefix,rows})=>{for(const row of rows)localStorage.setItem(prefix+row.id,JSON.stringify(row));},{prefix,rows});
  await page.waitForFunction(()=>document.querySelector('[data-parent-total]')?.getAttribute('data-value')==='5');
  assert.deepEqual(await counts(),{direct:1,supported:1,observed:1,retry:1,'help-only':1,unrecorded:10});
  for(const [step,status] of [['points','direct'],['lines','supported'],['mirror','observed'],['fold-one','retry'],['total','help-only'],['net','unrecorded']]){
   assert.equal(await panel.locator('[data-parent-step="'+step+'"]').getAttribute('data-result'),status);
  }
  assert.ok(await focus.evaluate(e=>document.activeElement===e),'background refresh preserves focus');
  assert.equal(await panel.locator('[data-parent-step-link="fold-one"]').getAttribute('href'),'./r01-course/index.html?topic=fold&step=fold-one');
  await fits(page,'[data-parent-step-link]',width);
  await panel.screenshot({path:join(output,(mount==='/'?'root':'nested')+'-parent-'+width+'-'+size+'.png')});
  const saved=await savedState(page);await page.reload();await panel.waitFor({state:'visible'});
  assert.equal((await counts()).unrecorded,10);assert.deepEqual(await savedState(page),saved);
  await writer.evaluate(reset=>localStorage.setItem(reset,'parent-reset'),reset);
  await page.waitForFunction(()=>document.querySelector('[data-parent-total]')?.getAttribute('data-value')==='0');
  assert.deepEqual(await counts(),expectedEmpty);
  assert.equal(await panel.locator('[data-parent-step][data-result="unrecorded"]').count(),15);
  report((mount==='/'?'root':'nested')+' '+width+' parent dashboard: six outcome types, latest records, cross-tab update, focus, reset, no writes');
 }finally{await writer?.close();await context.close();}
}

async function navigationSuite(mount) {
  const label = mount === '/' ? 'root' : 'nested';
  const { context, page } = await makePage(mount);
  try {
    const before = await savedState(page);
    for (const id of topics) {
      await check(page);
      await page.locator('[data-r01-home-topic="' + id + '"]').click();
      await page.waitForURL(origin + mount + '#check/' + id);
      await page.locator('[data-r01-guide="detail"]').waitFor();
      await page.locator('.r01g-footer a[href="#home"]').click();
      await page.waitForURL(origin + mount + '#home');
      await settled(page);
    }
    assert.deepEqual(await savedState(page), before, 'browsing all nine entrances must not write learning credit');
    assert.equal(await page.locator('.home-growth-latest').count(), 0);
    report(label + ' all 9 home → guide → home routes, no record changes');
  } finally { await context.close(); }
}

async function preferencesSuite(mount) {
  const label = mount === '/' ? 'root' : 'nested';
  const { context, page } = await makePage(mount, mount === '/' ? 390 : 768);
  try {
    await index(page);
    const initial = await savedState(page), order = await materialOrder(page);
    await page.locator('[data-home-preferences] > summary').click();
    const auto = page.locator('[data-home-pref="grade"][value=""]');
    await auto.focus();
    await page.keyboard.press('ArrowRight');
    assert.ok(await page.locator('[data-home-pref="grade"][value="基礎"]').isChecked(), 'native radio arrow navigation works');
    assert.ok(await page.locator('[data-home-pref="grade"][value="基礎"]').evaluate(el => el.matches(':focus-visible')), 'radio keyboard focus visible');
    await page.locator('[data-home-pref="grade"][value="数学C"]').check();
    await page.locator('[data-home-pref="skill"][value="REASON"]').check();
    assert.deepEqual(await materialOrder(page), order, 'selecting tiles does not reorder home');
    assert.deepEqual(await savedState(page), initial, 'selection alone does not persist or write progress');
    await page.locator('[data-home-pref-save]').click();
    const applied = { grade: '数学C', skill: 'REASON' };
    assert.deepEqual(await page.evaluate(key => JSON.parse(localStorage.getItem(key)), prefKey), applied);
    assert.equal((await materialOrder(page))[0], 'vector', 'saved preference changes the first recommendation');
    assert.ok(await page.locator('[data-home-preferences] > summary').evaluate(el => document.activeElement === el), 'apply restores focus to settings');
    assert.match(await plainText(page.locator('[data-home-pref-status]')), /おすすめを かえたよ/);
    assert.deepEqual((await materialOrder(page)).sort(), [...materials].sort(), 'saved preference retains every activity');
    const afterApply = await savedState(page);
    delete afterApply[prefKey];
    assert.deepEqual(afterApply, initial, 'only preferences change on apply');
    await page.reload(); await page.locator("#home-choices").waitFor();
    assert.ok(await page.locator('[data-home-pref="grade"][value="数学C"]').isChecked());
    assert.ok(await page.locator('[data-home-pref="skill"][value="REASON"]').isChecked());
    assert.equal((await materialOrder(page))[0], 'vector');
    await page.locator('[data-home-preferences] > summary').click();
    await page.locator('[data-home-pref="grade"][value=""]').check();
    await page.locator('[data-home-pref="skill"][value=""]').check();
    await page.locator('[data-home-pref-save]').click();
    assert.deepEqual(await page.evaluate(key => JSON.parse(localStorage.getItem(key)), prefKey), { grade: '', skill: '' });
    assert.deepEqual(await materialOrder(page), order, 'automatic choice restores the default recommendation order');
    await page.evaluate(key => localStorage.setItem(key, JSON.stringify({ grade: 'constructor', skill: '__proto__' })), prefKey);
    await page.reload(); await page.locator("#home-choices").waitFor();
    assert.ok(await page.locator('[data-home-pref="grade"][value=""]').isChecked());
    assert.ok(await page.locator('[data-home-pref="skill"][value=""]').isChecked());
    assert.deepEqual(await materialOrder(page), order, 'unknown stored preference falls back safely');
    report(label + ' keyboard selection, explicit apply, persistence, reset, invalid keys and no learning writes');
  } finally { await context.close(); }
}

const time = Date.UTC(2026, 11, 4, 0);
function episode(index, changes = {}) {
  return { key: 'home-qa-' + index, taskId: 'el-missing-tiles', version: 1, seed: '1', source: 'portal', eligible: true, level: 'basic', openedAt: time + index * 1000, updatedAt: time + index * 1000 + 500, checks: 1, firstAnswer: '4', lastAnswer: '4', firstCorrect: true, correct: true, supported: false, hintLevel: 0, ...changes };
}
const unopened = { checks: 0, firstAnswer: null, lastAnswer: null, firstCorrect: null, correct: null };
async function growthSuite(mount) {
  const label = mount === '/' ? 'root' : 'nested';
  const episodes = [
    episode(1), episode(2, { seed: '4', supported: true, hintLevel: 1 }),
    episode(3, { seed: '5', firstCorrect: false, correct: false }),
    episode(4, { seed: '6', ...unopened }),
    episode(5, { taskId: 'lesson-E09-01', seed: '', mode: 'example', eligible: false, ...unopened }),
    episode(6, { key: 'star:el-missing-tiles', seed: '', source: 'completion', eligible: false, ...unopened }),
    episode(7, { taskId: 'unknown-future-task' }),
  ];
  const { context, page } = await makePage(mount, 390, 'standard', episodes);
  try {
    const before = await savedState(page);
    assert.deepEqual(await page.locator('.home-growth-counts dd').allTextContents(), ['1こ', '1こ']);
    assert.equal(await page.locator('.home-growth-stamp').getAttribute('data-stamp-level'), '2');
    const latest = page.locator('.home-growth-latest');
    assert.equal(await latest.getAttribute('href'), '#task/el-missing-tiles?seed=4&view=check');
    assert.match(await plainText(latest), /ヒントでできた/);
    assert.doesNotMatch(await plainText(page.locator('.home-growth')), /習得|習熟|初回に独力で正解/);
    assert.deepEqual(await savedState(page), before, 'rendering growth does not rewrite evidence');
    await page.screenshot({ path: join(output, label + '-home-with-growth.png') });
    await page.locator('.home-growth').screenshot({ path: join(output, label + '-growth.png') });
    await latest.click();
    await page.waitForURL(origin + mount + '#task/el-missing-tiles?seed=4&view=check');
    await page.locator('[data-number]').waitFor();
    report(label + ' growth keeps actual supported success and saved seed without crediting views/examples/errors');
  } finally { await context.close(); }
  const compact = await makePage(mount, 320, 'large', episodes);
  try {
    assert.deepEqual(await compact.page.locator('.home-growth-counts dd').allTextContents(), ['1こ', '1こ']);
    await fits(compact.page, '.home-growth a', 320);
    await compact.page.locator('.home-growth').screenshot({ path: join(output, label + '-growth-320-large.png') });
    report(label + ' populated growth fits 320px with large text');
  } finally { await compact.context.close(); }
  const opened = await makePage(mount, 320, 'large', [episode(1, unopened)]);
  try {
    assert.equal(await opened.page.locator('.home-growth-empty').count(), 1);
    assert.equal(await opened.page.locator('.home-growth-latest').count(), 0);
    assert.equal(await opened.page.locator('.home-growth-counts').count(), 0);
    report(label + ' opened-only history does not invent completed tasks');
  } finally { await opened.context.close(); }
}

async function compactHomeSuite(mount,width,height,returning) {
  const {context,page}=await makePage(mount,width,'standard',returning?[episode(1)]:[]);
  const label=(mount==='/'?'root':'nested')+'-v069b-'+width+'-'+(returning?'returning':'first');
  try {
    await page.setViewportSize({width,height});
    await page.evaluate(async()=>{await document.fonts.ready;await document.querySelector('[data-home-hero] picture img').decode();scrollTo(0,0)});
    const expected=returning?['atlas-resume','home-learning','cut-play','home-entrances','home-growth','home-video','home-index-link']:['cut-play','home-learning','home-entrances','home-video','home-growth','home-index-link'];
    assert.deepEqual(await page.locator('.home-compact > *').evaluateAll((els,classes)=>els.map(e=>classes.find(c=>e.classList.contains(c))),expected),expected);
    assert.deepEqual(await page.locator('[data-home-entrance]').evaluateAll(els=>els.map(e=>e.getAttribute('href'))),['#check','#courses','#labs','#lessons']);
    assert.equal(await page.locator('[data-r01-home-topic]').count(),0);
    const selectors=returning?['.atlas-resume a','.mission-link']:['[data-cut-board]'];
    for(const selector of selectors){
      const b=await page.locator(selector).first().boundingBox();
      assert.ok(b&&b.y>=0&&b.y+b.height<=height,selector+' within first screen '+JSON.stringify(b));
    }
    const metrics=await page.evaluate(()=>({height:document.documentElement.scrollHeight,controls:[...document.querySelectorAll('main a,main button,main summary')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').length}));
    if(width===390&&!returning){
      assert.ok(metrics.height<=3*height,JSON.stringify(metrics));
      assert.ok(metrics.controls<=18,JSON.stringify(metrics));
    }
    await fits(page,'[data-home-entrance],.home-index-link,.mission-link,[data-cut-board]',width);
    await page.screenshot({path:join(output,label+'.png'),fullPage:true});
    if(!returning){
      await page.locator('[data-cut-board]').focus();await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(()=>scrollY),0);
    }
    for(const hash of ['#check','#courses','#labs','#lessons']){
      await page.locator('[data-home-entrance][href="'+hash+'"]').focus();await page.keyboard.press('Enter');
      await page.waitForURL(u=>u.hash===hash);
      await page.goto(origin+mount+'#home'); await settled(page);
    }
    const menu=page.locator('.sky-directory > summary');
    if(await menu.isVisible())await menu.click();
    const directory=page.locator('.sky-directory a[href="#index"]');
    await directory.focus();await page.keyboard.press('Enter');
    await page.waitForURL(u=>u.hash==='#index');await page.locator('#home-choices').waitFor();
    assert.deepEqual((await materialOrder(page)).sort(),[...materials].sort());
    await page.screenshot({path:join(output,label+'-index.png'),fullPage:true});
    report(label+' exact order, first-screen actions, keyboard and complete directory',metrics);
  }finally{await context.close();}
}

try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  for (const mount of ['/', nested]) {
    for (const width of [320, 360, 375, 390, 414]) await entranceWrappingSuite(mount, width);
    for (const width of [320, 390, 768, 1280]) await layoutSuite(mount, width, 'standard');
    await layoutSuite(mount, 320, 'large');
    for(const [w,h] of [[390,844],[820,1180],[1366,768]])for(const returning of [false,true])await compactHomeSuite(mount,w,h,returning);
    await navigationSuite(mount);
    await preferencesSuite(mount);
    await growthSuite(mount);
    await topicHistorySuite(mount);
    await parentDashboardSuite(mount,320,'large');
    await parentDashboardSuite(mount,1280,'standard');
  }
  assert.deepEqual(errors, [], 'no application exceptions or failed local resources');
  await writeFile(join(output, 'report.json'), JSON.stringify({ ok: true, browser: browser.version(), results, errors }, null, 2));
  console.log('Home regression passed: ' + results.length + ' scenarios.');
} catch (error) {
  await writeFile(join(output, 'report.json'), JSON.stringify({ ok: false, results, errors, failure: String(error.stack || error) }, null, 2));
  throw error;
} finally {
  await browser?.close();
  server.closeAllConnections();
  await new Promise(ok => server.close(ok));
}
