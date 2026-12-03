import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const load = createRequire(process.env.PLAYWRIGHT_PACKAGE || import.meta.url);
const { chromium } = load('playwright');
const base = process.env.CHECK_URL || 'http://127.0.0.1:5262/';
const out = resolve(process.env.CHECK_OUTPUT || 'work/portal-card-audit');
const capture = process.argv.includes('--capture');
const prototype = process.argv.includes('--prototype');
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--autoplay-policy=user-gesture-required'],
});
const errors = [],
  requests = new Set(),
  layouts = [];
const screen = (width) => ({ width, height: width < 500 ? 844 : width < 1000 ? 1024 : 900 });
const cards = '.material-card[data-preview]';
const playing = cards + '[data-playing]';
await mkdir(out, { recursive: true });

function inspect(page) {
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
  });
  page.on('request', (r) => requests.add(r.url()));
}
async function open(page, route, selector = cards) {
  await page.goto(new URL('#' + route, base).href);
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  await page
    .locator('#lab-content ' + selector)
    .first()
    .waitFor({ state: 'attached' });
  await page.evaluate(() => document.fonts.ready);
}
async function rest(page, duration = 550) {
  const first = await page
    .locator('.material-figure')
    .evaluateAll((nodes) => nodes.map((n) => n.innerHTML));
  assert.ok(first.length);
  await page.waitForTimeout(duration);
  assert.equal(await page.locator(playing).count(), 0, 'preview should be paused');
  const after = await page
    .locator('.material-figure')
    .evaluateAll((nodes) => nodes.map((n) => n.innerHTML));
  assert.deepEqual(after, first, 'paused illustrations must stay still');
}
async function measure(page) {
  return page.locator(cards).evaluateAll((nodes) =>
    nodes.map((node) => {
      const figure = node.querySelector('.material-figure');
      const b = node.getBoundingClientRect(),
        a = figure.getBoundingClientRect();
      const children = [...node.querySelectorAll('a,button,input,[tabindex="0"]')];
      const clone = node.cloneNode(true);
      clone.querySelectorAll('svg,rt,rp').forEach((r) => r.remove());
      const cols = getComputedStyle(node.closest('.material-grid'))
        .gridTemplateColumns.trim()
        .split(/\s+/).length;
      const copy = [
        '.material-copy strong',
        '.material-action',
        '.material-facts > span',
        '.material-grade',
      ].map((selector) => clone.querySelector(selector)?.textContent.trim());
      return {
        kind: node.dataset.preview,
        href: node.getAttribute('href'),
        copy,
        stamp: node.querySelector('.material-stamp')?.getAttribute('aria-label'),
        cols,
        target: Math.min(b.width, b.height),
        area: (a.width * a.height) / (b.width * b.height),
        nested: children.length,
        image: figure.querySelector('.material-art img')?.getAttribute('src'),
        overflow: node.scrollWidth - node.clientWidth,
      };
    }),
  );
}
async function checkMobileLabels(page) {
  const routes = [
    'skills',
    'courses',
    'labs',
    'auxiliary',
    'compass',
    'lessons',
    'courses/' + encodeURIComponent('小4'),
    'skills/ROTATE',
  ];
  for (const width of [320, 375, 390, 768, 1024, 1366]) {
    await page.setViewportSize(screen(width));
    for (const route of routes) {
      await open(page, route);
      const crowded = await page.locator(cards).evaluateAll((nodes) =>
        nodes.flatMap((card) => {
          const grade = card.querySelector('.material-grade').getBoundingClientRect();
          const stamp = card.querySelector('.material-stamp').getBoundingClientRect();
          return grade.left < stamp.right &&
            grade.right > stamp.left &&
            grade.top < stamp.bottom &&
            grade.bottom > stamp.top
            ? [card.dataset.material]
            : [];
        }),
      );
      assert.deepEqual(crowded, [], 'grade and stamp overlap at ' + width + 'px on ' + route);
    }
  }
}
async function materials(page) {
  const catalogues = ['courses', 'skills', 'labs', 'auxiliary', 'compass', 'lessons'];
  for (const route of catalogues) {
    await open(page, route);
    const count = await page.locator(cards).count();
    assert.ok(count > 0 && count < 75, route + ' should show a selection of families');
    const card = page.locator(cards).first();
    const dest = await card.getAttribute('href');
    await card.click();
    await page.waitForFunction((hash) => location.hash === hash, dest);
    await page.goBack();
    await page.locator(cards).first().waitFor();
    const list = page.locator('[data-card-view="list"]');
    await list.first().click();
    assert.equal(await page.locator(cards).count(), 0, route + ' list view must replace the cards');
    if (route === 'lessons') assert.equal(await page.locator('a[href^="#movie/"]').count(), 75);
    await page.reload();
    assert.equal(await page.locator(cards).count(), 0);
    await page.locator('[data-card-view="cards"]').first().click();
    await page.locator(cards).first().waitFor();
  }
}
async function compareFamilies(page, route, selector) {
  await open(page, route);
  const families = await page
    .locator(cards)
    .evaluateAll((nodes) => nodes.map((el) => el.getAttribute('href')));
  const combined = [];
  for (const family of families) {
    assert.ok(family.includes('?group='), family);
    await open(page, family.slice(1), selector);
    combined.push(
      ...(await page
        .locator('#lab-content ' + selector)
        .evaluateAll((nodes) => nodes.map((el) => el.getAttribute('href')))),
    );
  }
  await open(page, route);
  await page.locator('[data-card-view="list"]').click();
  const original = await page
    .locator('#lab-content ' + selector)
    .evaluateAll((nodes) => nodes.map((el) => el.getAttribute('href')));
  assert.ok(original.length >= families.length);
  assert.deepEqual(
    combined.sort(),
    original.sort(),
    route + ' should preserve the entire original catalogue in its families',
  );
  await page.locator('[data-card-view="cards"]').click();
  return { families: families.length, entries: original.length };
}
async function checkFocus(page) {
  await open(page, 'home');
  const first = page.locator(cards).first();
  await first.focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  assert.ok(
    await first.evaluate((el) => {
      const style = getComputedStyle(el);
      return (
        el === document.activeElement &&
        el.matches(':focus-visible') &&
        style.outlineStyle !== 'none' &&
        parseFloat(style.outlineWidth) >= 2
      );
    }),
    'the keyboard selection needs a visible focus ring',
  );
  const dest = await first.getAttribute('href');
  await page.keyboard.press('Enter');
  await page.waitForURL(new URL(dest, base).href);
}
async function oldStamps(page) {
  await open(page, 'home');
  const card = page.locator('[data-material="angle"]'),
    id = await card.getAttribute('data-task');
  const marker = page
    .locator(cards + '[data-task="' + id + '"]')
    .first()
    .locator('[data-stamp-level]');
  assert.equal(await marker.getAttribute('data-stamp-level'), '0');
  for (const level of [1, 2, 3]) {
    // Restore an existing v2 history in this disposable browser context.
    await page.evaluate(
      ({ id, level }) => {
        const episodes = Array.from({ length: level }, (_, i) => ({
          key: 'qa-' + i,
          taskId: id,
          version: 1,
          seed: String(i),
          source: 'portal',
          eligible: true,
          openedAt: 100 + i,
          updatedAt: 100 + i,
          checks: 1,
          firstAnswer: '1',
          lastAnswer: '1',
          firstCorrect: true,
          correct: true,
          supported: false,
          hintLevel: 0,
        }));
        localStorage.setItem(
          'katachi-planet:portal:v2',
          JSON.stringify({
            version: 2,
            migratedV1: true,
            epoch: 'card-audit',
            episodes,
          }),
        );
      },
      { id, level },
    );
    await page.reload();
    await marker.waitFor({ state: 'attached' });
    assert.equal(await marker.getAttribute('data-stamp-level'), String(level));
    assert.match(await marker.getAttribute('aria-label'), new RegExp(level + '/3'));
  }
  await open(page, 'courses');
  const grade = page.locator('.material-card[href="#courses/' + encodeURIComponent('小4') + '"]');
  const coverage = grade.locator('[data-series-progress]');
  assert.match(await coverage.getAttribute('data-series-progress'), /^1\/[1-9]\d*$/);
  assert.match(await coverage.getAttribute('aria-label'), /できたおだい/);
  assert.equal(await grade.locator('[data-stamp-level]').count(), 0, 'repeated practice counts once in the grade');
}
async function motion(page) {
  await open(page, 'home');
  await page
    .locator(cards)
    .first()
    .evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.locator(playing).first().waitFor({ state: 'attached' });
  const motionSamples = await page.evaluate(async (playing) => {
    const seen = new Set(),
      changed = new Set(),
      frames = new Map();
    let peak = 0,
      offscreen = 0,
      idle = 0;
    const end = performance.now() + 11200;
    while (performance.now() < end) {
      const active = [...document.querySelectorAll(playing)];
      peak = Math.max(peak, active.length);
      if (!active.length) idle++;
      for (const el of active) {
        seen.add(el);
        const r = el.getBoundingClientRect();
        if (r.bottom <= 0 || r.top >= innerHeight) offscreen++;
        const frame = el.querySelector('.material-figure').innerHTML;
        if (frames.has(el) && frames.get(el) !== frame) changed.add(el);
        frames.set(el, frame);
      }
      await new Promise((resolve) => setTimeout(resolve, 70));
    }
    return { peak, offscreen, idle, seen: seen.size, changed: changed.size };
  }, playing);
  assert.ok(
    motionSamples.peak > 0 && motionSamples.peak <= 2,
    'too many simultaneous illustrations',
  );
  assert.equal(motionSamples.offscreen, 0, 'offscreen illustration still playing');
  assert.ok(
    motionSamples.seen >= 2 && motionSamples.changed >= 2 && motionSamples.idle > 0,
    'visible illustrations must take turns, move, and rest: ' + JSON.stringify(motionSamples),
  );
  await page.locator(playing).first().waitFor({ state: 'attached' });
  const beforeScroll = await page.locator(playing).first().elementHandle();
  await page
    .locator(cards)
    .last()
    .evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForFunction(
    (el) => !el.hasAttribute('data-playing') && el.getBoundingClientRect().bottom < 0,
    beforeScroll,
  );
  await page.locator(playing).first().waitFor({ state: 'attached' });
  assert.equal(
    await beforeScroll.evaluate((el) => el.querySelector('.material-frame').childElementCount),
    0,
  );
  // Test the document lifecycle handler directly; headless browsers can keep every tab foregrounded.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await rest(page);
  await page.evaluate(() => {
    delete document.hidden;
    delete document.visibilityState;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.locator(playing).first().waitFor({ state: 'attached' });
  const toggle = page.locator('[data-card-motion]').first();
  const settings = toggle.locator('xpath=ancestor::details[not(@open)][1]/summary');
  if (await settings.count()) await settings.click();
  await toggle.click();
  assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
  await rest(page);
  await page.reload();
  await page.locator(cards).first().scrollIntoViewIfNeeded();
  await rest(page);
  assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
  if (await settings.count()) await settings.click();
  await toggle.click();
  await page.locator(cards).first().scrollIntoViewIfNeeded();
  await page.locator(playing).first().waitFor({ state: 'attached' });
  // A film card renders a short excerpt through the diagram engine on the same schedule.
  await page.setViewportSize({ width: 320, height: 300 });
  const film = page.locator(cards + '[data-film-preview]').first();
  await film.evaluate((el) =>
    el.querySelector('.material-figure').scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  await film.locator('.material-frame svg').first().waitFor({ state: 'attached' });
  const still = await film.locator('.material-frame').innerHTML();
  await page.waitForFunction(
    ({ key, still }) => {
      const frame = document.querySelector(
        '[data-material="' + key + '"][data-playing] .material-frame',
      );
      return frame?.firstElementChild && frame.innerHTML !== still;
    },
    { key: await film.getAttribute('data-material'), still },
  );
  return motionSamples;
}
async function snapshots(page, width) {
  if (!capture) return;
  if (width === 390 || width === 1366) {
    await page.screenshot({ path: out + '/home-' + width + '.png' });
  }
  if (width === 390 || width === 768) {
    await page
      .locator('.material-grid')
      .first()
      .evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await page.screenshot({ path: out + '/cards-' + width + '.png' });
  }
}
async function movie() {
  const context = await browser.newContext({
    viewport: { width: 1024, height: 700 },
    reducedMotion: 'no-preference',
  });
  try {
    const page = await context.newPage();
    await open(page, 'home');
    await page
      .locator('.material-grid')
      .first()
      .evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await page.locator(playing).first().waitFor({ state: 'attached' });
    await page.screencast.start({
      path: out + '/card-motion.webm',
      size: { width: 1024, height: 700 },
    });
    await page.waitForTimeout(6200);
    await page.screencast.stop();
  } finally {
    await context.close();
  }
}
async function constrainedNetwork() {
  const context = await browser.newContext({
    viewport: screen(375),
    hasTouch: true,
    isMobile: true,
  });
  try {
    await context.addInitScript(() => {
      delete window.IntersectionObserver;
    });
    const page = await context.newPage();
    inspect(page);
    const session = await context.newCDPSession(page);
    await session.send('Network.enable');
    await session.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 300,
      downloadThroughput: 128 * 1024,
      uploadThroughput: 64 * 1024,
    });
    await open(page, 'home');
    const poster = page.locator('.material-art img').first();
    await poster.scrollIntoViewIfNeeded();
    await poster.evaluate((img) => img.decode());
    assert.ok(
      await poster.evaluate((img) => img.naturalWidth > 0),
      'a static illustration remains on slower connections',
    );
    await rest(page);
    const card = page.locator(cards).first();
    const dest = await card.getAttribute('href');
    await card.tap();
    await page.waitForFunction((hash) => location.hash === hash, dest);
  } finally {
    await context.close();
  }
}
try {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  inspect(page);
  for (const width of [320, 375, 390, 768, 1024, 1366]) {
    await page.setViewportSize(screen(width));
    await open(page, 'home');
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    const items = await measure(page);
    assert.equal(
      new Set(items.map((i) => i.kind)).size,
      12,
      'all twelve preview types must be reachable on home',
    );
    assert.ok(
      items.every(
        (i) =>
          i.href?.startsWith('#') &&
          i.copy.every(Boolean) &&
          i.stamp?.includes('/3') &&
          /(?:card-previews|movie-thumbs)\//.test(i.image) &&
          i.nested === 0 &&
          i.target >= 48,
      ),
      'invalid card at ' + width,
    );
    assert.ok(
      items.every((i) => i.area >= 0.5),
      'illustrations must take at least half of every home card at ' + width,
    );
    assert.ok(
      items.every((i) => i.overflow <= 1),
      'clipped card text at ' + width,
    );
    const cols = [...new Set(items.map((i) => i.cols))];
    assert.ok(
      cols.every((n) =>
        width === 320 ? n === 1 : width < 768 ? n === 2 : width < 1024 ? n === 3 : n >= 3 && n <= 4,
      ),
      'columns at ' + width + ': ' + cols,
    );
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      'page overflow at ' + width,
    );
    await rest(page, 120);
    layouts.push({
      width,
      columns: cols,
      minimumArt: Math.round(100 * Math.min(...items.map((i) => i.area))),
    });
    await snapshots(page, width);
  }

  await oldStamps(page);
  const catalogue = {};
  await checkFocus(page);
  if (!prototype) {
    await checkMobileLabels(page);
    await materials(page);
    const grade = 'courses/' + encodeURIComponent('小4');
    catalogue.gradeFour = await compareFamilies(page, grade, 'a.portal-item[href^="#task/"]');
    catalogue.rotation = await compareFamilies(
      page,
      'skills/ROTATE',
      'a.portal-item[href^="#task/"]',
    );
    catalogue.movies = await compareFamilies(page, 'lessons', '.movie-card[href^="#movie/"]');
    assert.equal(catalogue.movies.entries, 75);
    if (capture) {
      await page.setViewportSize(screen(768));
      await open(page, grade);
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
      await page.screenshot({ path: out + '/grade-768.png' });
    }
  }
  await context.close();
  const motionContext = await browser.newContext({
    viewport: screen(1366),
    reducedMotion: 'no-preference',
  });
  const moving = await motionContext.newPage();
  inspect(moving);
  const samples = await motion(moving);
  await motionContext.close();
  if (capture) await movie();
  if (!prototype) await constrainedNetwork();
  const unwanted = [...requests].filter((uri) => /\.(?:mp4|webm|m3u8)(?:[?#]|$)/i.test(uri));
  assert.deepEqual(unwanted, [], 'card previews must not download video files');
  assert.deepEqual(errors, []);
  const report = {
    layouts,
    catalogue,
    motion: samples,
    previewMediaRequests: unwanted.length,
    errors,
  };
  await writeFile(out + '/measurements.json', JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report));
} finally {
  await browser.close();
}
