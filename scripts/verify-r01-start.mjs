// Topic-start integration gate. Serves the real local build at root and project mounts.
// Existing PWA/reset gates remain responsible for service-worker and reset-epoch behavior.
import assert from 'node:assert/strict';
import {verifyCamera} from './verify-r01-camera.mjs';
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { mkdir, stat, writeFile, readFile } from 'node:fs/promises';
import { resolve, join, extname, sep } from 'node:path';
import { createRequire } from 'node:module';
import {SHEETS,transform,cellKey,MIXED_OPTIONS,worksheetPage,familyCycleLinks} from '../public/r01-family-paper/worksheets.mjs';

const { chromium } = createRequire(process.env.PLAYWRIGHT_PACKAGE || import.meta.url)('playwright');
const dist = resolve('dist');
// Independent answers: coordinates relative to O, +x right and +y down.
const familyExpected={
 F01:'0,0;0,1;1,0', F02:'-1,1;0,0;0,1;1,0',
 F03:'-1,-1;-1,0;-2,-1;0,0', F04:'-1,-1;0,-1;0,0;1,0;2,0',
 F05:'0,0;1,-1;1,0;2,-1', F06:'0,-1;0,0;1,-1;2,-1',
 F07:'0,-1;0,-2;0,0;1,-2', F08:'0,-1;0,-2;0,0;1,0;2,-1;2,0'
};
assert.equal(SHEETS.length,4);
assert.deepEqual(SHEETS.flatMap(s=>s.questions.map(q=>q.id)),Object.keys(familyExpected));
for(const sheet of SHEETS)for(const q of sheet.questions){
 assert.equal(cellKey(transform(q.cells,q.op)),familyExpected[q.id],q.id+' independent coordinate answer');
 if(q.mixed)assert.equal(new Set(MIXED_OPTIONS.map(op=>cellKey(transform(q.cells,op)))).size,4,q.id+' unique operation');
 assert.ok(transform(q.cells,q.op).every(([x,y])=>Math.abs(x)<=3&&Math.abs(y)<=3));
 assert.ok(worksheetPage(sheet,true).includes('考え方'));
}
const output = resolve(process.env.CHECK_OUTPUT || 'work/r01-release-browser/start');
const nested = '/katachi-no-hoshi/';
const portalKey = 'katachi-planet:portal:v2';
const recordPrefix = 'manabitane:katachi:r01-course:v1:attempt:';
const entries = [
  { topic: 'lines', course: 'draw', step: 'points', index: 0, title: 'てんを うつす', engine: 'workshop', mode: 'points', variant: '', seed: 7, next: 8 },
  { topic: 'left-right', course: 'turn', step: 'left-right', index: 0, title: 'みぎ・ひだり', engine: 'contrast', mode: 'left-right', variant: '', seed: 7, next: 8 },
  { topic: 'compose', course: 'draw', step: 'compose', index: 2, title: 'かたちを つくる', engine: 'workshop', mode: 'compose', variant: '', seed: 18, next: 19 },
  { topic: 'rotate', course: 'turn', step: 'rotate', index: 1, title: 'くるっと まわす', engine: 'contrast', mode: 'rotate', variant: '', seed: 11, next: 12 },
  { topic: 'mirror', course: 'fold', step: 'mirror', index: 0, title: 'かがみの かたち', engine: 'contrast', mode: 'mirror', variant: '', seed: 8, next: 9 },
  { topic: 'fold', course: 'fold', step: 'fold-one', index: 1, title: '1回 おって ひらく', innerTitle: 'おって ひらく', engine: 'workshop', mode: 'fold', variant: 'one', seed: 11, next: 12 },
  { topic: 'blocks', course: 'space', step: 'total', index: 0, title: 'つみきの 全部の数', innerTitle: 'つみきの 数', engine: 'space', mode: 'count', variant: 'total', seed: 9, next: 10 },
  { topic: 'net', course: 'space', step: 'net', index: 5, title: 'はこの 向かいの面', engine: 'space', mode: 'net', variant: '', seed: 17, next: 18 },
];
const additional = [{"topic":"lines","course":"draw","step":"lines","index":1,"title":"せんを つなぐ","engine":"workshop","mode":"lines","variant":"","seed":44,"next":45,"innerTitle":"せんを つなぐ"},{"topic":"rotate","course":"turn","step":"transform","index":2,"title":"回転と 反転","innerTitle":"回す？ うつす？","engine":"contrast","mode":"transform","variant":"","seed":19,"next":20},{"topic":"fold","course":"fold","step":"fold-two","index":2,"title":"2回 おって ひらく","innerTitle":"おって ひらく","engine":"workshop","mode":"fold","variant":"two","seed":12,"next":13},{"topic":"blocks","course":"space","step":"hidden","index":1,"title":"かくれた つみき","innerTitle":"つみきの 数","engine":"space","mode":"count","variant":"hidden","seed":9,"next":10},{"topic":"blocks","course":"space","step":"front","index":2,"title":"正面から 見る","innerTitle":"どこから 見る？","engine":"space","mode":"view","variant":"front","seed":9,"next":10},{"topic":"blocks","course":"space","step":"right","index":3,"title":"右側から 見る","innerTitle":"どこから 見る？","engine":"space","mode":"view","variant":"right","seed":9,"next":10},{"topic":"blocks","course":"space","step":"top","index":4,"title":"上から 見る","innerTitle":"どこから 見る？","engine":"space","mode":"view","variant":"top","seed":9,"next":10}];
const topics = [...entries.map(e => e.topic), 'school'];
// Guard the read-only adapter against drift from the original standalone course.
const courseSource = await readFile(join(dist,'r01-course/index.html'),'utf8');
const historySource = await readFile('src/portal/r01-topic-history.ts','utf8');
const courseBank = JSON.parse(courseSource.match(/const SEED_BANK=(\{[^;]+\});const TEMPLATES=/)[1]);
const historyBank = JSON.parse(historySource.match(/export const COURSE_SEEDS:[^\n]+? = (\{[^;]+\});/)[1]);
const historySteps = JSON.parse(historySource.match(/export const TOPIC_STEPS:[^\n]+? = (\{[^;]+\});/)[1]);
assert.deepEqual(historyBank,courseBank,'home reader and actual course must use the same seed bank');
const actualSteps=JSON.parse(courseSource.match(/const TOPIC_STEPS = (\{[^;]+\});/)[1]);
assert.deepEqual(actualSteps,historySteps,'topic step allowlist and read-only adapter stay in sync');
assert.deepEqual([...entries,...additional].map(e=>e.step).sort(),Object.keys(courseBank).sort(),'browser covers every course step');
assert.deepEqual(Object.values(historySteps).flat().sort(),Object.keys(courseBank).sort(),'each existing step belongs to exactly one theme');
for(const entry of entries)assert.ok(historySteps[entry.topic].includes(entry.step),entry.topic+' starts in the mapped topic');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.webm': 'video/webm', '.vtt': 'text/vtt', '.woff2': 'font/woff2' };
const results = [], errors = [];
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
const labelOf = mount => mount === '/' ? 'root' : 'nested';
const report = (name, detail = {}) => { results.push({ name, ...detail }); console.log('PASS ' + name); };
const plainText = locator => locator.evaluate(el => { const copy = el.cloneNode(true); copy.querySelectorAll('rt,rp').forEach(e => e.remove()); return copy.textContent.trim(); });
const savedState = page => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)])));
const recordRows = page => page.evaluate(prefix => Object.keys(localStorage).filter(k => k.startsWith(prefix)).sort().map(k => JSON.parse(localStorage.getItem(k))), recordPrefix);
const fixture = (entry, i = 0) => ({ version: 1, id: 'start-qa-' + entry.step + '-0001', step: entry.step, seed: entry.seed, started: 1700000000000 + i, updated: 1700000000010 + i, hint: false, support: false, wrong: false, reveal: false, complete: true });

