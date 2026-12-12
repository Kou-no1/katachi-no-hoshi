import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';

const require = createRequire(process.env.PLAYWRIGHT_PACKAGE || import.meta.url);
const { chromium } = require('playwright');
const base = process.env.CHECK_URL || 'http://127.0.0.1:5271/';
const output = resolve(process.env.CHECK_OUTPUT || 'work/record-cards');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const errors = [];
const tile = 'el-missing-tiles', split = 'el-split-shape', solid = 'solids-section-rectangle';
const portalKey = 'katachi-planet:portal:v2';
const time = new Date(2026, 11, 4, 9).getTime();

function solved(id, seed, index) {
  return {
    key: 'card-visit-' + index, taskId: id, version: 1, seed, source: 'portal', eligible: true,
    level: 'basic', openedAt: time + index * 1000, updatedAt: time + index * 1000 + 500,
    checks: 1, firstAnswer: '2', lastAnswer: '2', firstCorrect: true, correct: true,
    supported: false, hintLevel: 0,
  };
}

// Two early tile visits, one star from a solid, then the latest square and tile examples.
const rows = [
  solved(tile, '0', 0), solved(tile, '1', 1),
  {
    ...solved(solid, '', 2), key: 'star:' + solid, source: 'completion', checks: 0, eligible: false,
    firstAnswer: null, lastAnswer: null, firstCorrect: null, correct: null,
  },
  solved(split, '3', 3), solved(tile, '4', 4),
];
const expectedHrefs = [
  '#task/el-missing-tiles?seed=4&view=check',
  '#task/el-split-shape?seed=3&view=check',
  '#task/solids-section-rectangle?view=check',
];

async function makePage(width, size, episodes, ruby) {
  const page = await browser.newPage({
    viewport: { width, height: width < 500 ? 844 : 960 }, locale: 'ja-JP',
    reducedMotion: 'reduce', hasTouch: width < 1024,
  });
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(({ key, episodes, size, ruby }) => {
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, JSON.stringify({ version: 2, migratedV1: true, epoch: 'cards', episodes }));
      localStorage.setItem('katachi-planet:text-size', size);
      localStorage.setItem('katachi-planet:ruby', ruby);
    }
  }, { key: portalKey, episodes, size, ruby });
  await page.goto(new URL('#records', base).href);
  await page.locator('.learner-growth').waitFor();
  return page;
}

async function check(width, size) {
  const page = await makePage(width, size, rows, 'on');
  try {
    const region = page.locator('.learner-growth');
    const cards = region.locator('.growth-card');
    assert.equal(await page.locator('html').getAttribute('data-text-size'), size);
    assert.deepEqual(await region.locator('dd').allTextContents(), ['3こ', '1こ']);
    assert.deepEqual(await cards.evaluateAll(els => els.map(el => el.getAttribute('href'))), expectedHrefs);
    assert.deepEqual(await cards.locator('.growth-earned').evaluateAll(items =>
      items.map(el => el.getAttribute('data-stamp-level'))), ['3', '1', '1']);
    assert.equal(await region.locator('.growth-stamp-key').count(), 1);
    await region.scrollIntoViewIfNeeded();
    await region.evaluate(el => Promise.all([...el.querySelectorAll('img')].map(img => img.decode())));
    const pictures = await cards.locator('.growth-picture').evaluateAll(els => els.map(el => el.innerHTML));
    assert.equal(new Set(pictures).size, 3, 'the tile, split square and solid have different artwork');
    const positions = await cards.evaluateAll(links => links.map(link => {
      const box = link.getBoundingClientRect();
      const media = [...link.querySelectorAll('.growth-picture svg,.growth-picture img')].map(m => m.getBoundingClientRect());
      return {
        width: box.width, height: box.height, x: box.x, y: box.y, right: box.right,
        illustrated: media.some(m => m.width >= 75 && m.height >= 48),
        fits: link.scrollWidth <= link.clientWidth + 1,
      };
    }));
    for (const box of positions) {
      assert.ok(box.illustrated, 'each activity has a recognisable illustration at ' + width);
      assert.ok(box.height >= 48 && box.width >= 48, 'the whole card is a touch target');
      assert.ok(box.fits && box.x >= -1 && box.right <= width + 1, 'no clipping at ' + width + '/' + size);
    }
    if (width === 320 && size === 'large') {
      const label = region.locator('dt').last();
      const lines = await label.evaluate(el => el.clientHeight / parseFloat(getComputedStyle(el).lineHeight));
      assert.ok(lines <= 2.2, 'the repeat count remains readable on a small phone with large text');
    }
    if (width === 1366) assert.ok(positions[0].y === positions[2].y, 'desktop cards share a row');
    await region.screenshot({ path: join(output, 'record-cards-' + width + '-' + size + '.png') });

    if (width === 1366 && size === 'standard') {
      const link = cards.first();
      await link.focus();
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      assert.ok(await link.evaluate(el => el.matches(':focus-visible')), 'card reachable by keyboard');
      assert.ok(await link.evaluate(el => {
        const style = getComputedStyle(el);
        return style.outlineStyle !== 'none' || style.boxShadow !== 'none';
      }), 'keyboard focus has a visible indicator');
      await page.keyboard.press('Enter');
      await page.locator('[data-number]').waitFor();
      assert.equal(new URL(page.url()).hash, expectedHrefs[0], 'keyboard replay restores the saved diagram');
      await page.goBack();
      await region.waitFor();
      await cards.nth(1).click();
      await page.locator('.el-controls').waitFor();
      assert.equal(new URL(page.url()).hash, expectedHrefs[1], 'pointer replay restores the square diagram');
      await page.goBack();
      await region.waitFor();
      await cards.nth(2).click();
      await page.waitForURL(url => url.hash.split('?')[0] === '#task/' + solid);
    }
  } finally {
    await page.close();
  }
}

