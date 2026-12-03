// Run against a production preview with Playwright and Chromium installed locally.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { verifyChildTouch } from './check-child-touch.mjs';

const loadBrowser = createRequire(process.env.PLAYWRIGHT_PACKAGE || import.meta.url);
const { chromium } = loadBrowser('playwright');
const base = process.env.CHECK_URL || 'http://127.0.0.1:5240/';
const out = process.env.CHECK_OUTPUT || 'work/phase4-browser';
await mkdir(out, { recursive: true });
const vite = await createServer({
  configFile: false,
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false },
  logLevel: 'error',
});
const { TASKS } = await vite.ssrLoadModule('/src/portal/catalog.ts');
const { MOVIES } = await vite.ssrLoadModule('/src/movies/catalog.ts');
await vite.close();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--disable-webgl'],
});
const context = await browser.newContext({
  viewport: { width: 375, height: 812 },
  reducedMotion: 'reduce',
});
const page = await context.newPage();
page.setDefaultTimeout(15000);
const missing = [],
  errors = [],
  overflow = [],
  links = new Set(),
  knownTasks = new Set(TASKS.map((t) => t.id)),
  knownFilms = new Set(MOVIES.map((m) => m.id));
const widths = [320, 375, 390, 768, 1024, 1366];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
});
page.on('console', (m) => {
  if (m.type() === 'error' && !/webgl|CONTEXT_LOST/i.test(m.text())) errors.push(m.text());
});
async function go(hash, selector) {
  await page.goto(base + '#' + hash);
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  );
  await page.waitForFunction(() => {
    const e = document.querySelector('#lab-content');
    return e?.children.length && !e.textContent.includes('教材をひらいているよ');
  });
  if (selector) await page.locator(selector).first().waitFor({ state: 'attached' });
  const result = await page.locator('#lab-content').evaluate((root) => {
    const clone = root.cloneNode(true);
    clone.querySelectorAll('rt').forEach((e) => e.remove());
    return {
      bad: /この教材は見つかりません|この単元は見つかりません|教材をひらけませんでした|この動画は見つかりません/.test(
        clone.textContent
      ),
      links: [...root.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute('href')),
    };
  });
  if (result.bad) missing.push(hash);
  result.links.forEach((h) => links.add(h));
}
// Compare the rectangles of base characters only. A ruby box also contains
// its reading, so its own bounding box cannot measure the writing baseline.
async function checkLabel(link, word, following) {
  const result = await link.evaluate(
    (el, [word, following]) => {
      const base = [...el.querySelectorAll('ruby')].find(
        (r) => r.firstChild?.textContent === word
      )?.firstChild;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let text;
      while ((text = walker.nextNode())) {
        if (!text.parentElement.closest('rt') && text.data.startsWith(following)) break;
      }
      if (!base || !text) return null;
      const rect = (node, at) => {
        const range = document.createRange();
        range.setStart(node, at);
        range.setEnd(node, at + 1);
        return range.getBoundingClientRect();
      };
      const a = rect(base, word.length - 1),
        b = rect(text, 0);
      return {
        dy: Math.abs(a.bottom - b.bottom),
        gap: b.left - a.right,
        em: parseFloat(getComputedStyle(el).fontSize),
      };
    },
    [word, following]
  );
  assert.ok(
    result && result.dy <= 1 && Math.abs(result.gap) < result.em,
    word + following + ': ' + JSON.stringify(result)
  );
}
try {
  for (const [i, t] of TASKS.entries()) {
    await go('task/' + t.id + '?view=check&seed=0', t.lab === 'senior' ? '.hs-sheet' : undefined);
    if ((i + 1) % 100 === 0) console.log('課題', i + 1);
  }
  for (const m of MOVIES) {
    await go('movie/' + m.id, '.film');
    const ok = await page.evaluate(async (id) => {
      const im = new Image();
      im.src = new URL('movie-thumbs/' + id + '.png', document.baseURI);
      try {
        await im.decode();
        return im.naturalWidth > 0;
      } catch {
        return false;
      }
    }, m.id);
    if (!ok) missing.push('thumbnail/' + m.id);
  }
  const hubs = [
    'home',
    'records',
    'dashboard',
    'daily',
    'movie/hs3-integral',
    'auxiliary',
    'task/aux-03-01',
    'compass/jr-bisector',
    'proof/jr-proof',
    'space-lab',
    'unit/hirosa',
    'routes',
    'mixed',
    'unit/hs2',
    'lessons',
    'task/hs2-distance',
    'task/hsc-complex-product',
    'task/hs3-integral',
  ];
  for (const width of widths) {
    await page.setViewportSize({ width, height: width < 768 ? 812 : 900 });
    for (const route of hubs) {
      await go(route);
      if (route === 'home') {
        await checkLabel(page.locator('#lab-content a[href="#space-lab"]'), '立体', 'の');
        await checkLabel(page.locator('#lab-content a[href="#routes"]'), '図形', 'の');
      }
      if (route === 'task/hs2-distance') {
        await page.locator('[data-lab] summary').click();
        await page.locator('.sen-lab svg').waitFor();
      }
      const actual = await page.evaluate(() => document.documentElement.scrollWidth);
      if (actual > width + 1) overflow.push({ route, width, actual });
      if (route === 'task/hs2-distance')
        await page.screenshot({
          path: out + '/coordinates-' + width + '.jpg',
          type: 'jpeg',
          quality: 76,
          fullPage: true,
        });
    }
  }
  for (const group of ['elementary', 'junior', 'entrance', 'ia', 'iic', 'aux']) {
    await go('mixed/' + group);
    await page.locator('[data-start]').click();
    for (let i = 0; i < 5; i++) {
      assert.ok(await page.locator('.hs-sheet form').count());
      await page.locator('[data-pass]').click();
      await page.locator('[data-pass]').click();
    }
    assert.match(await page.locator('#lab-content').textContent(), /5/);
  }
  await go('task/hs2-distance?seed=1', '.hs-sheet');
  await page.locator('input[name=response]').fill('0');
  await page.locator('.hs-sheet button[type=submit]').click();
  await page.locator('[data-hint]').click();
  await page.locator('input[name=response]').fill('sqrt(20)');
  await page.locator('.hs-sheet button[type=submit]').click();
  await page.locator('.clear-notice:not([hidden]) [data-clear-next]').waitFor();
  assert.equal(await page.locator('#clear-title').textContent(), 'クリア！');
  assert.ok(await page.locator('[data-feedback] math').count());
  await go('task/hsc-proof?seed=3', '.hs-sheet');
  await page
    .locator('textarea[name=response]')
    .fill('中点の位置ベクトルの差は AB の半分で、向きが同じ。');
  await page.locator('.hs-sheet button[type=submit]').click();
  await page.locator('[data-feedback] button').click();
  await page.locator('.clear-notice:not([hidden]) [data-clear-next]').waitFor();
  assert.match(await page.locator('#clear-title').textContent(), /ふりかえり/);
  for (const href of links) {
    const [kind, id] = href.slice(1).split('?')[0].split('/');
    if (
      ['task', 'print', 'proof', 'compass'].includes(kind) &&
      id &&
      !knownTasks.has(decodeURIComponent(id))
    )
      missing.push(href);
    if (kind === 'movie' && !knownFilms.has(decodeURIComponent(id || ''))) missing.push(href);
  }
  await verifyChildTouch(browser, base);
  const report = {
    tasks: TASKS.length,
    films: MOVIES.length,
    mixed: 6,
    widths,
    distinctLinks: links.size,
    missing: [...new Set(missing)],
    overflow,
    errors: [...new Set(errors)],
  };
  await writeFile(out + '/audit.json', JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report));
  assert.deepEqual(report.missing, []);
  assert.deepEqual(overflow, []);
  assert.deepEqual(report.errors, []);
} finally {
  await browser.close();
}