async function makePage(mount, width = 390, size = 'standard', rows = []) {
  // Use the default SW policy: Playwright's blocking init script reads the forbidden
  // navigator.serviceWorker getter in opaque lesson iframes. Every case has fresh caches.
  const context = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: width < 1024, reducedMotion: 'reduce', locale: 'ja-JP', timezoneId: 'Asia/Tokyo' });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', error => errors.push(page.url() + ' ' + error.message));
  page.on('response', response => { if (response.url().startsWith(origin + '/') && response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
  await page.addInitScript(({ portalKey, recordPrefix, rows, size }) => {
    // Do not access localStorage in the course's intentionally opaque-origin iframe.
    if (window.top !== window || localStorage.getItem(portalKey)) return;
    localStorage.setItem(portalKey, JSON.stringify({ version: 2, migratedV1: true, epoch: 'start-qa', episodes: [] }));
    localStorage.setItem('katachi-planet:text-size', size);
    localStorage.setItem('katachi-planet:ruby', 'on');
    localStorage.setItem('katachi-planet:qa-preserve', 'existing-value');
    for (const row of rows) localStorage.setItem(recordPrefix + row.id, JSON.stringify(row));
  }, { portalKey, recordPrefix, rows, size });
  const response = await page.goto(origin + mount + '#home');
  assert.equal(response.status(), 200);
  await page.locator('[data-home-entrance][href="#check"]').waitFor({ state: 'visible' });
  return { context, page };
}

async function guide(page, mount, topic) {
  await page.goto(origin + mount + '#check/' + topic);
  await page.locator('[data-r01-start="' + topic + '"]').waitFor({ state: 'visible' });
}

async function fits(page, selector, width) {
  const boxes = await page.locator(selector).evaluateAll(items => items.map(el => {
    const b = el.getBoundingClientRect();
    return { x: b.x, right: b.right, width: b.width, height: b.height, fits: el.scrollWidth <= el.clientWidth + 1 };
  }));
  assert.ok(boxes.length > 0, selector + ' exists');
  for (const box of boxes) {
    assert.ok(box.width >= 48 && box.height >= 48, selector + ' touch target: ' + JSON.stringify(box));
    assert.ok(box.fits && box.x >= -1 && box.right <= width + 1, selector + ' fits: ' + JSON.stringify(box));
  }
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'page has no horizontal overflow');
}

async function assertGuide(page, topic, width) {
  const root = page.locator('[data-r01-guide="detail"]');
  const primary = root.locator('a[data-r01-start]');
  assert.equal(await primary.count(), 1, 'one start action');
  assert.equal(await primary.getAttribute('data-r01-start'), topic);
  assert.equal(await primary.getAttribute('href'), topic === 'school' ? '#courses' : './r01-course/index.html?topic=' + topic);
  const options = root.locator('details[data-r01-options]');
  assert.equal(await options.count(), 1);
  assert.equal(await options.evaluate(el => el.open), false, 'alternatives start collapsed');
  assert.equal(await options.locator('.r01g-step').count(), 3, 'three existing related activities retained');
  for (const link of await options.locator('a').all()) assert.equal(await link.isVisible(), false, 'alternatives stay behind the disclosure');
  const first = await primary.boundingBox(), second = await options.locator(':scope > summary').boundingBox();
  assert.ok(first && second && first.y + first.height <= second.y + 1, 'start appears before other choices');
  assert.ok((await plainText(root.locator('h1'))).length > 0, 'topic has a readable heading');
  const choices=root.locator('[data-r01-step-choice]');
  assert.deepEqual(await choices.evaluateAll(items=>items.map(el=>el.dataset.r01StepChoice)),historySteps[topic]?.slice(1)??[]);
  if(await choices.count())await fits(page,'[data-r01-step-choice]',width);
  await fits(page, '[data-r01-start]', width);
  await fits(page, '[data-r01-options] > summary', width);
}

async function assertLesson(page, entry, { topic = entry.topic, seed = entry.seed, focused = true } = {}) {
  await page.locator('iframe.lesson-frame').waitFor({ state: 'visible' });
  const inner = page.frameLocator('iframe.lesson-frame');
  await inner.locator('h1').waitFor({ state: 'visible' });
  assert.equal(await plainText(page.locator('.course-head h1')), entry.title);
  assert.equal(await plainText(inner.locator('h1')), entry.innerTitle || entry.title);
  assert.equal(await page.locator('nav.steps [aria-current="step"]').getAttribute('data-step'), String(entry.index));
  assert.equal(await page.locator('iframe.lesson-frame').getAttribute('sandbox'), 'allow-scripts');
  assert.equal(await page.locator('iframe.lesson-frame').getAttribute('title'), entry.title + ' の練習');
  const handle = await page.locator('iframe.lesson-frame').elementHandle();
  const frame = await handle.contentFrame();
  const config = await frame.evaluate(() => window.__r01Course);
  assert.equal(config.engine, entry.engine);
  assert.equal(config.variant, entry.variant);
  const query = new URLSearchParams(config.query);
  assert.equal(query.get(entry.engine === 'contrast' ? 'topic' : 'mode'), entry.mode);
  assert.equal(query.get('seed'), String(seed));
  const engineRoot = '#' + entry.engine;
  const active = entry.engine === 'contrast' ? '[data-topic="' + entry.mode + '"]' : '[data-mode="' + entry.mode + '"]';
  assert.equal(await inner.locator(engineRoot + ' ' + active).getAttribute('aria-pressed'), 'true', 'the actual embedded exercise uses the requested mode');
  if (entry.variant === 'one') assert.equal(await inner.locator('[data-act="one"]').getAttribute('aria-pressed'), 'true');
  if (entry.variant === 'total') assert.equal(await inner.locator('[data-act="total"]').getAttribute('aria-pressed'), 'true');
  if (entry.variant === 'two') assert.equal(await inner.locator('[data-act="two"]').getAttribute('aria-pressed'), 'true');
  if (entry.variant === 'hidden') assert.equal(await inner.locator('[data-act="hidden"]').getAttribute('aria-pressed'), 'true');
  if (['front','right','top'].includes(entry.variant)) assert.equal(await inner.locator('[data-act="direction-'+entry.variant+'"]').getAttribute('aria-pressed'), 'true');
  if (focused) {
    assert.equal(await page.locator('#course').getAttribute('data-entry-topic'), topic);
    assert.equal(await page.locator('[data-topic-return]').getAttribute('href'), '../#check/' + topic);
    assert.equal(await page.locator('[data-course-sequence]').evaluate(el => el.open), false);
    assert.equal(await page.locator('nav.steps').isVisible(), false, 'other course steps are initially collapsed');
    const lessonBox = await page.locator('iframe.lesson-frame').boundingBox();
    const auxiliaryBox = await page.locator('section.panel').filter({ has: page.locator('a[href="#recommend"]') }).boundingBox();
    assert.ok(lessonBox && auxiliaryBox && lessonBox.y < auxiliaryBox.y, 'focused entry places the actual exercise before supplementary navigation');
  } else {
    assert.equal(await page.locator('[data-course-sequence]').count(), 0, 'legacy course keeps its original step navigation');
    assert.equal(await page.locator('nav.steps').isVisible(), true);
  }
  return { inner, config };
}

async function layoutSuite(mount, width, size) {
  const name = labelOf(mount) + '-' + width + '-' + size;
  const { context, page } = await makePage(mount, width, size);
  try {
    const before = await savedState(page);
    for (const topic of topics) {
      await guide(page, mount, topic);
      assert.equal(await page.locator('html').getAttribute('data-text-size'), size);
      await assertGuide(page, topic, width);
      if (topic === 'rotate' && ((width === 390 || width === 1280) || (width === 320 && size === 'large'))) {
        await page.evaluate(async () => { await document.fonts.ready; });
        await page.screenshot({ path: join(output, name + '-guide.png'), fullPage: true });
      }
    }
    // Keyboard activation verifies the real native disclosure, without forced clicks.
    const summary = page.locator('[data-r01-options] > summary');
    await summary.focus();
    await summary.press('Enter');
    assert.equal(await page.locator('[data-r01-options]').evaluate(el => el.open), true);
    assert.ok(await page.locator('[data-r01-options] .r01g-step').first().isVisible());
    assert.deepEqual(await savedState(page), before, 'reading guides and alternatives creates no saved learning state');
    report(name + ' all 9 guides: one start, retained alternatives, touch targets, no overflow');
  } finally { await context.close(); }
}

async function navigationSuite(mount) {
  const label = labelOf(mount);
  const { context, page } = await makePage(mount);
  try {
    const before = await savedState(page);
    for (const entry of entries) {
      await guide(page, mount, entry.topic);
      await page.locator('[data-r01-start="' + entry.topic + '"]').click();
      await page.waitForURL(origin + mount + 'r01-course/index.html?topic=' + entry.topic);
      await assertLesson(page, entry);
      assert.deepEqual(await savedState(page), before, 'opening ' + entry.topic + ' creates no record/cursor/draft');
      if (entry.topic === 'rotate') {
        await page.evaluate(async () => { await document.fonts.ready; });
        await page.screenshot({ path: join(output, label + '-390-focused-course.png'), fullPage: true });
      }
      await page.locator('[data-topic-return]').click();
      await page.waitForURL(origin + mount + '#check/' + entry.topic);
      await page.locator('[data-r01-start="' + entry.topic + '"]').waitFor({ state: 'visible' });
      report(label + ' ' + entry.topic + ' → exact lesson and same-topic return', { step: entry.step, index: entry.index });
    }
    await guide(page, mount, 'school');
    await page.locator('[data-r01-start="school"]').click();
    await page.waitForURL(origin + mount + '#courses');
    // hashchange updates the URL before the SPA replaces the previous guide heading.
    await page.waitForFunction(expected => {
      const heading = document.querySelector('main h1');
      if (document.body.dataset.page !== 'courses' || !heading) return false;
      const copy = heading.cloneNode(true);
      copy.querySelectorAll('rt,rp').forEach(el => el.remove());
      return copy.textContent.trim() === expected;
    }, '学年・科目');
    await page.locator('main h1').waitFor({ state: 'visible' });
    assert.equal(await plainText(page.locator('main h1')), '学年・科目');
    assert.equal(await page.locator('iframe.lesson-frame').count(), 0);
    assert.deepEqual(await savedState(page), before, 'all nine starts preserve saved state until evidence exists');
    report(label + ' school → existing grade/subject courses');
  } finally { await context.close(); }
}

async function stepChoiceSuite(mount) {
  const {context,page}=await makePage(mount,320,'large',additional.map(fixture));
  try {
    const before=await savedState(page);
    for(const entry of additional){
      await guide(page,mount,entry.topic);
      const link=page.locator('[data-r01-step-choice="'+entry.step+'"]');
      assert.equal(await link.getAttribute('href'),'./r01-course/index.html?topic='+entry.topic+'&step='+entry.step);
      assert.equal(await link.locator('[data-r01-step-history]').getAttribute('data-result'),'direct');
      await fits(page,'[data-r01-step-choice]',320);
      if(entry.step==='hidden')await page.screenshot({path:join(output,labelOf(mount)+'-320-large-blocks-choices.png'),fullPage:true});
      await link.click();
      await page.waitForURL(origin+mount+'r01-course/index.html?topic='+entry.topic+'&step='+entry.step);
      await assertLesson(page,entry,{seed:entry.next});
      assert.deepEqual(await savedState(page),before,'selecting an alternate step does not write learning records');
      await page.locator('[data-topic-return]').click();
      await page.waitForURL(origin+mount+'#check/'+entry.topic);
      await link.waitFor({state:'visible'});
      report(labelOf(mount)+' alternate '+entry.step+' exact next condition, saved status, 320px large and return');
    }
    for(const value of ['compose','mirror','__proto__','constructor','<svg/onload=window.__startInjected=1>','']){
      await page.goto(origin+mount+'r01-course/index.html?'+new URLSearchParams({topic:'rotate',step:value}));
      await assertLesson(page,entries.find(e=>e.topic==='rotate'));
      assert.equal(await page.evaluate(()=>window.__startInjected),undefined);
    }
    assert.deepEqual(await savedState(page),before);
    report(labelOf(mount)+' invalid and cross-topic step parameters fall back to original first exercise');
  }finally{await context.close();}
}

async function miniLabSuite(mount,width,size) {
  const {context,page}=await makePage(mount,width,size);
  const topics=['left-right','rotate','mirror','net'];
  try {
    const before=await savedState(page);
    for(const topic of topics){
      await guide(page,mount,topic);
      const lab=page.locator('[data-r01-mini="'+topic+'"]');
      const summary=lab.locator(':scope > summary');
      assert.equal(await lab.evaluate(el=>el.open),false);
      await fits(page,'[data-r01-mini] > summary',width);
      await summary.click();
      assert.equal(await lab.evaluate(el=>el.open),true);
      await fits(page,'[data-mini-stage]',width);
      const display=lab.locator('[data-mini-display]');
      const labels=[];
      for(const stage of [0,1,2,0]){
        const btn=lab.locator('[data-mini-stage="'+stage+'"]');
        await btn.click();
        assert.equal(await display.getAttribute('data-stage'),String(stage));
        assert.deepEqual(await lab.locator('[data-mini-stage]').evaluateAll(items=>items.map(e=>e.getAttribute('aria-pressed'))),[0,1,2].map(i=>String(i===stage)));
        const svg=display.locator('svg');
        const box=await svg.boundingBox();
        assert.ok(box&&box.width>100&&box.x>=-1&&box.x+box.width<=width+1,'diagram fits viewport');
        assert.equal(await svg.getAttribute('role'),'img');
        labels.push(await svg.getAttribute('aria-label'));
        assert.ok((await lab.locator('[data-mini-prompt]').innerText()).length>5);
        if(stage===2&&width===320)await lab.screenshot({path:join(output,labelOf(mount)+'-'+topic+'-mini-large.png')});
      }
      assert.equal(new Set(labels.slice(0,3)).size,3,'each stage describes distinct geometry');
      assert.equal(labels[0],labels[3],'return to original');
      await lab.locator('[data-mini-stage="1"]').focus();
      await page.keyboard.press('Enter');
      assert.equal(await display.getAttribute('data-stage'),'1');
      assert.ok(await lab.locator('[data-mini-stage="1"]').evaluate(el=>document.activeElement===el),'keyboard focus stays on stage control');
      await page.locator('[data-r01-start="'+topic+'"]').click();
      await assertLesson(page,entries.find(e=>e.topic===topic));
      await page.locator('[data-topic-return]').click();
      await page.locator('[data-r01-start="'+topic+'"]').waitFor();
      assert.equal(await page.locator('[data-r01-mini]').evaluate(el=>el.open),false,'fresh guide resets optional example');
      assert.deepEqual(await savedState(page),before,'worked examples never write records or drafts');
      report(labelOf(mount)+' '+width+' '+topic+' mini lab stages, keyboard, practice and return');
    }
    await guide(page,mount,'blocks');
    assert.equal(await page.locator('[data-r01-mini]').count(),0);
  }finally{await context.close();}
}

async function miniQuizSuite(mount,width,size) {
  const {context,page}=await makePage(mount,width,size);
  const keys={'left-right':['B','C','A'],rotate:['B','C','A'],mirror:['A','C','B'],net:['B','C','A'],lines:['B','C','A'],compose:['B','A','C'],fold:['A','B','C'],blocks:['B','C','A']};
  let failure=false;
  await context.tracing.start({screenshots:true,snapshots:true,sources:false});
  try {
    const before=await savedState(page);
    for(const [topic,answers] of Object.entries(keys)){
      await guide(page,mount,topic);
      const quiz=page.locator('[data-r01-quiz="'+topic+'"]');
      assert.equal(await quiz.evaluate(el=>el.open),false);
      await quiz.locator(':scope > summary').click();
      await fits(page,'[data-quiz-level], [data-quiz-choice], [data-quiz-check], [data-quiz-reset]',width);
      const labels=[];
      for(let level=0;level<3;level++){
        const current=quiz.locator('[data-quiz-level="'+level+'"]');
        const check=quiz.locator('[data-quiz-check]'),feedback=quiz.locator('[data-quiz-feedback]');
        await current.click();
        assert.equal(await current.getAttribute('aria-pressed'),'true');
        assert.equal(await check.isDisabled(),true);
        const figure=quiz.locator('[data-quiz-figure] svg');
        labels.push(await figure.getAttribute('aria-label'));
        assert.ok(!(await figure.getAttribute('aria-label')).includes('正解は'));
        const correct=answers[level],wrong=['A','B','C'].find(c=>c!==correct);
        await quiz.locator('[data-quiz-choice="'+wrong+'"]').click();
        await check.click();
        assert.equal(await feedback.getAttribute('data-status'),'retry');
        assert.match(await plainText(feedback),/もういちど/);
        assert.equal(await quiz.locator('[data-quiz-next]').isVisible(),false);
        assert.ok(!(await figure.getAttribute('aria-label')).includes('正解は'));
        const right=quiz.locator('[data-quiz-choice="'+correct+'"]');
        await right.focus();
        await page.keyboard.press('Enter');
        assert.equal(await right.getAttribute('aria-pressed'),'true');
        await check.click();
        assert.equal(await feedback.getAttribute('data-status'),'correct');
        assert.match(await plainText(feedback),/できた/);
        assert.match(await figure.getAttribute('aria-label'),new RegExp('正解は'+correct));
        assert.equal(await check.isDisabled(),true);
        assert.equal(await right.isDisabled(),true);
        if(level===2&&width===320)await quiz.screenshot({path:join(output,labelOf(mount)+'-'+topic+'-quiz-large.png')});
        if(level<2){
          await quiz.locator('[data-quiz-next]').click();
          assert.equal(await quiz.locator('[data-quiz-level="'+(level+1)+'"]').getAttribute('aria-pressed'),'true');
          assert.equal(await check.isDisabled(),true);
          assert.equal(await feedback.textContent(),'');
        }else assert.equal(await quiz.locator('[data-quiz-next]').isVisible(),false);
      }
      assert.equal(new Set(labels).size,3);
      await quiz.locator('[data-quiz-reset]').click();
      assert.equal(await quiz.locator('[data-quiz-check]').isDisabled(),true);
      assert.equal(await quiz.locator('[data-quiz-feedback]').textContent(),'');
      assert.equal(await quiz.locator('[data-quiz-choice]:disabled').count(),0);
      await quiz.locator('a[href="./r01-course/index.html?topic='+topic+'"]').click();
      await assertLesson(page,entries.find(e=>e.topic===topic));
      await page.locator('[data-topic-return]').click();
      await page.locator('[data-r01-start="'+topic+'"]').waitFor();
      assert.equal(await page.locator('[data-r01-quiz]').evaluate(el=>el.open),false);
      assert.deepEqual(await savedState(page),before,'mini quiz never changes saved learning records');
      report(labelOf(mount)+' '+width+' '+topic+' 3 quizzes: wrong/hint, correct, next, reset, keyboard and no writes');
    }
    await guide(page,mount,'school');
    assert.equal(await page.locator('[data-r01-quiz]').count(),0);
  }catch(error){
    failure=true;
    throw error;
  }finally{
    const tracePath=join(output,labelOf(mount)+'-'+width+'-mini-quiz-failure.zip');
    try{await context.tracing.stop(failure?{path:tracePath}:{});}catch(error){console.warn('Mini quiz trace diagnostic unavailable: '+String(error));}
    await context.close();
  }
}

async function variantSuite(mount,width,size){
 const {context,page}=await makePage(mount,width,size);
 const expected=[{'left-right':['C','A','A'],rotate:['A','C','B'],mirror:['B','A','C'],net:['A','B','C'],lines:['C','A','B'],compose:['C','B','A'],fold:['B','B','B'],blocks:['B','B','B']},{'left-right':['B','C','C'],rotate:['C','A','C'],mirror:['A','C','B'],net:['B','A','B'],lines:['A','B','C'],compose:['A','C','B'],fold:['C','C','C'],blocks:['A','A','C']}];
 try{
  const before=await savedState(page);
  for(const topic of Object.keys(expected[0])){
   await guide(page,mount,topic);
   const quiz=page.locator('[data-r01-quiz="'+topic+'"]');
   await quiz.locator(':scope > summary').click();
   await fits(page,'[data-quiz-variant]',width);
   const status=quiz.locator('[data-quiz-variant-label]'),change=quiz.locator('[data-quiz-variant]'),figure=quiz.locator('[data-quiz-figure] svg');
   const check=quiz.locator('[data-quiz-check]'),feedback=quiz.locator('[data-quiz-feedback]');
   for(let level=0;level<3;level++){
    const current=quiz.locator('[data-quiz-level="'+level+'"]');
    await current.click();
    assert.equal(await status.getAttribute('data-variant'),'0');
    const original=await figure.getAttribute('aria-label');
    const labels=[original];
    for(let v=1;v<=2;v++){
     await change.focus();await page.keyboard.press('Enter');
     assert.ok(await change.evaluate(el=>document.activeElement===el));
     assert.equal(await status.getAttribute('data-variant'),String(v));
     assert.equal(await current.getAttribute('aria-pressed'),'true');
     assert.equal(await check.isDisabled(),true);
     assert.equal(await feedback.textContent(),'');
     assert.equal(await quiz.locator('[data-quiz-choice][aria-pressed="true"]').count(),0);
     labels.push(await figure.getAttribute('aria-label'));
     assert.ok(!labels.at(-1).includes('正解は'));
     const answer=expected[v-1][topic][level],wrong=['A','B','C'].find(c=>c!==answer);
     await quiz.locator('[data-quiz-choice="'+wrong+'"]').click();await check.click();
     assert.equal(await feedback.getAttribute('data-status'),'retry');
     await quiz.locator('[data-quiz-choice="'+answer+'"]').click();await check.click();
     assert.equal(await feedback.getAttribute('data-status'),'correct');
     assert.match(await figure.getAttribute('aria-label'),new RegExp('正解は'+answer));
     await quiz.locator('[data-quiz-reset]').click();
     assert.equal(await status.getAttribute('data-variant'),String(v),'retry keeps the same figure');
     assert.equal(await figure.getAttribute('aria-label'),labels.at(-1));
     assert.equal(await check.isDisabled(),true);
     if(width===320&&level===2&&v===2)await quiz.screenshot({path:join(output,labelOf(mount)+'-'+topic+'-variant-large.png')});
    }
    assert.equal(new Set(labels).size,3);
    await change.click();
    assert.equal(await status.getAttribute('data-variant'),'0');
    assert.equal(await figure.getAttribute('aria-label'),original);
   }
   // Jumping to a different skill always starts that skill's first condition.
   await change.click();await quiz.locator('[data-quiz-level="0"]').click();
   assert.equal(await status.getAttribute('data-variant'),'0');
   await change.click();
   await quiz.locator('[data-quiz-choice="'+expected[0][topic][0]+'"]').click();await check.click();
   await quiz.locator('[data-quiz-next]').click();
   assert.equal(await status.getAttribute('data-variant'),'0');
   assert.equal(await quiz.locator('[data-quiz-level="1"]').getAttribute('aria-pressed'),'true');
   assert.deepEqual(await savedState(page),before);
   report(labelOf(mount)+' '+width+' '+topic+' all six variant conditions: answer, retry, cycle, next and no writes');
  }
 }finally{await context.close();}
}

async function practiceTrailSuite(mount,width,size){
 const {context,page}=await makePage(mount,width,size);
 const answers=[['B','A','C'],['C','C','A'],['A','B','C']]; // rotate: rows are skill levels, columns are drawing variants
 try{
  const before=await savedState(page);
  await guide(page,mount,'rotate');
  const quiz=page.locator('[data-r01-quiz="rotate"]');
  await quiz.locator(':scope > summary').click();
  const count=quiz.locator('[data-quiz-trail-count]'),next=quiz.locator('[data-quiz-trail-next]'),check=quiz.locator('[data-quiz-check]');
  const choose=async answer=>{await quiz.locator('[data-quiz-choice="'+answer+'"]').click();await check.click();};
  assert.equal(await count.getAttribute('data-completed'),'0');
  assert.equal(await next.isVisible(),false);
  await choose('A');
  assert.equal(await count.getAttribute('data-completed'),'0');
  for(let level=0;level<3;level++)for(let variant=0;variant<3;variant++){
   assert.equal(await quiz.locator('[data-quiz-level="'+level+'"]').getAttribute('aria-pressed'),'true');
   assert.equal(await quiz.locator('[data-quiz-variant-label]').getAttribute('data-variant'),String(variant));
   await choose(answers[level][variant]);
   const done=level*3+variant+1;
   assert.equal(await count.getAttribute('data-completed'),String(done));
   assert.equal(await next.isVisible(),done<9);
   if(done===1){
    await quiz.locator('[data-quiz-reset]').click();
    await choose(answers[level][variant]);
    assert.equal(await count.getAttribute('data-completed'),'1','repeating the same drawing does not increment');
    await quiz.locator(':scope > summary').click();
    await quiz.locator(':scope > summary').click();
    assert.equal(await count.getAttribute('data-completed'),'1','closing disclosure preserves this page session');
    await fits(page,'[data-quiz-trail-next]',width);
   }
   if(done<9){
    await next.focus();await page.keyboard.press('Enter');
    assert.equal(await check.isDisabled(),true);
    assert.equal(await quiz.locator('[data-quiz-choice][aria-pressed="true"]').count(),0);
    assert.ok(await quiz.locator('[data-quiz-choice="A"]').evaluate(el=>document.activeElement===el));
   }
  }
  assert.ok((await count.textContent()).includes('9 / 9'));
  assert.deepEqual(await savedState(page),before,'trail never writes to learning records');
  await page.reload();await guide(page,mount,'rotate');
  await page.locator('[data-r01-quiz="rotate"] > summary').click();
  assert.equal(await page.locator('[data-quiz-trail-count]').getAttribute('data-completed'),'0');
  assert.deepEqual(await savedState(page),before,'new page has no persisted trail');
  report(labelOf(mount)+' '+width+' nine-drawing trail: wrong answer, dedup, disclosure, keyboard, complete, reload, no writes');
 }finally{await context.close();}
}

async function focusedReviewSuite(mount,width,size){
 const {context,page}=await makePage(mount,width,size);
 try{
  const before=await savedState(page);
  await guide(page,mount,'rotate');
  const quiz=page.locator('[data-r01-quiz="rotate"]');
  await quiz.locator(':scope > summary').click();
  const panel=quiz.locator('[data-quiz-review-panel]'),count=quiz.locator('[data-quiz-review-count]');
  const next=quiz.locator('[data-quiz-review-next]'),mode=quiz.locator('[data-quiz-review-mode]');
  const check=quiz.locator('[data-quiz-check]'),feedback=quiz.locator('[data-quiz-feedback]');
  const choose=async answer=>{await quiz.locator('[data-quiz-choice="'+answer+'"]').click();await check.click();};
  const pending=async n=>{assert.equal(await count.getAttribute('data-pending'),String(n));};
  const position=async(level,variant)=>{
   assert.equal(await quiz.locator('[data-quiz-level="'+level+'"]').getAttribute('aria-pressed'),'true');
   assert.equal(await quiz.locator('[data-quiz-variant-label]').getAttribute('data-variant'),String(variant));
   assert.equal(await check.isDisabled(),true);
  };
  assert.equal(await panel.isVisible(),false);assert.equal(await mode.isVisible(),false);
  await choose('A');await pending(1);
  await choose('A');await pending(1);
  await choose('B');await pending(1); // ordinary retry stays in queue
  await quiz.locator('[data-quiz-level="2"]').click();
  await quiz.locator('[data-quiz-variant]').click();
  await choose('A');await pending(2); // third skill, second drawing correct B
  await fits(page,'[data-quiz-review-next]',width);
  await next.focus();await page.keyboard.press('Enter');
  await position(0,0);assert.ok(await mode.isVisible());
  assert.ok(await quiz.locator('[data-quiz-choice="A"]').evaluate(el=>document.activeElement===el));
  await choose('A');await pending(2);
  await choose('B');await pending(2); // review attempt with a wrong check does not clear
  await next.click();await position(2,1);await choose('B');await pending(1);
  assert.ok((await feedback.textContent()).includes('ふくしゅう できたね'));
  await next.click();await position(0,0);
  await quiz.locator('[data-quiz-reset]').click();await position(0,0);
  assert.ok(await mode.isVisible());
  await choose('B');await pending(0);
  assert.equal(await panel.isVisible(),false);
  assert.equal(await quiz.locator('[data-quiz-trail-count]').getAttribute('data-completed'),'2');
  await quiz.locator('[data-quiz-reset]').click();await choose('A');await pending(1);
  await quiz.locator('[data-quiz-level="1"]').click();
  assert.equal(await mode.isVisible(),false);await pending(1);
  await next.click();await position(0,0);await pending(1);
  assert.deepEqual(await savedState(page),before,'review is not a persisted learning record');
  await page.reload();await guide(page,mount,'rotate');
  await page.locator('[data-r01-quiz="rotate"] > summary').click();
  assert.equal(await page.locator('[data-quiz-review-count]').getAttribute('data-pending'),'0');
  assert.equal(await page.locator('[data-quiz-review-panel]').isVisible(),false);
  assert.deepEqual(await savedState(page),before);
  report(labelOf(mount)+' '+width+' focused review: duplicate errors, ordinary retry, fresh checks, wrap, requeue, exit, keyboard and no writes');
 }finally{await context.close();}
}

async function studyStepsSuite(mount,width,size){
 const {context,page}=await makePage(mount,width,size);
 try{
  const before=await savedState(page);
  for(const [topic,answer,nextAnswer] of [['rotate','B','A'],['fold','A','B']]){
   await guide(page,mount,topic);
   const quiz=page.locator('[data-r01-quiz="'+topic+'"]');
   await quiz.locator(':scope > summary').click();
   const steps=quiz.locator('[data-quiz-study-step]'),note=quiz.locator('[data-quiz-study-note]');
   const micro=quiz.locator('[data-quiz-guide]'),visual=quiz.locator('[data-visual-hint]');
   const next=quiz.locator('[data-quiz-study-next]'),check=quiz.locator('[data-quiz-check]');
   const figure=quiz.locator('[data-quiz-figure] svg'),count=quiz.locator('[data-quiz-trail-count]');
   const choose=async value=>{await quiz.locator('[data-quiz-choice="'+value+'"]').click();await check.click();};
   const pressed=async id=>{assert.equal(await quiz.locator('[data-quiz-study-step="'+id+'"]').getAttribute('aria-pressed'),'true');assert.equal(await quiz.locator('[data-quiz-study-step][aria-pressed="true"]').count(),1);};
   assert.equal(await steps.count(),3);assert.equal(await quiz.locator('[data-quiz-study-step][aria-pressed="true"]').count(),0);
   assert.equal(await micro.getAttribute('open'),null);assert.equal(await visual.getAttribute('open'),null);
   assert.equal(await next.isVisible(),false);
   await fits(page,'[data-quiz-study-step]',width);
   await quiz.locator('[data-quiz-study-step="observe"]').focus();await page.keyboard.press('Enter');
   await pressed('observe');assert.equal(await micro.evaluate(el=>el.open),true);assert.equal(await visual.evaluate(el=>el.open),false);
   assert.ok(await micro.locator(':scope > summary').evaluate(el=>document.activeElement===el));
   assert.ok((await note.textContent()).includes('ちいさな とい'));
   await quiz.locator('[data-quiz-study-step="move"]').click();
   await pressed('move');assert.equal(await micro.evaluate(el=>el.open),false);assert.equal(await visual.evaluate(el=>el.open),true);
   await visual.locator('[data-visual-next]').click();
   assert.equal(await visual.locator('[data-visual-hint-frame]').getAttribute('data-hint-step'),'1');
   assert.equal(await check.isDisabled(),true);assert.equal(await count.getAttribute('data-completed'),'0');
   await quiz.locator('[data-quiz-study-step="try"]').click();
   await pressed('try');assert.equal(await micro.evaluate(el=>el.open),false);assert.equal(await visual.evaluate(el=>el.open),false);
   assert.ok(await quiz.locator('[data-quiz-prompt]').evaluate(el=>document.activeElement===el));
   await micro.locator(':scope > summary').click();assert.ok(await micro.evaluate(el=>el.open),'hints stay available in try mode');
   await quiz.locator('[data-quiz-study-step="move"]').click();
   const first=await figure.getAttribute('aria-label');
   await choose(answer);assert.equal(await count.getAttribute('data-completed'),'1');assert.ok(await next.isVisible());
   await fits(page,'[data-quiz-study-next]',width);
   await next.focus();await page.keyboard.press('Enter');
   await pressed('try');assert.equal(await quiz.locator('[data-quiz-variant-label]').getAttribute('data-variant'),'1');
   assert.notEqual(await figure.getAttribute('aria-label'),first);
   assert.equal(await check.isDisabled(),true);assert.equal(await count.getAttribute('data-completed'),'1');
   assert.equal(await micro.evaluate(el=>el.open),false);assert.equal(await visual.evaluate(el=>el.open),false);
   await choose(nextAnswer);assert.equal(await count.getAttribute('data-completed'),'2');assert.equal(await next.isVisible(),false);
   await quiz.locator('[data-quiz-reset]').click();
   assert.equal(await quiz.locator('[data-quiz-study-step][aria-pressed="true"]').count(),0);
   assert.equal(await count.getAttribute('data-completed'),'2');
   assert.deepEqual(await savedState(page),before,'study steps never write existing learning state');
   report(labelOf(mount)+' '+width+' '+topic+' study choices, optional hints, keyboard, new drawing, reset, no writes');
  }
 }finally{await context.close();}
}

async function transformMixSuite(mount,width,size){
 const {context,page}=await makePage(mount,width,size);
 const answers=['right','mirror','left','half','mirror','half','right','left','left','right','half','mirror'];
 try{
  const before=await savedState(page);
  for(const topic of ['left-right','rotate','mirror']){
   await guide(page,mount,topic);
   const mix=page.locator('[data-r01-mix]');
   assert.equal(await mix.count(),1);
   assert.equal(await mix.evaluate(el=>el.open),false);
  }
  await guide(page,mount,'fold');assert.equal(await page.locator('[data-r01-mix]').count(),0);
  await guide(page,mount,'rotate');
  const mix=page.locator('[data-r01-mix]');await mix.locator(':scope > summary').click();
  const count=mix.locator('[data-mix-count]'),position=mix.locator('[data-mix-position]'),check=mix.locator('[data-mix-check]'),next=mix.locator('[data-mix-next]'),prev=mix.locator('[data-mix-prev]'),feedback=mix.locator('[data-mix-feedback]');
  await fits(page,'[data-mix-choice],[data-mix-check],[data-mix-hint],[data-mix-reset],[data-mix-prev],[data-mix-next]',width);
  assert.equal(await prev.isDisabled(),true);assert.equal(await check.isDisabled(),true);
  assert.equal(await mix.locator('[data-mix-figures] svg').count(),2);
  const choose=async action=>{await mix.locator('[data-mix-choice="'+action+'"]').click();await check.click();};
  await mix.locator('[data-mix-hint]').click();
  assert.ok((await feedback.textContent()).includes('きょり'));
  assert.equal(await count.getAttribute('data-count'),'0');
  await choose('mirror');assert.equal(await feedback.getAttribute('data-result'),'practice');assert.equal(await count.getAttribute('data-count'),'0');
  for(let i=0;i<answers.length;i++){
   assert.equal(await position.getAttribute('data-index'),String(i));
   await choose(answers[i]);assert.equal(await feedback.getAttribute('data-result'),'correct');
   assert.equal(await count.getAttribute('data-count'),String(i+1));
   assert.equal(await check.isDisabled(),true);
   if(i===0){await mix.locator('[data-mix-reset]').click();await choose(answers[i]);assert.equal(await count.getAttribute('data-count'),'1');}
   if(i<answers.length-1){
    await next.focus();await page.keyboard.press('Enter');
    assert.ok(await mix.locator('[data-mix-heading]').evaluate(el=>el===document.activeElement));
    assert.equal(await check.isDisabled(),true);
   }
  }
  assert.equal(await next.isDisabled(),true);assert.ok((await count.textContent()).includes('12 / 12'));
  await prev.click();assert.equal(await position.getAttribute('data-index'),'10');
  await choose(answers[10]);assert.equal(await count.getAttribute('data-count'),'12');
  assert.deepEqual(await savedState(page),before);
  await guide(page,mount,'mirror');await page.locator('[data-r01-mix] > summary').click();
  assert.equal(await page.locator('[data-mix-count]').getAttribute('data-count'),'0');
  assert.deepEqual(await savedState(page),before);
  report(labelOf(mount)+' '+width+' mixed transforms: 12 answers, hints, retries, keyboard, deduplication and no writes');
 }finally{await context.close();}
}

async function familyPaperSuite(mount,width){
 const {context,page}=await makePage(mount,width,'standard');
 try{
  const before=await savedState(page);
  await guide(page,mount,'rotate');
  await page.locator('[data-r01-options] > summary').click();
  const link=page.locator('[data-r01-options] a[href="./r01-family-paper/index.html?sheet=quarter"]');
  assert.equal(await link.count(),1);
  await link.click();
  const count=page.locator('[data-family-count]'),visible=page.locator('.page:not([hidden])');
  await count.waitFor({state:'visible'});
  assert.equal(await visible.count(),1);
  assert.equal(await visible.first().getAttribute('data-family-sheet'),'quarter');
  assert.equal(await visible.first().getAttribute('data-family-side'),'student');
  assert.equal(await visible.locator('[data-family-question="F01"] figure:nth-child(2) [data-cell]').count(),0,'student drawing area is empty');
  await fits(page,'[data-family-choice],[data-family-output],[data-family-color],[data-print]',width);
  await page.locator('[data-family-choice="all"]').click();
  assert.equal(await visible.count(),4);
  await page.locator('[data-family-output="answers"]').click();
  assert.equal(await visible.count(),4);
  assert.equal(await visible.locator('[data-family-question="F01"] figure:nth-child(2) [data-cell]').count(),3);
  await page.locator('[data-family-output="both"]').click();
  assert.equal(await visible.count(),8);
  await page.locator('[data-family-color="mono"]').click();
  assert.ok(await page.locator('body').evaluate(e=>e.classList.contains('mono')));
  await page.locator('[data-family-choice="mixed"]').click();
  assert.equal(await visible.count(),2);
  assert.equal(await page.locator('.page[data-family-sheet="mixed"][data-family-side="answers"] .correct').count(),2);
  await page.evaluate(()=>{window.print=()=>{window.__printCalled=true;};});
  await page.locator('[data-print]').click();
  assert.ok(await page.evaluate(()=>window.__printCalled));
  await page.emulateMedia({media:'print'});
  assert.equal(await page.locator('.toolbar').isVisible(),false);
  assert.equal(await visible.count(),2);
  assert.equal(await page.locator('.page.last-visible').count(),1);
  const paper=await visible.evaluateAll(pages=>pages.map(p=>({w:p.getBoundingClientRect().width,h:p.getBoundingClientRect().height,overflow:p.scrollHeight>p.clientHeight+1,exercises:[...p.querySelectorAll('.exercise')].map(e=>e.scrollHeight>e.clientHeight+1)})));
  for(const p of paper){assert.ok(Math.abs(p.w-210*96/25.4)<1);assert.ok(Math.abs(p.h-297*96/25.4)<1);assert.equal(p.overflow,false);assert.ok(p.exercises.every(v=>!v),'exercise fits on A4');}
  await page.locator('.page.last-visible').screenshot({path:join(output,labelOf(mount)+'-'+width+'-family-mixed-print.png')});
  await page.emulateMedia({media:'screen'});
  assert.deepEqual(await savedState(page),before,'paper selection and printing never write learning records');
  await page.locator('.links a[href="../r01-paper/index.html"]').click();
  await page.locator('[data-pack-choice="basic"]').waitFor({state:'visible'});
  assert.equal(await page.locator('a[href="../r01-family-paper/index.html"]').count(),1);
  report(labelOf(mount)+' '+width+' family paper: eight exercises, student/answer filters, mono, A4, print and legacy navigation');
 }finally{await context.close();}
}

async function paperCycleSuite(mount,width,size){
 const {context,page}=await makePage(mount,width,size);
 const cases=[
  {sheet:'quarter',topic:'rotate',level:0,variant:1,answer:'A',step:'rotate'},
  {sheet:'turn',topic:'rotate',level:2,variant:1,answer:'B',step:'rotate'},
  {sheet:'mirror',topic:'mirror',level:1,variant:1,answer:'A',step:'mirror'},
  {sheet:'mixed',topic:'rotate',index:4,answer:'mirror',step:'transform'},
 ];
 try{
  const before=await savedState(page);
  assert.equal(familyCycleLinks('all').length,4);assert.deepEqual(familyCycleLinks('__proto__'),[]);
  for(const c of cases){
   await guide(page,mount,c.topic);
   const row=page.locator('[data-paper-cycle-sheet="'+c.sheet+'"]');
   assert.equal(await row.count(),1);
   const path='#check/'+c.topic+'?paper='+c.sheet;
   const course='./r01-course/index.html?topic='+c.topic+'&step='+c.step;
   assert.equal(await row.locator('[data-paper-cycle-learn]').getAttribute('href'),course);
   assert.equal(await row.locator('[data-paper-cycle-try]').getAttribute('href'),path);
   await fits(page,'[data-paper-cycle-sheet] a',width);
   // First open the related worksheet and verify that all routes match.
   await row.locator('[data-paper-cycle-print]').click();
   await page.locator('[data-family-choice="'+c.sheet+'"][aria-pressed="true"]').waitFor();
   assert.equal(await page.locator('[data-family-cycle-sheet]').count(),1);
   const returnLink=page.locator('[data-family-cycle="try"]');
   assert.equal(await returnLink.getAttribute('href'),'../'+path);
   assert.equal(await page.locator('[data-family-cycle="learn"]').getAttribute('href'),'../'+course.slice(2));
   await fits(page,'[data-family-cycle]',width);
   await page.locator('[data-family-output="answers"]').click();
   assert.equal(await page.locator('.page:not([hidden])').getAttribute('data-family-side'),'answers');
   // Print/answer viewing does not award a learning result.
   assert.deepEqual(await savedState(page),before);
   await returnLink.focus();await page.keyboard.press('Enter');
   await page.waitForURL(origin+mount+path);
   const summary=page.locator('[data-r01-paper-return-focus]');
   await summary.waitFor({state:'visible'});
   assert.ok(await summary.evaluate(el=>el===document.activeElement),'followup summary focused');
   if(c.index===undefined){
    const quiz=page.locator('[data-r01-quiz="'+c.topic+'"]');
    assert.ok(await quiz.evaluate(el=>el.open));
    assert.equal(await quiz.locator('[data-quiz-level="'+c.level+'"]').getAttribute('aria-pressed'),'true');
    assert.equal(await quiz.locator('[data-quiz-variant-label]').getAttribute('data-variant'),String(c.variant));
    assert.equal(await quiz.locator('[data-quiz-trail-count]').getAttribute('data-completed'),'0');
    assert.equal(await quiz.locator('[data-quiz-check]').isDisabled(),true);
    assert.equal(await quiz.locator('[data-quiz-guide]').evaluate(el=>el.open),false);
    assert.equal(await quiz.locator('[data-visual-hint]').evaluate(el=>el.open),false);
    await quiz.locator('[data-quiz-choice="'+c.answer+'"]').click();await quiz.locator('[data-quiz-check]').click();
    assert.equal(await quiz.locator('[data-quiz-trail-count]').getAttribute('data-completed'),'1');
   }else{
    const mix=page.locator('[data-r01-mix]');
    assert.ok(await mix.evaluate(el=>el.open));
    assert.equal(await mix.locator('[data-mix-position]').getAttribute('data-index'),String(c.index));
    assert.equal(await mix.locator('[data-mix-count]').getAttribute('data-count'),'0');
    await mix.locator('[data-mix-choice="'+c.answer+'"]').click();await mix.locator('[data-mix-check]').click();
    assert.equal(await mix.locator('[data-mix-count]').getAttribute('data-count'),'1');
   }
   assert.deepEqual(await savedState(page),before,'digital followup remains a session-only practice');
  }
  for(const bad of ['#check/rotate?paper=mirror','#check/rotate?paper=__proto__','#check/rotate?paper=quarter&paper=turn','#check/fold?paper=quarter']){
   await page.goto(origin+mount+bad);await page.locator('[data-r01-guide="detail"]').waitFor();
   assert.equal(await page.locator('[data-r01-paper-return-focus]').count(),0);
   assert.equal(await page.locator('[data-r01-quiz][open],[data-r01-mix][open]').count(),0);
  }
  assert.deepEqual(await savedState(page),before);
  report(labelOf(mount)+' '+width+' four paper cycles: matching sheet/route, actual answer, focus, invalid routes, no saved writes');
 }finally{await context.close();}
}

async function curriculumReviewSuite(mount,width,size){
 const {context,page}=await makePage(mount,width,size);
 try{
  const before=await savedState(page);
  await page.goto(origin+mount+'#courses');
  const entry=page.locator('[data-curriculum-map-link]');
  await entry.waitFor({state:'visible'});
  await entry.click();
  const scope=page.locator('[data-curriculum-scope]');
  await scope.waitFor({state:'visible'});
  assert.equal(await scope.evaluate(e=>e.open),false);
  assert.equal(await page.locator('[data-curriculum-route]').count(),5);
  assert.equal(await page.locator('[data-route-foundation]').count(),5);
  await fits(page,'[data-route-foundation]',width);
  assert.equal(await page.locator('.hs-route-grade').count(),await page.locator('[data-curriculum-route] .hs-star').count());
  for(const route of await page.locator('[data-curriculum-route]').all()){
   assert.ok(await route.locator('.hs-star').count()>=7);
   const hrefs=await route.locator('.hs-star').evaluateAll(links=>links.map(a=>a.getAttribute('href')));
   assert.equal(new Set(hrefs).size,hrefs.length);
   assert.ok(hrefs.every(href=>href.startsWith('#task/')));
  }
  await scope.locator('summary').focus();await page.keyboard.press('Enter');
  assert.ok(await scope.evaluate(e=>e.open));
  assert.equal(await scope.locator('[data-curriculum-grade]').count(),16);
  await fits(page,'[data-curriculum-grade]',width);
  assert.ok((await scope.textContent()).includes('416'));
  assert.ok((await scope.textContent()).includes('75'));
  const grade=scope.locator('[data-curriculum-grade="小4"]');
  assert.equal(await grade.getAttribute('href'),'#courses/'+encodeURIComponent('小4'));
  await grade.click();
  await page.waitForURL(origin+mount+'#courses/'+encodeURIComponent('小4'));
  await page.locator('.portal-page h1').waitFor({state:'visible'});
  assert.deepEqual(await savedState(page),before,'curriculum navigation never awards learning results');
  await page.goto(origin+mount+'#routes');await page.locator('[data-route-foundation]').first().waitFor();
  await page.locator('[data-route-foundation]').first().click();
  await page.waitForURL(origin+mount+'#check/rotate');
  await page.locator('[data-r01-start="rotate"]').waitFor();
  assert.deepEqual(await savedState(page),before);
  report(labelOf(mount)+' '+width+' curriculum inventory and five foundational bridges: responsive, links, no saved writes');
 }finally{await context.close();}
}

async function unpublishedWorkbookSuite(mount,width,size){
 const {context,page}=await makePage(mount,width,size);
 const external=[];
 page.on('request',r=>{if(/^https:\/\/note\.com\//.test(r.url()))external.push(r.url());});
 try{
  const before=await savedState(page);
  for(const [hash,ready] of [['#home','[data-home-entrance]'],['#records','[data-r01-parent]'],['#check/rotate','[data-r01-guide="detail"]']]){
   await page.goto(origin+mount+hash);await page.locator(ready).first().waitFor();
   assert.equal(await page.locator('[data-r01-paid-workbook],[data-r01-workbook-link]').count(),0);
   assert.equal(await page.locator('a[href^="https://note.com/"]').count(),0);
  }
  assert.deepEqual(external,[]);
  assert.deepEqual(await savedState(page),before);
  report(labelOf(mount)+' '+width+' unpublished workbook remains hidden with no external requests or record writes');
 }finally{await context.close();}
}

async function guideAccessibilitySuite(mount,width,size){
 const {context,page}=await makePage(mount,width,size);
 const destinations={worked:'[data-r01-mini]',quiz:'[data-r01-quiz]',mixed:'[data-r01-mix]',paper:'[data-r01-paper-cycle]',options:'[data-r01-options]'};
 const focusVisible=async locator=>{
  assert.ok(await locator.evaluate(el=>el===document.activeElement),'keyboard focus is at destination');
  assert.ok(await locator.evaluate(el=>{const r=el.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;}),'focus is scrolled into the viewport');
 };
 try{
  const before=await savedState(page);
  for(const topic of topics){
   await guide(page,mount,topic);
   const menu=page.locator('[data-r01-guide-jump-menu]');
   assert.equal(await menu.count(),1);
   const available=[];
   for(const [id,selector] of Object.entries(destinations))if(await page.locator(selector).count())available.push(id);
   assert.deepEqual(await menu.locator('button').evaluateAll(buttons=>buttons.map(b=>b.dataset.r01GuideJump)),available);
   await fits(page,'[data-r01-guide-jump-menu] button',width);
  }
  await guide(page,mount,'rotate');
  const url=page.url(),menu=page.locator('[data-r01-guide-jump-menu]');
  const activate=async id=>{
   await menu.locator('[data-r01-guide-jump="'+id+'"]').focus();await page.keyboard.press('Enter');
   const panel=page.locator(destinations[id]);
   const target=panel.locator(id==='paper'?':scope > h2':':scope > summary');
   await focusVisible(target);
   if(id!=='paper')assert.ok(await panel.evaluate(e=>e.open));
   assert.equal(page.url(),url);
   return panel;
  };
  const back=async panel=>{
   const control=panel.locator('[data-r01-guide-jump="menu"]');
   await control.focus();await page.keyboard.press('Enter');
   await focusVisible(menu.locator('[data-r01-guide-jump-heading]'));
  };
  const worked=await activate('worked');
  await worked.locator('[data-mini-stage="2"]').click();
  await back(worked);
  const quiz=await activate('quiz');
  await quiz.locator('[data-quiz-choice="A"]').click();await quiz.locator('[data-quiz-check]').click();
  assert.equal(await quiz.locator('[data-quiz-review-count]').getAttribute('data-pending'),'1');
  await quiz.locator('[data-quiz-choice="B"]').click();await quiz.locator('[data-quiz-check]').click();
  assert.equal(await quiz.locator('[data-quiz-trail-count]').getAttribute('data-completed'),'1');
  await focusVisible(quiz.locator('[data-quiz-next]'));
  await back(quiz);
  const mix=await activate('mixed');
  await mix.locator('[data-mix-choice="right"]').click();await mix.locator('[data-mix-check]').click();
  assert.equal(await mix.locator('[data-mix-count]').getAttribute('data-count'),'1');
  await focusVisible(mix.locator('[data-mix-next]'));
  await back(mix);
  await back(await activate('paper'));
  await back(await activate('options'));
  await activate('worked');
  assert.equal(await worked.locator('[data-mini-display]').getAttribute('data-stage'),'2');
  await back(worked);await activate('quiz');
  assert.equal(await quiz.locator('[data-quiz-trail-count]').getAttribute('data-completed'),'1');
  assert.equal(await quiz.locator('[data-quiz-review-count]').getAttribute('data-pending'),'1');
  await quiz.locator('[data-quiz-reset]').click();
  await page.emulateMedia({forcedColors:'active',reducedMotion:'reduce'});
  const selected=quiz.locator('[data-quiz-choice="A"]');
  await selected.focus();await page.keyboard.press('Space');
  assert.equal(await selected.getAttribute('aria-pressed'),'true');
  assert.ok(await selected.evaluate(el=>matchMedia('(forced-colors: active)').matches&&parseFloat(getComputedStyle(el).outlineWidth)>=2));
  await fits(page,'[data-quiz-choice]',width);
  await page.screenshot({path:join(output,labelOf(mount)+'-'+width+'-guide-forced-colors.png')});
  await back(quiz);await activate('mixed');
  assert.equal(await mix.locator('[data-mix-count]').getAttribute('data-count'),'1');
  await mix.locator('[data-mix-reset]').click();
  const mixedChoice=mix.locator('[data-mix-choice="mirror"]');
  await mixedChoice.focus();await page.keyboard.press('Space');
  assert.equal(await mixedChoice.getAttribute('aria-pressed'),'true');
  assert.ok(await mixedChoice.evaluate(el=>parseFloat(getComputedStyle(el).outlineWidth)>=2));
  assert.deepEqual(await savedState(page),before,'same-page navigation and practice never write records');
  report(labelOf(mount)+' '+width+' all guide jump destinations, state preservation, keyboard focus, forced colors, no writes');
 }finally{await context.close();}
}

async function projectionLabSuite(mount,width,size,hardware){
 const {context,page}=await makePage(mount,width,size);
 try{
  const before=await savedState(page);
  await guide(page,mount,'blocks');
  const entry=page.locator('[data-r01-projection-entry]');
  assert.equal(await entry.getAttribute('href'),'#projection-lab');
  await entry.click();
  await page.locator('[data-ray-mode][data-mode="2d"]').waitFor();
  assert.equal(await page.locator('[data-ray-stage] canvas').count(),0,'default 2D does not create GPU context');
  assert.equal(await page.locator('[data-ray-grid] button').count(),9);
  assert.equal(await page.locator('[data-ray-cell="6"]').getAttribute('aria-pressed'),'true');
  await fits(page,'[data-ray-grid] button,[data-ray-camera],[data-ray-view],[data-ray-prediction],[data-ray-3d],[data-ray-2d]',width);
  assert.equal(await page.locator('[data-ray-result]').isVisible(),false);
  await page.locator('[data-ray-prediction="1"]').focus();await page.keyboard.press('Enter');
  await page.locator('[data-ray-reveal]').click();
  assert.equal(await page.locator('[data-ray-feedback]').getAttribute('data-count'),'2');
  assert.equal(await page.locator('[data-ray-members] li').count(),2);
  assert.equal(await page.locator('[data-ray-isolate]').getAttribute('aria-pressed'),'true');
  await page.locator('[data-ray-all]').click();
  assert.equal(await page.locator('[data-ray-all]').getAttribute('aria-pressed'),'true');
  await page.locator('[data-ray-isolate]').click();
  await page.locator('[data-ray-view="top"]').click();
  assert.equal(await page.locator('[data-ray-result]').isVisible(),false);
  await page.locator('[data-ray-cell="0"]').click();
  await page.locator('[data-ray-prediction="2"]').click();
  await page.locator('[data-ray-reveal]').click();
  assert.equal(await page.locator('[data-ray-feedback]').getAttribute('data-count'),'2');
  if(!hardware){
   await page.evaluate(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
     if(String(type).includes('webgl'))return null;
     return original.call(this,type,...args);
    };
   });
  }
  await page.locator('[data-ray-3d]').click();
  if(hardware){
   await page.locator('[data-ray-mode][data-mode="3d"]').waitFor();
   const canvas=page.locator('[data-ray-stage] canvas');
   await canvas.waitFor();
   const beforeZoom=await canvas.evaluate(c=>({width:c.width,height:c.height,cssWidth:c.clientWidth,cssHeight:c.clientHeight}));
   assert.ok(beforeZoom.width<=Math.ceil(beforeZoom.cssWidth*1.5)+2&&beforeZoom.height<=Math.ceil(beforeZoom.cssHeight*1.5)+2,'DPR limited');
   await page.locator('[data-ray-camera="front"]').click();
   await page.locator('[data-ray-camera="side"]').click();
   await page.locator('[data-ray-zoom="in"]').click();
   await page.locator('[data-ray-reset-camera]').click();
   await page.screenshot({path:join(output,labelOf(mount)+'-'+width+'-projection-webgl.png')});
   assert.ok(await canvas.evaluate(c=>{const gl=c.getContext('webgl2')??c.getContext('webgl');const ext=gl?.getExtension('WEBGL_lose_context');if(!ext)return false;ext.loseContext();return true;}),'software WebGL context-loss extension available');
   await page.locator('[data-ray-mode][data-mode="2d"]').waitFor();
  }else{
   await page.locator('[data-ray-mode][data-mode="2d"]').waitFor();
  }
  assert.equal(await page.locator('[data-ray-stage] canvas').count(),0);
  assert.equal(await page.locator('[data-ray-stage] svg').count(),1);
  assert.equal(await page.locator('[data-ray-feedback]').getAttribute('data-count'),'2','answer survives renderer failure');
  await page.locator('[data-ray-retry]').click();
  assert.equal(await page.locator('[data-ray-result]').isVisible(),false);
  await page.locator('[data-ray-building="2"]').click();
  await page.locator('[data-ray-view="side"]').click();
  assert.equal(await page.locator('[data-ray-grid] button:not(:disabled)').count(),4);
  await page.locator('[data-ray-2d]').click();
  assert.equal(await page.locator('[data-ray-stage] svg').count(),1);
  await page.screenshot({path:join(output,labelOf(mount)+'-'+width+'-projection-fallback.png')});
  await page.locator('a[href="#check/blocks"]').click();
  await page.locator('[data-r01-start="blocks"]').waitFor();
  assert.deepEqual(await savedState(page),before,'observation and renderer switching never write records');
  report(labelOf(mount)+' '+width+' projection lab: predict, isolate, switch view, '+(hardware?'WebGL context loss':'unavailable WebGL')+', unchanged storage');
 }finally{await context.close();}
}

async function netTraceSuite(mount,width,size,hardware){
 const {context,page}=await makePage(mount,width,size);
 try{
  const before=await savedState(page);
  await guide(page,mount,'net');
  const entry=page.locator('[data-r01-net-trace-entry]');
  assert.equal(await entry.getAttribute('href'),'#net-atlas');
  await entry.click();await page.locator('[data-net-render-mode][data-mode="2d"]').waitFor();
  assert.equal(await page.locator('[data-net]').count(),11);
  assert.equal(await page.locator('[data-net-3d-host] canvas').count(),0);
  await fits(page,'[data-trace-face],[data-trace-kind],[data-net-fold-step],[data-net-view],[data-net-3d],[data-net-2d]',width);
  for(let i=0;i<11;i++){
   await page.locator('[data-net="'+i+'"]').click();
   assert.equal(await page.locator('[data-net="'+i+'"]').getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('[data-fold]').inputValue(),'0');
   for(const fold of [50,100]){
    await page.locator('[data-net-fold-step="'+fold+'"]').click();
    assert.equal(await page.locator('[data-fold]').inputValue(),String(fold));
    assert.ok(await page.locator('[data-net-folded] polygon').count()>=6);
    assert.ok(await page.locator('[data-net-flat] polygon').count()>=6);
   }
  }
  await page.locator('[data-net="0"]').click();
  await page.locator('[data-net-fold-step="75"]').click();
  await page.locator('[data-net-predict]').focus();await page.keyboard.press('Enter');
  assert.equal(await page.locator('[data-fold]').inputValue(),'0');
  assert.equal(await page.locator('[data-fold]:disabled,[data-net-fold-step]:disabled').count(),6);
  assert.ok(await page.locator('[data-net-prediction-panel]').isVisible());
  assert.equal(await page.locator('[data-net-flat] [stroke="#235a88"]').count(),0);
  assert.equal(await page.locator('[data-net-choice="1"]').isDisabled(),true);
  await page.locator('[data-net-choice="6"]').click();
  await page.locator('[data-net-check]').click();
  assert.equal(await page.locator('[data-net-feedback]').getAttribute('data-correct'),'true');
  assert.equal(await page.locator('[data-fold]:enabled,[data-net-fold-step]:enabled').count(),6);
  assert.match(await page.locator('[data-net-feedback]').textContent(),/おって たしかめよう/);
  assert.equal(await page.locator('[data-net-flat] [stroke="#235a88"]').count(),1);
  await page.locator('[data-net-retry]').click();
  assert.equal(await page.locator('[data-net-flat] [stroke="#235a88"]').count(),0);
  await page.locator('[data-trace-kind="edge"]').click();
  await fits(page,'[data-trace-part]',width);
  await page.locator('[data-trace-part="1"]').click();
  await page.locator('[data-net-choice="3"]').click();await page.locator('[data-net-check]').click();
  assert.equal(await page.locator('[data-net-feedback]').getAttribute('data-correct'),'false');
  await page.locator('[data-net-retry]').click();
  await page.locator('[data-net-choice="2"]').click();await page.locator('[data-net-check]').click();
  assert.equal(await page.locator('[data-net-feedback]').getAttribute('data-correct'),'true');
  await page.locator('[data-trace-kind="corner"]').click();
  await page.locator('[data-trace-part="1"]').click();
  await page.locator('[data-net-choice="2"]').click();
  assert.equal(await page.locator('[data-net-check]').isDisabled(),true);
  await page.locator('[data-net-choice="5"]').click();await page.locator('[data-net-check]').click();
  assert.equal(await page.locator('[data-net-feedback]').getAttribute('data-correct'),'true');
  assert.equal(await page.locator('[data-net-flat] [stroke="#235a88"],[data-net-flat] [fill="#235a88"]').count(),2);
  await page.locator('[data-net-fold-step="50"]').click();
  if(!hardware)await page.evaluate(()=>{
   const original=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){
    if(String(type).includes('webgl'))return null;
    return original.call(this,type,...args);
   };
  });
  await page.locator('[data-net-3d]').click();
  if(hardware){
   await page.locator('[data-net-render-mode][data-mode="3d"]').waitFor();
   const canvas=page.locator('[data-net-3d-host] canvas');await canvas.waitFor();
   assert.ok(await canvas.evaluate(c=>c.width<=Math.ceil(c.clientWidth*1.5)+2&&c.height<=Math.ceil(c.clientHeight*1.5)+2));
   // First net, completely flat: 1 is just below center, 2 to the
   // right and 6 at the top. A drag over the model must not pick a face.
   await page.locator('[data-net-fold-step="0"]').click();
   await page.locator('[data-net-predict]').click();
   await page.locator('[data-trace-kind="face"]').click();
   await canvas.scrollIntoViewIfNeeded();
   const box=await canvas.boundingBox();
   const cx=box.width/2,cy=box.height/2,unit=Math.min(box.width,box.height)/5.25;
   await page.mouse.move(box.x+cx,box.y+cy);
   await page.mouse.down();
   await page.mouse.move(box.x+cx+unit,box.y+cy+unit/3,{steps:5});
   await page.mouse.up();
   assert.equal(await page.locator('[data-trace-face="1"]').getAttribute('aria-pressed'),'true');
   await page.locator('[data-net-reset-view]').click();
   await canvas.tap({position:{x:cx+unit,y:cy+unit/3}});
   assert.equal(await page.locator('[data-trace-face="2"]').getAttribute('aria-pressed'),'true');
   await canvas.tap({position:{x:cx,y:cy+unit/3}});
   await page.locator('[data-net-predict]').click();
   await canvas.tap({position:{x:cx,y:cy-5*unit/3}});
   assert.equal(await page.locator('[data-net-choice="6"]').getAttribute('aria-pressed'),'true');
   await page.locator('[data-net-check]').click();
   assert.equal(await page.locator('[data-net-feedback]').getAttribute('data-correct'),'true');
   await page.locator('[data-net-fold-step="100"]').click();
   await page.locator('[data-net-view="right"]').click();
   await page.locator('[data-net-zoom="in"]').click();await page.locator('[data-net-reset-view]').click();
   await canvas.scrollIntoViewIfNeeded();
   await page.screenshot({path:join(output,labelOf(mount)+'-'+width+'-net-trace-webgl.png')});
   assert.ok(await canvas.evaluate(c=>{const ext=(c.getContext('webgl2')??c.getContext('webgl'))?.getExtension('WEBGL_lose_context');if(!ext)return false;ext.loseContext();return true;}));
  }
  await page.locator('[data-net-render-mode][data-mode="2d"]').waitFor();
  assert.equal(await page.locator('[data-net-3d-host] canvas').count(),0);
  assert.ok(await page.locator('[data-net-folded]').isVisible());
  assert.equal(await page.locator('[data-net-feedback]').getAttribute('data-correct'),'true','prediction survives renderer loss');
  assert.equal(await page.locator('[data-fold]').inputValue(),hardware?'100':'50');
  await page.locator('[data-net-edit], [data-edit]').click();
  await page.locator('[data-clear]').click();
  assert.equal(await page.locator('.net-work').isVisible(),false);
  await page.locator('[data-net="10"]').click();
  assert.ok(await page.locator('.net-work').isVisible());
  assert.equal(await page.locator('[data-net-feedback]').getAttribute('data-correct'),null);
  await page.locator('[data-net-predict]').click();
  await page.locator('[data-net-fold-step="100"]').click();
  await page.screenshot({path:join(output,labelOf(mount)+'-'+width+'-net-trace-fallback.png')});
  await page.locator('a[href="#check/net"]').click();await page.locator('[data-r01-start="net"]').waitFor();
  assert.deepEqual(await savedState(page),before);
  report(labelOf(mount)+' '+width+' net trace: all eleven nets, opposite/edge/corner predictions, '+(hardware?'WebGL context loss':'unavailable WebGL')+', custom editor and unchanged storage');
 }finally{await context.close();}
}

async function sectionLabSuite(mount,width,size,hardware){
 const {context,page}=await makePage(mount,width,size);
 try{
  const before=await savedState(page);
  await guide(page,mount,'school');
  const entry=page.locator('[data-r01-section-entry]');
  assert.equal(await entry.getAttribute('href'),'#section-lab');
  await entry.click();await page.locator('[data-cut-render-mode][data-mode="2d"]').waitFor();
  assert.equal(await page.locator('[data-cut-3d-host] canvas').count(),0);
  assert.equal(await page.locator('[data-cut-direction]').count(),4);
  assert.equal(await page.locator('[data-cut-position]').inputValue(),'20');
  assert.equal(await page.locator('[data-cut-result]').isVisible(),false);
  assert.equal(await page.locator('[data-cut-flat] svg').count(),0);
  await fits(page,'[data-cut-direction],[data-cut-step],[data-cut-view],[data-cut-choice],[data-cut-mode],[data-cut-3d],[data-cut-2d]',width);
  await page.locator('[data-cut-choice="4"]').focus();await page.keyboard.press('Enter');
  await page.locator('[data-cut-check]').click();
  const info=page.locator('[data-cut-result-text]');
  assert.equal(await page.locator('[data-cut-feedback]').getAttribute('data-correct'),'false');
  assert.equal(await info.getAttribute('data-vertices'),'3');
  await page.locator('[data-cut-retry]').click();
  assert.equal(await page.locator('[data-cut-result]').isVisible(),false);
  await page.locator('[data-cut-choice="3"]').click();await page.locator('[data-cut-check]').click();
  assert.equal(await page.locator('[data-cut-feedback]').getAttribute('data-correct'),'true');
  await page.locator('[data-cut-step="50"]').click();
  assert.equal(await page.locator('[data-cut-result]').isVisible(),false);
  await page.locator('[data-cut-mode="observe"]').click();
  assert.equal(await info.getAttribute('data-vertices'),'6');
  assert.equal(await info.getAttribute('data-area'),'5.196');
  await page.locator('[data-cut-step="0"]').click();
  assert.equal(await info.getAttribute('data-vertices'),'1');
  assert.equal(await info.getAttribute('data-area'),'0');
  assert.ok(await page.locator('[data-cut-boundary]').isVisible());
  await page.locator('[data-cut-direction="vertical"]').click();
  assert.equal(await info.getAttribute('data-vertices'),'2');
  await page.locator('[data-cut-step="50"]').click();
  assert.equal(await info.getAttribute('data-area'),'5.657');
  await page.locator('[data-cut-direction="horizontal"]').click();
  assert.equal(await info.getAttribute('data-vertices'),'4');
  assert.equal(await info.getAttribute('data-area'),'4');
  await page.locator('[data-cut-direction="asymmetric"]').click();
  await page.locator('[data-cut-position]').evaluate(e=>{e.value='35';e.dispatchEvent(new Event('input',{bubbles:true}));});
  assert.equal(await info.getAttribute('data-vertices'),'5');
  const area=await info.getAttribute('data-area');
  await page.locator('[data-cut-step="65"]').click();
  assert.equal(await info.getAttribute('data-area'),area);
  assert.equal(await info.getAttribute('data-vertices'),'5');
  await page.locator('[data-cut-view="plane"]').click();
  await page.locator('[data-cut-mode="predict"]').click();
  await page.locator('[data-cut-choice="5"]').click();await page.locator('[data-cut-check]').click();
  assert.equal(await page.locator('[data-cut-feedback]').getAttribute('data-correct'),'true');
  if(!hardware)await page.evaluate(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return String(type).includes('webgl')?null:original.call(this,type,...args);};
  });
  await page.locator('[data-cut-3d]').click();
  // Drag the plane on the stage in WebGL or in the 2D fallback. Restore the
  // exact predicted condition before the existing camera/context loss checks.
  await page.locator('[data-cut-render-mode][data-mode="'+(hardware?'3d':'2d')+'"]').waitFor();
  const rail=page.locator('[data-cut-drag]');
  assert.equal(await rail.inputValue(),'65');
  await rail.press('ArrowUp');
  assert.equal(await page.locator('[data-cut-position]').inputValue(),'66');
  assert.equal(await page.locator('[data-cut-result]').isVisible(),false);
  await page.locator('[data-cut-mode="observe"]').click();
  await page.locator('[data-cut-direction="diagonal"]').click();
  await page.locator('[data-cut-step="50"]').click();
  assert.equal(await rail.inputValue(),'50');
  await rail.scrollIntoViewIfNeeded();
  const railBox=await rail.boundingBox();
  assert.ok(railBox&&railBox.width>=48&&railBox.height>=100);
  const x=railBox.x+railBox.width/2,y=railBox.y+railBox.height/2;
  await page.mouse.move(x,y);await page.mouse.down();
  await page.mouse.move(x,y+railBox.height*.31,{steps:4});await page.mouse.up();
  const dragged=Number(await rail.inputValue());
  assert.ok(dragged>0&&dragged<30);
  assert.equal(await page.locator('[data-cut-position]').inputValue(),String(dragged));
  assert.equal(await info.getAttribute('data-vertices'),'3');
  await page.locator('[data-cut-direction="asymmetric"]').click();
  await page.locator('[data-cut-step="65"]').click();
  await page.locator('[data-cut-view="plane"]').click();
  await page.locator('[data-cut-mode="predict"]').click();
  await page.locator('[data-cut-choice="5"]').click();await page.locator('[data-cut-check]').click();
  if(hardware){
   await page.locator('[data-cut-render-mode][data-mode="3d"]').waitFor();
   const canvas=page.locator('[data-cut-3d-host] canvas');await canvas.waitFor();
   assert.ok(await canvas.evaluate(c=>c.width<=Math.ceil(c.clientWidth*1.5)+2&&c.height<=Math.ceil(c.clientHeight*1.5)+2));
   await page.locator('[data-cut-reset-view]').click();
   await page.locator('[data-cut-turn="30"]').click();await page.locator('[data-cut-zoom="in"]').click();
   await canvas.scrollIntoViewIfNeeded();await page.screenshot({path:join(output,labelOf(mount)+'-'+width+'-section-webgl.png')});
   assert.ok(await canvas.evaluate(c=>{const ext=(c.getContext('webgl2')??c.getContext('webgl'))?.getExtension('WEBGL_lose_context');if(!ext)return false;ext.loseContext();return true;}));
  }
  await page.locator('[data-cut-render-mode][data-mode="2d"]').waitFor();
  assert.equal(await page.locator('[data-cut-3d-host] canvas').count(),0);
  assert.ok(await page.locator('[data-cut-2d-host] svg').isVisible());
  assert.equal(await page.locator('[data-cut-feedback]').getAttribute('data-correct'),'true');
  assert.equal(await page.locator('[data-cut-position]').inputValue(),'65');
  assert.equal(await info.getAttribute('data-area'),area);
  await page.locator('[data-cut-mode="observe"]').click();
  await page.locator('[data-cut-direction="diagonal"]').click();
  await page.locator('[data-cut-step="50"]').click();
  await page.locator('[data-cut-reset-view]').click();
  await page.locator('[data-cut-flat] svg').scrollIntoViewIfNeeded();await page.screenshot({path:join(output,labelOf(mount)+'-'+width+'-section-fallback.png')});
  await page.locator('a[href="#check/school"]').click();await page.locator('[data-r01-start="school"]').waitFor();
  assert.deepEqual(await savedState(page),before);
  report(labelOf(mount)+' '+width+' continuous section: all four directions, endpoint degeneracy, area symmetry, prediction and '+(hardware?'WebGL context loss':'unavailable WebGL')+', unchanged storage');
 }finally{await context.close();}
}