async function checkDailyReturn() {
  const page = await makePage(390, 'standard', rows, 'off');
  try {
    await page.evaluate(() => {
      const date = new Date();
      localStorage.setItem('katachi-planet:daily:v1', JSON.stringify({
        version: 1, day: Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000,
        steps: [
          { id: 'el-missing-tiles', seed: '4', role: 'basic', status: 'done' },
          { id: 'tile-gap', seed: '', role: 'movie', status: 'opened', startedAt: date.getTime() },
        ],
      }));
    });
    await page.reload();
    const region = page.locator('.learner-growth');
    assert.equal(await region.locator('.growth-card').first().getAttribute('href'), expectedHrefs[0]);
    await region.locator('a[href="#daily/start"]').click();
    await page.waitForURL(url => url.hash === '#movie/tile-gap?daily=1');
    await page.locator('[data-film="play"]').waitFor();
    await page.goto(new URL('#home', base).href);
    const recent = page.locator('.home-growth-latest');
    await recent.first().waitFor();
    assert.deepEqual(await recent.evaluateAll(cards => cards.map(card => card.getAttribute('href'))), expectedHrefs.slice(0, 1));
  } finally {
    await page.close();
  }
}

async function checkObservatoryReplay() {
  const page = await makePage(390, 'standard', [solved('obs-quarter', '3', 0)], 'off');
  try {
    const card = page.locator('.growth-card');
    await card.click();
    await page.waitForURL(url => url.hash === '#observatory?seed=3');
    const sky = page.frameLocator('iframe.astro-frame');
    await sky.locator('[data-go="undo"]').waitFor();
    assert.equal(await sky.locator('#view').evaluate(() =>
      JSON.parse(sessionStorage.getItem('katachi-observatory:v1:sessionportal')).current.index
    ), 3, 'the observatory opens the recorded constellation');
  } finally {
    await page.close();
  }
}

async function checkAreaReplay() {
  const id = 'hirosa-kotori';
  const seed = '2718281828';
  const page = await makePage(390, 'standard', [solved(id, seed, 0)], 'off');
  try {
    await page.locator('.growth-card').click();
    await page.locator('.hirosa-board').waitFor();
    const url = new URLSearchParams(new URL(page.url()).hash.split('?')[1]);
    assert.equal(url.get('seed'), seed);
    await page.waitForFunction(({ id, seed, portalKey }) => Object.keys(localStorage)
      .filter(key => key.startsWith(portalKey + ':cards:'))
      .some(key => {
        const attempt = JSON.parse(localStorage.getItem(key));
        return attempt.taskId === id && attempt.seed === seed && attempt.checks === 0;
      }), { id, seed, portalKey });
  } finally {
    await page.close();
  }
}

try {
  await mkdir(output, { recursive: true });
  const blank = await makePage(390, 'standard', [], 'off');
  const empty = blank.locator('.learner-growth');
  assert.deepEqual(await empty.locator('dd').allTextContents(), ['0こ', '0こ']);
  assert.equal(await empty.locator('a[href^="#task/"]').count(), 0);
  await empty.screenshot({ path: join(output, 'record-cards-empty.png') });
  await blank.close();
  for (const width of [320, 390, 768, 1366]) {
    for (const size of ['standard', 'large']) await check(width, size);
  }
  await checkDailyReturn();
  await checkObservatoryReplay();
  await checkAreaReplay();
  assert.deepEqual(errors, [], 'no application exceptions');
  console.log('Passed: empty and earned records, three illustrated activities, exact saved diagrams, keyboard and touch targets, four widths and two text sizes.');
} finally {
  await browser.close();
}