// Independent fixtures. The last number is the transfer answer, not the
// number of blocks used in the model. Exercise the built app with no hints.
const practiceFixtures=[
 ['210100000',2,4],['100210000',1,4],['020110000',1,5],['121010000',2,5],
 ['210120000',2,6],['121211000',1,10],['201112000',2,6],['211121112',2,9],
 ['123001000',3,7],['130012000',1,9],['310120101',2,9],['123112001',1,15],
];
async function practiceWalk(width,hardware) {
  const height=width===390?844:width===820?1180:width===1366?768:900;
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce',locale:'ja-JP'});
  const issues=[];
  page.setDefaultTimeout(10000);
  page.on('pageerror',e=>issues.push(e.message));
  page.on('console',m=>{if(m.type()==='error'||/too many active WebGL contexts/i.test(m.text()))issues.push(m.text());});
  const root=page.locator('.rp');
  const at=step=>page.locator('.rp[data-step="'+step+'"]').waitFor();
  const go=async route=>{await page.goto(origin+nested+route);};
  const act=key=>root.locator('[data-do="'+key+'"]');
  const snap=async(name,save)=>{
    if(save||width===390){
      await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))));});
      if(save)await root.screenshot({path:join(output,'v067-'+width+'-'+name+'.png')});
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' overflow '+name);
    if(width===390&&['predict','build','paper'].includes(name)){
      const selector=name==='build'?'.rp-plans,.rp-model,[data-do=check]':'.rp-plans,.rp-ask,.rp-options,[data-do=confirm]';
      const boxes=await root.locator(selector).evaluateAll(nodes=>nodes.map(el=>{
        const b=el.getBoundingClientRect();return [b.top,b.bottom];
      }));
      assert.ok(boxes.every(([t,b])=>t>=-1&&b<=845),name+' '+JSON.stringify(boxes));
      if(name==='build')assert.ok(boxes[1][1]-boxes[1][0]>=255);
    }
  };
  try {
    if(!hardware)await page.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){return String(type).includes('webgl')?null:get.call(this,type,...args);};
    });
    for(const [i,[heights,reason,answer]] of practiceFixtures.entries()){
      if(width===820&&i!==0)continue;
      const id='reconstruction-'+['corner','square','stairs'][Math.floor(i/4)];
      const seed=i%4;
      const save=hardware&&i===0&&[390,820,1366].includes(width);
      await go('#task/'+id+'?view=check&seed='+seed);
      await at('predict');
      assert.equal(await root.locator('canvas,.rp-model,[data-plans=live]').count(),0);
      await snap('predict',save);
      await act('pick').first().click();await act('confirm').click();
      await at('build');
      assert.equal(await root.getAttribute('data-mode'),hardware?'3d':'2d');
      assert.equal(await root.locator('[data-plans=live],[aria-label^="いま。"]').count(),0);
      if(!hardware)assert.ok(await root.locator('[data-i="0"]').isVisible());
      await snap('build',save);
      if(i===0){
        await act('check').click();
        assert.ok(await act('undo').isDisabled());
        const board=root.locator('.rp-model').locator(hardware?'canvas':'svg');
        await board.scrollIntoViewIfNeeded();
        const b=await board.boundingBox();
        const x=b.x+b.width/2,y=b.y+b.height/2;
        await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+40,y,{steps:4});await page.mouse.up();
        await act('view').last().click();
        await board.evaluate(el=>{
          const b=el.getBoundingClientRect();
          function send(type,id){
            el.dispatchEvent(new PointerEvent(type,{pointerType:'touch',pointerId:id,isPrimary:id===1,button:0,bubbles:true,clientX:b.x+b.width/2,clientY:b.y+b.height/2}));
          }
          send('pointerdown',1);send('pointerdown',2);send('pointerup',2);send('pointerup',1);
          send('pointerdown',1);send('pointercancel',1);send('pointerup',1);
        });
        assert.ok(await act('undo').isDisabled());
        await board.tap();await act('check').click();
        assert.ok((await root.locator('[role=status]').textContent()).includes('△'));
        await snap('compare',save);
        await act('undo').click();
      }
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
      if(i===0){
        await act('back').click();await at('paper');assert.equal(await act('pick').count(),0);
        await act('finish').click();await act('write').click();await snap('write',save);
      }
      report('practice '+width+' '+(hardware?'3D':'2D')+' '+id+' '+seed);
    }
    assert.deepEqual(issues,[]);
  } finally {await page.close();}
}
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
    await page.goto(origin+nested+'#index');
    const retry=page.locator('.atlas-more a[href="'+href+'"]');
    await retry.click();
    assert.equal(new URL(page.url()).hash,href);
    await answer(5);
    await page.goto(origin+nested+'#index');
    await page.locator('#home-choices').waitFor();
    assert.equal(await retry.count(),0);
    assert.deepEqual(issues,[]);
    report('practice paper mistake, next-day review link and independent completion');
  } finally {await page.close();}
}
async function practiceRecovery(){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',locale:'ja-JP'});
  const root=page.locator('.rp'), by=action=>root.locator('[data-do="'+action+'"]');
  const address=origin+nested+'#task/reconstruction-corner?view=check&seed=';
  const issues=[];
  page.on('pageerror',e=>issues.push(e.message));
  page.on('console',m=>{if(m.type()==='error')issues.push(m.text());});
  page.setDefaultTimeout(10000);
  try{
    await page.goto(address+'bad');
    await by('pick').first().click();await by('confirm').click();
    const canvas=root.locator('canvas');
    await canvas.waitFor();
    await by('support').click();
    assert.equal(await root.locator('[data-plans=live]').count(),0);
    await by('support').click();await root.locator('[data-plans=live]').waitFor();
    await by('support').click();await root.locator('[data-mark="6"]').click();
    await by('jump').click();
    assert.equal(await root.locator('[data-i].rp-lit').count(),3);
    await root.locator('[data-i="0"]').click();
    await by('check').click();
    await canvas.evaluate(c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
    await page.locator('.rp[data-mode="2d"] .rp-model svg').waitFor();
    assert.equal(await root.locator('[data-i="0"]').innerText(),'1');
    assert.equal(await root.locator('[data-mark]').count(),9);
    for(const n of [0,1,3])await root.locator('[data-i="'+n+'"]').click();
    await by('check').click();await by('explain').click();await by('reason').nth(1).click();await by('paper').click();
    await root.locator('[data-value="null"]').click();await by('confirm').click();await by('finish').click();
    const entries=await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('katachi-planet:portal:v2:')).map(k=>JSON.parse(localStorage[k])).filter(e=>e.taskId==='reconstruction-corner'));
    const first=entries.find(e=>e.seed==='0'),last=entries.find(e=>e.seed==='paper:0');
    assert.equal(first.hintLevel,3);assert.equal(first.firstCorrect,false);assert.equal(first.correct,true);
    assert.equal(JSON.parse(first.firstAnswer).predict,4);
    assert.deepEqual(JSON.parse(last.firstAnswer),{v:1,reason:2,reasonCorrect:true,choice:null});
    await page.goto(address+'paper:1');await page.locator('.rp[data-step=paper]').waitFor();
    await page.goBack();await page.locator('.rp[data-step=predict]').waitFor();
    await page.reload();await by('confirm').waitFor();assert.ok(await by('confirm').isDisabled());
    await page.goto(origin+nested+'#task/reconstruction-square');
    await page.locator('#reconstruction-mine').waitFor();assert.equal(await root.count(),0);
    assert.deepEqual(issues,[]);
    report('practice hint levels, first trial, transfer, renderer loss, history and free route');
  } finally {await page.close();}
}
async function practiceKeyboard(){
  const page=await browser.newPage({viewport:{width:320,height:720},reducedMotion:'reduce',forcedColors:'active'});
  page.setDefaultTimeout(8000);
  const issues=[];
  page.on('pageerror',e=>issues.push(e.message));
  try{
    await page.addInitScript(()=>{
      localStorage.setItem('katachi-planet:text-size','large');
      Storage.prototype.setItem=()=>{throw new DOMException('full','QuotaExceededError')};
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(t,...args){return String(t).includes('webgl')?null:get.call(this,t,...args);};
    });
    await page.goto(origin+'/#task/reconstruction-corner?view=check&seed=0');
    await page.locator('.rp h1').waitFor();
    async function enter(sel){
      for(let i=0;i<60;i++){
        if(await page.evaluate(q=>document.activeElement.matches(q),sel)){
          await page.keyboard.press('Enter');return;
        }
        await page.keyboard.press('Tab');
      }
      assert.fail('unreachable '+sel);
    }
    for(const action of ['pick','confirm'])await enter('[data-do="'+action+'"]');
    for(const n of [0,0,1,3])await enter('[data-i="'+n+'"]');
    for(const action of ['check','explain','reason','paper','pick','confirm','finish'])await enter('[data-do="'+action+'"]');
    await page.locator('.rp[data-step=end]').waitFor();
    assert.deepEqual(issues,[]);
    report('practice keyboard-only completion, enlarged text, forced colors, full storage');
  }finally{await page.close();}
}

async function reconstructionCompareSuite(mount,width,size,hardware){
 const {context,page}=await makePage(mount,width,size);
 try{
  if(!hardware)await page.evaluate(()=>{
   const original=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){return String(type).includes('webgl')?null:original.call(this,type,...args);};
  });
  await guide(page,mount,'blocks');
  await page.locator('[data-r01-reconstruction-entry]').click();
  await page.locator('[data-reconstruction-column="0"]').waitFor();
  await page.locator('[data-reconstruction-render-mode][data-mode="'+(hardware?'3d':'2d')+'"]').waitFor();
  const before=await savedState(page);
  // Both actual WebGL and the offline SVG must edit the existing draft.
  const surface=page.locator('#reconstruction-mine '+(hardware?'canvas':'svg'));
  const heightOf=i=>page.locator('[data-reconstruction-column="'+i+'"] strong').innerText();
  const tapCell=async (i,zoom=1)=>{
   const b=await surface.boundingBox();
   const unit=Math.min(b.width,b.height)*zoom/4.5;
   const position={x:b.width/2+(i%3-1)*unit,y:b.height/2+(Math.floor(i/3)-1)*unit};
   if(width<1024)await surface.tap({position}); else await surface.click({position});
  };
  await page.locator('[data-reconstruction-view="top"]').click();
  await fits(page,'[data-reconstruction-action],#reconstruction-undo,[data-reconstruction-view],#reconstruction-check',width);
  await surface.scrollIntoViewIfNeeded();
  const rect=await surface.boundingBox(),cx=rect.x+rect.width/2,cy=rect.y+rect.height/2;
  await page.mouse.move(cx,cy);await page.mouse.down();await page.mouse.move(cx+40,cy,{steps:4});
  await page.mouse.move(cx,cy);await page.mouse.up();
  await page.locator('[data-reconstruction-view="top"]').click();
  await surface.click({position:{x:6,y:6}});
  assert.equal(await page.locator('#reconstruction-undo').isDisabled(),true,'drag, return and off-board taps are inert');
  await page.locator('[data-reconstruction-zoom="in"]').click();
  for(let i=0;i<4;i++)await tapCell(8,1.2);
  assert.equal(await heightOf(8),'3');
  await page.locator('[data-reconstruction-action="remove"]').click();
  await tapCell(8,1.2);
  assert.equal(await heightOf(8),'2');
  await page.locator('#reconstruction-undo').click();
  assert.equal(await heightOf(8),'3');
  await page.locator('#reconstruction-clear').click();
  await page.locator('[data-reconstruction-action="add"]').click();
  await page.locator('[data-reconstruction-zoom="out"]').click();
  for(const i of [0,0,1,3])await tapCell(i);
  for(const v of ['front','side','top']){
   const pattern=kind=>page.locator('[data-reconstruction-projection="'+v+'"] [role="img"]').nth(kind).locator('rect').evaluateAll(nodes=>nodes.map(n=>n.dataset.filled));
   assert.deepEqual(await pattern(1),await pattern(0),'live projection '+v);
  }
  assert.equal(await page.locator('[data-reconstruction-projection].is-match').count(),0,'no automatic grading');
  await page.locator('#reconstruction-clear').click();
  await page.locator('[data-reconstruction-reset-view]').click();
  assert.deepEqual(await savedState(page),before,'taps only edit the in-memory draft');
  assert.equal(await page.locator('[data-reconstruction-comparison]').isVisible(),false);
  await page.locator('[data-reconstruction-compare]').focus();await page.keyboard.press('Enter');
  const panel=page.locator('[data-reconstruction-comparison]');
  const count=page.locator('[data-reconstruction-compare-count]');
  assert.ok(await panel.isVisible());
  assert.equal(await count.getAttribute('data-missing'),'3');
  assert.equal(await count.getAttribute('data-extra'),'0');
  assert.equal(await page.locator('[data-reconstruction-compare-cell]').count(),9);
  await fits(page,'[data-reconstruction-compare-view],[data-reconstruction-compare-cell],[data-reconstruction-column],[data-reconstruction-3d],[data-reconstruction-2d],[data-reconstruction-ray-go]',width);
  await page.locator('[data-reconstruction-compare-cell="6"]').click();
  const marked=()=>page.locator('[data-reconstruction-column][data-reconstruction-ray="true"]').evaluateAll(nodes=>nodes.map(n=>n.dataset.reconstructionColumn));
  assert.deepEqual(await marked(),['0','3','6']);
  await page.locator('[data-reconstruction-ray-go]').focus();await page.keyboard.press('Enter');
  assert.ok(await page.locator('[data-reconstruction-column="0"]').evaluate(el=>el===document.activeElement));
  await page.keyboard.press('Enter');await page.keyboard.press('Enter');
  assert.equal(await count.getAttribute('data-missing'),'1');
  await page.locator('[data-reconstruction-column="2"]').click();
  assert.equal(await count.getAttribute('data-extra'),'1');
  await page.locator('[data-reconstruction-compare-return]').click();
  assert.ok(await page.locator('[data-reconstruction-compare-cell="6"]').evaluate(el=>el===document.activeElement));
  await page.locator('[data-reconstruction-compare-view="side"]').click();
  await page.locator('[data-reconstruction-compare-cell="8"]').click();
  assert.deepEqual(await marked(),['0','1','2']);
  await page.locator('[data-reconstruction-align]').click();
  assert.equal(await page.locator('[data-reconstruction-view="side"]').getAttribute('aria-pressed'),'true');
  await page.locator('[data-reconstruction-compare-view="top"]').click();
  await page.locator('[data-reconstruction-compare-cell="3"]').click();
  assert.deepEqual(await marked(),['3']);
  await page.locator('[data-reconstruction-column="3"]').click();
  await page.locator('[data-reconstruction-column="1"]').click();
  await page.locator('[data-reconstruction-action="remove"]').click();
  await page.locator('[data-reconstruction-column="2"]').click();
  for(const v of ['front','side','top']){
   await page.locator('[data-reconstruction-compare-view="'+v+'"]').click();
   assert.equal(await count.getAttribute('data-missing'),'0');
   assert.equal(await count.getAttribute('data-extra'),'0');
  }
  // A renderer switch is not a task open, award, or draft persistence event.
  if(hardware){
   const canvas=page.locator('#reconstruction-mine canvas');
   await canvas.waitFor();
   assert.ok(await canvas.evaluate(c=>c.width<=Math.ceil(c.clientWidth*1.5)+2&&c.height<=Math.ceil(c.clientHeight*1.5)+2));
   await page.locator('[data-reconstruction-zoom="in"]').click();await page.locator('[data-reconstruction-reset-view]').click();
   assert.ok(await canvas.evaluate(c=>{const ext=(c.getContext('webgl2')??c.getContext('webgl'))?.getExtension('WEBGL_lose_context');if(!ext)return false;ext.loseContext();return true;}));
   await page.locator('[data-reconstruction-render-mode][data-mode="2d"]').waitFor();
  }else{
   await page.locator('[data-reconstruction-3d]').click();
   await page.locator('[data-reconstruction-render-mode][data-mode="2d"]').waitFor();
  }
  assert.equal(await page.locator('#reconstruction-mine svg').count(),1);
  assert.equal(await page.locator('[data-reconstruction-column="0"] strong').innerText(),'2');
  assert.equal(await count.getAttribute('data-missing'),'0');
  await page.locator('[data-reconstruction-compare-close]').click();
  assert.deepEqual(await marked(),[]);
  await page.locator('[data-reconstruction-compare]').click();
  assert.equal(await count.getAttribute('data-missing'),'0');
  await page.locator('[data-reconstruction-ray-clear]').click();
  await page.locator('[data-reconstruction-comparison]').scrollIntoViewIfNeeded();
  await page.screenshot({path:join(output,labelOf(mount)+'-'+width+'-reconstruction-compare.png')});
  assert.deepEqual(await savedState(page),before,'comparison and construction edits alone do not award or persist records');
  // Use the pre-existing grading action; verify that the solved model is accepted.
  await page.locator('#reconstruction-check').click();
  assert.equal(await page.locator('[data-reconstruction-projection].is-match').count(),3);
  assert.equal(await page.locator('[data-practice-entry]').getAttribute('href'),'#task/reconstruction-corner?view=check&seed=0');
  report(labelOf(mount)+' '+width+' three-view live comparison, ray focus, unchanged edits, existing grading and '+(hardware?'WebGL loss':'unavailable WebGL'));
 }finally{await context.close();}
}

async function blockSecretsSuite(mount,width,size,hardware) {
  const {context,page}=await makePage(mount,width,size);
  try {
    const before=await savedState(page);
    if (!hardware) {
      await page.evaluate(()=>{
        const original=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return String(type).includes('webgl')?null:original.call(this,type,...args);
        };
      });
      await page.emulateMedia({forcedColors:'active',reducedMotion:'reduce'});
    }
    await page.locator('.home-index-link').click();
    await page.locator('[data-secret-entry]').waitFor();
    await fits(page,'[data-secret-entry]',width);
    await page.locator('[data-secret-entry]').press('Enter');
    const root=page.locator('[data-block-secrets]');
    await page.locator('[data-block-secrets][data-mode="'+(hardware?'3d':'2d')+'"]').waitFor();
    const board=root.locator('canvas'), confirm=root.locator('[data-secret-confirm]');
    await fits(page,'[data-secret-view],[data-secret-predict],[data-secret-confirm]',width);
    await board.press('ArrowLeft');
    for(const view of ['above','front','right','reset'])await root.locator('[data-secret-view="'+view+'"]').click();
    // Independent counts, including the back row obscured from the front.
    for(const [choice,total,counts] of [[8,8,[6,2]],[10,11,[7,3,1]],[14,14,[9,4,1]]]) {
      assert.ok(await confirm.isDisabled());
      assert.ok(await root.locator('[data-secret-equation]').isHidden());
      const btn=root.locator('[data-secret-predict="'+choice+'"]');
      await btn.tap();
      if(hardware && total===8) {
        await root.locator('[data-secret-mode]').click();
        assert.equal(await root.getAttribute('data-mode'),'2d');
        await root.locator('[data-secret-mode]').click();
        assert.equal(await root.getAttribute('data-mode'),'3d');
        assert.equal(await btn.getAttribute('aria-pressed'),'true');
      }
      await confirm.press('Enter');
      const eq=root.locator('[data-secret-equation]');
      assert.deepEqual(await eq.locator('span').evaluateAll(nodes=>nodes.map(n=>Number(n.lastChild.textContent))),counts);
      assert.ok((await eq.textContent()).endsWith('= '+total+'こ'));
      assert.equal((await root.locator('[data-secret-feedback]').textContent()).includes('ぴったり'),choice===total);
      const gap=root.locator('[data-secret-gap]');
      assert.equal(await gap.inputValue(),'100');
      await gap.fill('40');
      if(hardware && total===14) {
        await page.screenshot({path:join(output,labelOf(mount)+'-block-secrets.png'),fullPage:true});
        await board.evaluate(c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
        await page.locator('[data-block-secrets][data-mode="2d"]').waitFor();
        assert.equal(await gap.inputValue(),'40');
        assert.ok(await eq.isVisible());
      }
      await root.locator('[data-secret-split]').click();
      assert.equal(await gap.inputValue(),'0');
      await confirm.click();
    }
    await page.goto(origin+mount+'#labs');
    await page.locator('[data-spatial-lab-links] a[href="#block-secrets"]').click();
    await root.waitFor();
    assert.equal(await root.locator('[data-secret-predict="8"]').getAttribute('aria-pressed'),'false');
    await guide(page,mount,'blocks');
    assert.equal(await page.locator('[data-secret-entry]').getAttribute('href'),'#block-secrets');
    assert.equal(await root.count(),0);
    assert.deepEqual(await savedState(page),before);
    report(labelOf(mount)+' block secrets three rounds, layer counts, gap, camera, reentry, no writes, '+(hardware?'WebGL loss':'forced colors and 2D'));
  } finally { await context.close(); }
}

async function cutPlaySuite(mount) {
  const {context,page} = await makePage(mount,320,'large');
  try {
    const board = page.locator('[data-cut-board]');
    const stage = page.locator('.cut-play');
    const initial = await savedState(page);
    assert.equal(await stage.getAttribute('data-step'),'0');
    await board.tap();
    assert.equal(await stage.getAttribute('data-step'),'1');
    await board.press('Enter');
    assert.equal(await stage.getAttribute('data-step'),'2');
    await page.locator('[data-again]').click();
    assert.equal(await stage.getAttribute('data-step'),'0');
    await page.locator('[data-finish]').click();
    assert.equal(await stage.isVisible(),false);
    assert.equal(await page.locator('[data-hero-start]:focus').count(),1);
    assert.deepEqual(await savedState(page),initial);
    report(mount + ' cut, move, replay, exit and preserve progress');
  } finally { await context.close(); }
}

async function spatialForcedColorsSuite(mount){
 const {context,page}=await makePage(mount,320,'large');
 try{
  await page.emulateMedia({forcedColors:'active',reducedMotion:'reduce'});
  await page.goto(origin+mount+'#projection-lab');
  await page.locator('[data-ray-mode][data-mode="2d"]').waitFor();
  await page.locator('[data-ray-prediction="2"]').focus();await page.keyboard.press('Enter');
  await page.locator('[data-ray-reveal]').click();
  assert.equal(await page.locator('[data-ray-feedback]').getAttribute('data-count'),'2');
  await page.goto(origin+mount+'#net-atlas');
  await page.locator('[data-net-render-mode][data-mode="2d"]').waitFor();
  await page.locator('[data-net-predict]').click();
  await page.locator('[data-net-choice="6"]').focus();await page.keyboard.press('Enter');
  await page.locator('[data-net-check]').click();
  assert.equal(await page.locator('[data-net-feedback]').getAttribute('data-correct'),'true');
  await page.goto(origin+mount+'#section-lab');
  await page.locator('[data-cut-render-mode][data-mode="2d"]').waitFor();
  await page.locator('[data-cut-choice="3"]').focus();await page.keyboard.press('Enter');
  await page.locator('[data-cut-check]').click();
  assert.equal(await page.locator('[data-cut-result-text]').getAttribute('data-vertices'),'3');
  await page.goto(origin+mount+'#reconstruction');
  await page.locator('[data-reconstruction-column="0"]').waitFor();
  await page.locator('[data-reconstruction-2d]').click();
  await page.locator('[data-reconstruction-compare]').click();
  assert.equal(await page.locator('[data-reconstruction-compare-cell="6"]').getAttribute('data-status'),'missing');
  await page.locator('[data-reconstruction-compare-cell="6"]').focus();await page.keyboard.press('Enter');
  assert.equal(await page.locator('[data-reconstruction-column][data-reconstruction-ray="true"]').count(),3);
  await fits(page,'[data-reconstruction-compare-cell],[data-reconstruction-column]',320);
  report(labelOf(mount)+' forced colors spatial learning keyboard and non-color state');
 }finally{await context.close();}
}

async function spatialEntranceSuite(mount,width,size){
 const {context,page}=await makePage(mount,width,size);
 try{
  await page.goto(origin+mount+'#labs');
  const links=page.locator('[data-spatial-lab-links] a');
  await links.first().waitFor();
  assert.deepEqual(await links.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href'))),['#block-secrets','#projection-lab','#net-atlas','#section-lab','#reconstruction']);
  await fits(page,'[data-spatial-lab-links] a',width);
  await page.locator('[data-spatial-lab-links] a[href="#projection-lab"]').focus();await page.keyboard.press('Enter');
  await page.locator('[data-projection-lab]').waitFor();
  report(labelOf(mount)+' '+width+' spatial lab entrance keyboard and layout');
 }finally{await context.close();}
}

async function guidedQuizSuite(mount,width,size){
 const {context,page}=await makePage(mount,width,size);
 // Manually checked first-condition, first-question micro answers and main answer.
 const cases={'left-right':[[0,1],'B'],rotate:[[0,1],'B'],mirror:[[0,1],'A'],net:[[0,1],'B'],lines:[[0,1],'B'],compose:[[1,0],'B'],fold:[[0,1],'A'],blocks:[[0,0],'B']};
 try{
  const before=await savedState(page);
  for(const [topic,[answers,mainAnswer]] of Object.entries(cases)){
   await guide(page,mount,topic);
   const quiz=page.locator('[data-r01-quiz="'+topic+'"]');
   await quiz.locator(':scope > summary').click();
   const panel=quiz.locator('[data-quiz-guide]'),check=quiz.locator('[data-quiz-check]');
   const original=await quiz.locator('[data-quiz-figure] svg').getAttribute('aria-label');
   assert.equal(await panel.evaluate(el=>el.open),false);
   await panel.locator(':scope > summary').click();
   await fits(page,'[data-guide-choice], [data-guide-skip]',width);
   for(let i=0;i<2;i++){
    const stage=panel.locator('[data-guide-stage]');
    const feedback=panel.locator('[data-guide-feedback]');
    assert.equal(await stage.getAttribute('data-guide-stage'),String(i));
    assert.equal(await check.isDisabled(),true);
    assert.equal(await panel.locator('[data-guide-next]').isVisible(),false);
    await panel.locator('[data-guide-choice="'+(1-answers[i])+'"]').click();
    assert.equal(await stage.getAttribute('data-guide-status'),'retry');
    assert.match(await plainText(feedback),/もういちど/);
    await panel.locator('[data-guide-choice="'+answers[i]+'"]').focus();
    await page.keyboard.press('Enter');
    assert.equal(await stage.getAttribute('data-guide-status'),'correct');
    assert.match(await plainText(feedback),/そうだね/);
    assert.equal(await panel.locator('[data-guide-choice]:disabled').count(),2);
    assert.equal(await quiz.locator('[data-quiz-choice][aria-pressed="true"]').count(),0);
    assert.equal(await quiz.locator('[data-quiz-feedback]').textContent(),'');
    assert.equal(await quiz.locator('[data-quiz-figure] svg').getAttribute('aria-label'),original);
    if(i===1&&width===320)await panel.screenshot({path:join(output,labelOf(mount)+'-'+topic+'-guided-large.png')});
    await panel.locator('[data-guide-next]').click();
   }
   assert.equal(await panel.evaluate(el=>el.open),false);
   assert.ok(await quiz.locator('[data-quiz-choice="A"]').evaluate(el=>document.activeElement===el));
   await quiz.locator('[data-quiz-choice="'+mainAnswer+'"]').click();await check.click();
   assert.equal(await quiz.locator('[data-quiz-feedback]').getAttribute('data-status'),'correct');
   // Repeat keeps the same question, but resets the optional scaffold.
   await quiz.locator('[data-quiz-reset]').click();
   assert.equal(await panel.evaluate(el=>el.open),false);
   assert.equal(await panel.locator('[data-guide-stage]').getAttribute('data-guide-stage'),'0');
   await panel.locator(':scope > summary').click();await panel.locator('[data-guide-skip]').click();
   assert.equal(await panel.evaluate(el=>el.open),false);
   await quiz.locator('[data-quiz-variant]').click();
   assert.equal(await panel.evaluate(el=>el.open),false);
   assert.equal(await panel.locator('[data-guide-stage]').getAttribute('data-guide-status'),'ready');
   assert.equal(await quiz.locator('[data-quiz-variant-label]').getAttribute('data-variant'),'1');
   await quiz.locator('[data-quiz-level="1"]').click();
   assert.equal(await panel.locator('[data-guide-stage]').getAttribute('data-guide-stage'),'0');
   assert.deepEqual(await savedState(page),before);
   report(labelOf(mount)+' '+width+' '+topic+' tiny steps: wrong, correct, skip, independent main answer, reset, variant and no writes');
  }
 }finally{await context.close();}
}

async function visualHintSuite(mount,width,size){
 const {context,page}=await makePage(mount,width,size);
 const expected={
  rotate:[['B','C','A'],['A','C','B'],['C','A','C']],
  mirror:[['A','C','B'],['B','A','C'],['A','C','B']],
  fold:[['A','B','C'],['B','B','B'],['C','C','C']],
  net:[['B','C','A'],['A','B','C'],['B','A','B']],
  blocks:[['B','C','A'],['B','B','B'],['A','A','C']],
  'left-right':[['B','C','A'],['C','A','A'],['B','C','C']],
  lines:[['B','C','A'],['C','A','B'],['A','B','C']],
  compose:[['B','A','C'],['C','B','A'],['A','C','B']]
 };
 try{
  const before=await savedState(page);
  for(const [topic,answers] of Object.entries(expected)){
   await guide(page,mount,topic);
   const quiz=page.locator('[data-r01-quiz="'+topic+'"]');
   await quiz.locator(':scope > summary').click();
   const panel=quiz.locator('[data-visual-hint]'),frame=panel.locator('[data-visual-hint-frame]');
   const prev=panel.locator('[data-visual-prev]'),next=panel.locator('[data-visual-next]');
   const reset=panel.locator('[data-visual-reset]'),close=panel.locator('[data-visual-close]');
   const mainFigure=quiz.locator('[data-quiz-figure] svg'),check=quiz.locator('[data-quiz-check]');
   for(let level=0;level<3;level++){
    await quiz.locator('[data-quiz-level="'+level+'"]').click();
    for(let v=0;v<3;v++){
     if(v>0)await quiz.locator('[data-quiz-variant]').click();
     const original=await mainFigure.getAttribute('aria-label');
     assert.equal(await panel.evaluate(el=>el.open),false);
     await panel.locator(':scope > summary').click();
     assert.equal(await frame.getAttribute('data-hint-step'),'0');
     assert.equal(await prev.isDisabled(),true);
     assert.equal(await next.isDisabled(),false);
     await fits(page,'[data-visual-prev], [data-visual-next], [data-visual-reset], [data-visual-close]',width);
     const labels=[await frame.locator('svg').getAttribute('aria-label')];
     const last=topic==='blocks'?(v===2&&level===2?3:4):topic==='fold'&&level<2?1:2;
     for(let step=1;step<=last;step++){
      await next.focus();await page.keyboard.press('Enter');
      assert.equal(await frame.getAttribute('data-hint-step'),String(step));
      assert.equal(await frame.getAttribute('data-hint-last'),String(step===last));
      assert.equal(await prev.isDisabled(),false);
      assert.equal(await next.isDisabled(),step===last);
      if(topic==='fold')assert.equal(await frame.getAttribute('data-hint-holes'),String(2**step));
      if(topic==='rotate'){
       const target=[90,-90,180][level];
       assert.equal(await frame.getAttribute('data-hint-angle'),String(target*step/2));
      }
      if(topic==='mirror')assert.equal(await frame.getAttribute('data-hint-phase'),String(step));
      if(topic==='net')assert.equal(await frame.getAttribute('data-hint-fold-angle'),String(step*45));
      if(topic==='left-right'){
       const directions=[[0,2,1],[0,2,3],[1,3,3]];
       const hands=[['right','right','left'],['left','left','right'],['right','right','left']];
       const turns=step===1?0:directions[v][level],hand=hands[v][level];
       const rightHand=[[2,0],[0,2],[-2,0],[0,-2]][turns];
       const mark=rightHand.map(n=>hand==='right'?n:-n).join(',');
       assert.equal(await frame.getAttribute('data-hint-facing'),String(turns));
       assert.equal(await frame.getAttribute('data-hint-mark'),mark);
      }
      if(topic==='lines'){
       assert.equal(await frame.getAttribute('data-hint-dots'),String(step===1&&level===0?0:[1,3,4][level]));
       assert.equal(await frame.getAttribute('data-hint-edges'),String(step===1?0:[0,3,3][level]));
      }
      if(topic==='compose'){
       assert.equal(await frame.getAttribute('data-hint-missing'),String(level+1));
       assert.equal(await frame.getAttribute('data-hint-placed'),String(step===1?0:level+1));
      }
      if(topic==='blocks'){
       const h=await frame.getAttribute('data-hint-layer');
       assert.equal(h,String(Math.min(step,last-1)));
       const counts=[[[3,5,6],[3,5,6],[4,6,7]],[[4,7,8],[4,6,7],[4,6,7]],[[3,4,5],[3,6,8],[3,4]]];
       assert.equal(await frame.getAttribute('data-hint-blocks'),String(counts[v][level][Math.min(step,last-1)-1]));
      }
      labels.push(await frame.locator('svg').getAttribute('aria-label'));
      assert.equal(await mainFigure.getAttribute('aria-label'),original);
      assert.equal(await quiz.locator('[data-quiz-choice][aria-pressed="true"]').count(),0);
      assert.equal(await check.isDisabled(),true);
      assert.equal(await quiz.locator('[data-quiz-feedback]').textContent(),'');
     }
     assert.equal(new Set(labels).size,last+1);
     if(width===320&&level===2&&v===2)await panel.screenshot({path:join(output,labelOf(mount)+'-'+topic+'-visual-hint-large.png')});
     assert.ok(await prev.evaluate(el=>document.activeElement===el),'focus moves away from disabled next');
     await prev.click();
     assert.equal(await frame.getAttribute('data-hint-step'),String(last-1));
     await reset.click();
     assert.equal(await frame.locator('svg').getAttribute('aria-label'),labels[0]);
     await close.click();
     assert.equal(await panel.evaluate(el=>el.open),false);
     assert.ok(await quiz.locator('[data-quiz-choice="A"]').evaluate(el=>document.activeElement===el));
     await quiz.locator('[data-quiz-choice="'+answers[v][level]+'"]').click();await check.click();
     assert.equal(await quiz.locator('[data-quiz-feedback]').getAttribute('data-status'),'correct');
     await quiz.locator('[data-quiz-reset]').click();
     assert.equal(await panel.evaluate(el=>el.open),false);
     assert.equal(await frame.getAttribute('data-hint-step'),'0');
     assert.equal(await check.isDisabled(),true);
    }
   }
   assert.deepEqual(await savedState(page),before);
   report(labelOf(mount)+' '+width+' '+topic+' all nine visual hints: exact steps, keyboard, reverse, reset, answer independence and no writes');
  }
  await guide(page,mount,'school');
  assert.equal(await page.locator('[data-visual-hint]').count(),0);
 }finally{await context.close();}
}

async function focusedLayoutSuite(mount) {
  const label = labelOf(mount);
  const { context, page } = await makePage(mount, 320);
  try {
    const before = await savedState(page);
    for (const topic of ['blocks', 'net']) {
      const entry = entries.find(e => e.topic === topic);
      await guide(page, mount, topic);
      await page.locator('[data-r01-start="' + topic + '"]').click();
      await assertLesson(page, entry);
      await fits(page, '[data-topic-return]', 320);
      await fits(page, '[data-course-sequence] > summary', 320);
      if (topic === 'net') {
        await page.evaluate(async () => { await document.fonts.ready; });
        await page.screenshot({ path: join(output, label + '-320-focused-net.png'), fullPage: true });
      }
      await page.locator('[data-topic-return]').click();
      await page.waitForURL(origin + mount + '#check/' + topic);
      await page.locator('[data-r01-start="' + topic + '"]').waitFor({ state: 'visible' });
    }
    assert.deepEqual(await savedState(page), before, 'narrow-screen entry and return create no saved state');
    report(label + ' 320px blocks/net: return and course disclosure touch targets, no overflow, real return');
  } finally { await context.close(); }
}

async function routingSuite(mount) {
  const label = labelOf(mount);
  const { context, page } = await makePage(mount);
  const courseURL = query => origin + mount + 'r01-course/index.html?' + query;
  try {
    const before = await savedState(page);
    for (const course of ['draw', 'turn', 'fold', 'space']) {
      await page.goto(courseURL('course=' + course));
      await assertLesson(page, entries.find(e => e.course === course && e.index === 0), { focused: false });
      report(label + ' legacy ' + course + ' starts at its original first step');
    }
    const badTopics = ['', 'unknown', 'school', '__proto__', 'constructor', 'toString', '<svg/onload=window.__startInjected=1>'];
    for (const topic of badTopics) {
      await page.goto(courseURL(new URLSearchParams({ topic }).toString()));
      await page.locator('[data-course="draw"]').waitFor({ state: 'visible' });
      assert.equal(await plainText(page.locator('#course h1')), 'じぶんの コースを えらぼう');
      assert.equal(await page.locator('iframe.lesson-frame').count(), 0);
      assert.equal(await page.locator('#course').getAttribute('data-entry-topic'), null);
      assert.equal(await page.evaluate(() => window.__startInjected), undefined);
    }
    report(label + ' 7 invalid/inherited/injected topic values safely reach chooser');
    const rotate = entries.find(e => e.topic === 'rotate');
    await page.goto(courseURL('topic=rotate&course=draw'));
    await assertLesson(page, rotate);
    await page.goto(courseURL('topic=__proto__&course=fold'));
    await assertLesson(page, entries.find(e => e.topic === 'mirror'), { focused: false });
    await page.goto(courseURL('view=records&topic=rotate&course=draw'));
    await page.locator('.record-metrics').waitFor({ state: 'visible' });
    assert.equal(await plainText(page.locator('#course h1')), '図形の れんしゅう記録');
    assert.equal(await page.locator('.record-metrics strong').first().innerText(), '0');
    assert.equal(await page.locator('iframe.lesson-frame').count(), 0);
    assert.deepEqual(await savedState(page), before);
    report(label + ' URL precedence records > valid topic > legacy course > chooser');
  } finally { await context.close(); }
}

async function historySuite(mount) {
  const { context, page } = await makePage(mount, 390, 'standard', entries.map(fixture));
  try {
    const before = await savedState(page);
    for (const entry of entries) {
      await guide(page, mount, entry.topic);
      await page.locator('[data-r01-start="' + entry.topic + '"]').click();
      await assertLesson(page, entry, { seed: entry.next });
      assert.deepEqual(await savedState(page), before, 'existing ' + entry.step + ' record stays byte-identical');
    }
    report(labelOf(mount) + ' all 8 starts use the next saved condition without changing history');
  } finally { await context.close(); }
}

async function recommendationRouteSuite(mount) {
 const entry=entries.find(e=>e.topic==='rotate');
 const later=additional.find(e=>e.step==='transform');
 const row={...fixture(later),complete:false,wrong:true};
 const {context,page}=await makePage(mount,390,'standard',[row]);
 try {
  const before=await savedState(page);
  await page.locator('[data-home-entrance][href="#check"]').click();
  await page.locator('[data-r01-guide="index"]').waitFor();
  const rec=page.locator('[data-r01-recommend-slot="0"]');
  await rec.waitFor({state:'visible'});
  assert.equal(await rec.getAttribute('data-source-step'),'transform');
  assert.equal(await rec.getAttribute('data-target-step'),'rotate');
  await rec.click();await assertLesson(page,entry);
  assert.deepEqual(await savedState(page),before,'recommendation navigation does not award progress');
  await page.locator('[data-topic-return]').click();
  await page.locator('[data-r01-start="rotate"]').waitFor();
  assert.deepEqual(await savedState(page),before);
  report(labelOf(mount)+' recommendation opens actual earlier exercise, preserves history and returns');
 }finally{await context.close();}
}

async function evidenceSuite(mount) {
  const entry = entries.find(e => e.topic === 'rotate');
  const old = fixture(entry);
  const { context, page } = await makePage(mount, 390, 'standard', [old]);
  try {
    const before = await savedState(page);
    await guide(page, mount, entry.topic);
    await page.locator('[data-r01-start="rotate"]').click();
    const { inner } = await assertLesson(page, entry, { seed: 12 });
    await inner.locator('[data-act="hint"]').click();
    await page.waitForFunction(prefix => Object.keys(localStorage).filter(k => k.startsWith(prefix)).length === 2, recordPrefix);
    const rowsAfterHint = await recordRows(page);
    const observed = rowsAfterHint.find(row => row.id !== old.id);
    assert.equal(observed.step, 'rotate', 'non-first topic writes its mapped step');
    assert.equal(observed.seed, 12);
    assert.equal(observed.hint, true);
    assert.equal(observed.complete, false);
    // Fixed, reviewed seed 12: A is the left rotation, B is the right rotation.
    assert.equal(await inner.locator('.condition strong').innerText(), '左へ 90°');
    await inner.locator('[data-choice="A"]').click();
    await inner.locator('[data-act="check"]').click();
    await inner.locator('[data-choice="A"].correct').waitFor();
    await inner.locator('[data-act="compare"]').click();
    assert.equal(await inner.locator('.condition strong').innerText(), '右へ 90°');
    await inner.locator('[data-choice="B"]').click();
    await inner.locator('[data-act="check"]').click();
    await inner.locator('[data-choice="B"].correct').waitFor();
    await page.waitForFunction(({ prefix, id }) => JSON.parse(localStorage.getItem(prefix + id) || 'null')?.complete === true, { prefix: recordPrefix, id: observed.id });
    // Another real help interaction reports evidence again; it must merge into this trial.
    await inner.locator('.comparison details > summary').click();
    await page.waitForFunction(({ prefix, id }) => JSON.parse(localStorage.getItem(prefix + id) || 'null')?.support === true, { prefix: recordPrefix, id: observed.id });
    const rows = await recordRows(page);
    assert.equal(rows.length, 2, 'hint, both answers and repeated evidence share one new observation');
    const updated = rows.find(row => row.id === observed.id);
    assert.deepEqual({ step: updated.step, seed: updated.seed, hint: updated.hint, support: updated.support, wrong: updated.wrong, reveal: updated.reveal, complete: updated.complete }, { step: 'rotate', seed: 12, hint: true, support: true, wrong: false, reveal: false, complete: true });
    assert.equal((await savedState(page))[recordPrefix + old.id], before[recordPrefix + old.id], 'preexisting record preserved verbatim');
    const after = await savedState(page);
    assert.deepEqual(Object.fromEntries(Object.entries(after).filter(([key]) => !key.startsWith(recordPrefix))), Object.fromEntries(Object.entries(before).filter(([key]) => !key.startsWith(recordPrefix))), 'no new portal state, cursor or answer draft');
    await page.locator('[data-action="repeat"]').click();
    await assertLesson(page, entry, { seed: 13 });
    assert.equal((await recordRows(page)).length, 2, 'repeat alone earns no record');
    await page.locator('[data-action="advance"]').click();
    await assertLesson(page, { ...entry, step: 'transform', index: 2, title: '回転と 反転', innerTitle: '回す？ うつす？', mode: 'transform', seed: 19 });
    await page.locator('[data-course-sequence] > summary').click();
    assert.ok(await page.locator('nav.steps').isVisible());
    await page.locator('nav.steps [data-step="0"]').click();
    await assertLesson(page, entries.find(e => e.topic === 'left-right'), { topic: 'rotate' });
    assert.equal((await recordRows(page)).length, 2, 'step navigation alone earns no record');
    await page.locator('[data-topic-return]').click();
    await page.waitForURL(origin + mount + '#check/rotate');
    await page.locator('[data-r01-start="rotate"]').waitFor({ state: 'visible' });
    const history = page.locator('[data-r01-topic-history="rotate"]');
    assert.equal(await history.getAttribute('data-result'),'supported','real supported success appears on the same topic guide');
    assert.match(await history.textContent(),/やりなおしで できた/);
    await page.locator('.r01g-footer a[href="#home"]').click();
    await page.locator('[data-home-entrance][href="#check"]').click();
    await page.locator('[data-r01-home-topic="rotate"]').waitFor({state:'visible'});
    assert.equal(await page.locator('[data-r01-topic-history="rotate"]').getAttribute('data-result'),'supported');
    assert.deepEqual(await savedState(page),after,'viewing guide and home does not change the real saved observation');
    report(labelOf(mount) + ' real hint/answers merge once; repeat, advance, return and home topic history work');
  } finally { await context.close(); }
}

try {
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  for(const width of [390,320,768,820,1366])await connected(width,true);
  await connected(390,false);
  await blockedSchool();
  await practiceReview();
  await practiceRecovery();
  await practiceKeyboard();
  for(const hardware of [true,false]){
    for(const width of [390,320,768,1366])await practiceWalk(width,hardware);
  }
  await practiceWalk(820,true);
  await browser.close();
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  for (const mount of ['/', nested]) {
    for (const width of [320, 390, 768, 1280]) await layoutSuite(mount, width, 'standard');
    await layoutSuite(mount, 320, 'large');
    await spatialEntranceSuite(mount,320,'large');
    await cutPlaySuite(mount);
    await blockSecretsSuite(mount,320,'large',false);
    await spatialForcedColorsSuite(mount);
    await spatialEntranceSuite(mount,1280,'standard');
    await navigationSuite(mount);
    await focusedLayoutSuite(mount);
    await stepChoiceSuite(mount);
    await miniLabSuite(mount,320,'large');
    await miniLabSuite(mount,1280,'standard');
    await miniQuizSuite(mount,320,'large');
    await miniQuizSuite(mount,1280,'standard');
    await variantSuite(mount,320,'large');
    await variantSuite(mount,1280,'standard');
    await practiceTrailSuite(mount,320,'large');
    await practiceTrailSuite(mount,1280,'standard');
    await focusedReviewSuite(mount,320,'large');
    await focusedReviewSuite(mount,1280,'standard');
    await studyStepsSuite(mount,320,'large');
    await studyStepsSuite(mount,1280,'standard');
    await transformMixSuite(mount,320,'large');
    await transformMixSuite(mount,1280,'standard');
    await familyPaperSuite(mount,320);
    await familyPaperSuite(mount,1280);
    await paperCycleSuite(mount,320,'large');
    await paperCycleSuite(mount,1280,'standard');
    await curriculumReviewSuite(mount,320,'large');
    await curriculumReviewSuite(mount,1280,'standard');
    await guideAccessibilitySuite(mount,320,'large');
    await guideAccessibilitySuite(mount,1280,'standard');
    await unpublishedWorkbookSuite(mount,320,'large');
    await unpublishedWorkbookSuite(mount,1280,'standard');
    await projectionLabSuite(mount,320,'large',false);
    await projectionLabSuite(mount,1280,'standard',false);
    await netTraceSuite(mount,320,'large',false);
    await netTraceSuite(mount,1280,'standard',false);
    await sectionLabSuite(mount,320,'large',false);
    await sectionLabSuite(mount,1280,'standard',false);
    await reconstructionCompareSuite(mount,320,'large',false);
    await reconstructionCompareSuite(mount,1280,'standard',false);
    await guidedQuizSuite(mount,320,'large');
    await guidedQuizSuite(mount,1280,'standard');
    await visualHintSuite(mount,320,'large');
    await visualHintSuite(mount,1280,'standard');
    await routingSuite(mount);
    await historySuite(mount);
    await recommendationRouteSuite(mount);
    await evidenceSuite(mount);
  }
  await browser.close();
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  for(const mount of ['/',nested]){
    await verifyCamera(browser,origin+mount,report);
    await blockSecretsSuite(mount,768,'standard',true);
    await projectionLabSuite(mount,768,'standard',true);
    await netTraceSuite(mount,768,'standard',true);
    await sectionLabSuite(mount,768,'standard',true);
    await reconstructionCompareSuite(mount,768,'standard',true);
  }
  assert.deepEqual(errors, [], 'browser exceptions / HTTP errors');
  await writeFile(join(output, 'report.json'), JSON.stringify({ ok: true, browser: browser.version(), results, errors }, null, 2));
  console.log('R01 topic-start gate passed: ' + results.length + ' scenarios.');
} catch (error) {
  await writeFile(join(output, 'report.json'), JSON.stringify({ ok: false, browser: browser?.version(), results, errors, failure: String(error.stack || error) }, null, 2));
  throw error;
} finally {
  await browser?.close();
  server.closeAllConnections();
  await new Promise(ok => server.close(ok));
}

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
    await snap('success');
    for(const button of await panel.locator('button:visible,a:visible').all()){
      const b=await button.boundingBox();assert.ok(b.width>=48&&b.height>=48);
    }
    await page.keyboard.press('Tab');
    assert.match(await page.evaluate(()=>document.activeElement.textContent),/べつの/);
    await page.keyboard.press('Tab');
    assert.match(await page.evaluate(()=>document.activeElement.textContent),/ここまで/);
    const evidence=()=>page.evaluate(()=>Object.entries(localStorage).filter(([k])=>k.includes('portal:v2')||k.includes('r01-course:')).sort());
    const before=await evidence();
    await page.keyboard.press('Enter');
    await q('.home-growth-counts').waitFor();
    assert.deepEqual(await evidence(),before);
    assert.equal(await q('.home-growth-counts dd').first().textContent(),'2こ');
    await snap('home');
    await page.goto(site+'#records');
    await q('.growth-counts').waitFor();
    assert.equal(await q('.growth-counts dd').first().textContent(),'2こ');
    await snap('records');
    for(const value of ['cancel','reset']){
      await q('.adult-notes').evaluate(el=>el.open=true);
      await q('#reset-progress').click();
      await q('.reset-dialog button[value="'+value+'"]').click();
      await q('.reset-dialog').waitFor({state:'hidden'});
      if(value==='cancel')assert.deepEqual(await evidence(),before);
    }
    await page.waitForFunction(()=>document.querySelector('.growth-counts dd')?.textContent==='0こ');
    const backup={version:2,migratedV1:true,episodes:[{key:'prior67',taskId:'el-split-shape',version:1,seed:'0',source:'portal',eligible:true,level:'basic',openedAt:1000,updatedAt:1001,checks:1,firstAnswer:'C',lastAnswer:'C',firstCorrect:true,correct:true,supported:false,hintLevel:0}]};
    await q('[data-import]').setInputFiles({name:'v067.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
    await page.waitForFunction(()=>document.querySelector('.growth-counts dd')?.textContent==='1こ');
    assert.deepEqual(errors,[]);
    report('connected course, two figures, keyboard, reset, restore '+width+' '+hardware);
  }finally{await context.close()}
}

async function blockedSchool(){
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 try{
   await page.addInitScript(()=>{Storage.prototype.setItem=function(){throw new DOMException('full','QuotaExceededError')}});
   await page.goto(origin+nested+'#task/el-split-shape?seed=0&view=check');
   for(const letter of ['C','D']){
     await page.locator('.el-controls [data-choice="'+letter+'"]').click();
     await page.locator('.el-controls [data-act=submit]').click();
     await page.locator('[data-clear-next]').waitFor();
     await page.keyboard.press('Enter');
   }
   await page.waitForURL(/el-missing-tiles/);
   assert.deepEqual(errors,[]);
   report('connected school without writable storage');
 }finally{await page.close()}
}
