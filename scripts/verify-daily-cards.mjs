import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const require = createRequire(process.env.PLAYWRIGHT_PACKAGE || import.meta.url);
const { chromium } = require('playwright');
const base = process.env.CHECK_URL || 'http://127.0.0.1:5272/';
const output = resolve(process.env.CHECK_OUTPUT || 'work/daily-cards');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const errors = [];
const dailyKey = 'katachi-planet:daily:v1';
const movieKey = 'katachi-planet:movie-history:v1';
const tileHref = '#task/el-missing-tiles?seed=4&view=check&daily=1';
const splitHref = '#task/el-split-shape?seed=3&view=check';
const movieHref = '#movie/tile-gap?daily=1';
const steps = [
  { id: 'el-split-shape', seed: '3', role: 'basic', status: 'done' },
  { id: 'el-missing-tiles', seed: '4', role: 'basic', status: 'opened' },
  { id: 'tile-gap', seed: '', role: 'movie', status: 'ready' },
  { id: 'preschool-P01-03', seed: '', role: 'check', status: 'skipped' },
  { id: 'preschool-P01-04', seed: '', role: 'check', status: 'ready' },
];
const card = (page, state) => page.locator('.daily-card[data-daily-state="' + state + '"]');
const link = (page, state) => card(page, state).locator('.daily-card-link');
const progress = page => page.locator('.daily-page progress');

async function checkHeadingFocus(page, selector = '.daily-heading h1') {
  const heading = page.locator(selector);
  await heading.waitFor();
  assert.ok(await heading.evaluate(el => el === document.activeElement), 'navigation puts focus on the new heading');
}

async function makePage(width, size = 'standard', plan = steps) {
  const page = await browser.newPage({
    viewport: { width, height: width < 500 ? 844 : 900 },
    hasTouch: width < 1024,
    reducedMotion: 'reduce',
    locale: 'ja-JP',
    timezoneId: 'Asia/Tokyo',
  });
  page.setDefaultTimeout(12000);
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(({ dailyKey, plan, size }) => {
    if (localStorage.getItem(dailyKey)) return;
    const now = new Date();
    const day = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
    localStorage.setItem(dailyKey, JSON.stringify({
      version: 1,
      day,
      steps: plan.map(step => step.status === 'opened'
        ? { ...step, startedAt: now.getTime() - 120000 }
        : step),
    }));
    localStorage.setItem('katachi-planet:auto-advance:v1', 'off');
    localStorage.setItem('katachi-planet:text-size', size);
    localStorage.setItem('katachi-planet:ruby', 'on');
  }, { dailyKey, plan, size });
  await page.goto(new URL('#daily', base).href, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.locator('.daily-card').first().waitFor();
  return page;
}

async function savedSteps(page) {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key)).steps, dailyKey);
}

async function checkPlan(page, expected) {
  const observed = await savedSteps(page);
  assert.deepEqual(
    Object.fromEntries(observed.map(({ id, seed, role, status }) => [id, { seed, role, status }])),
    Object.fromEntries(steps.map(({ id, seed, role }, i) => [id, { seed, role, status: expected[i] }])),
    'layout changes and actions preserve every lesson, role, seed and real completion',
  );
}

async function checkLayout(width, size = 'standard') {
  const page = await makePage(width, size);
  try {
    const stage = page.locator('.daily-page');
    assert.equal(await page.locator('html').getAttribute('data-text-size'), size);
    assert.equal(await stage.locator('.daily-card').count(), steps.length, 'all saved activities are shown');
    const states = {
      current: /いま/,
      next: /つぎ/,
      later: /この あと/,
      done: /クリア/,
      skipped: /あとで|おやすみ|おいとく|とばした/,
    };
    for (const [state, label] of Object.entries(states)) {
      assert.equal(await card(page, state).count(), 1, state + ' has a visible card');
      const badge = card(page, state).locator('.daily-state');
      assert.ok(await badge.isVisible(), state + ' is not hidden behind a filter');
      assert.match(await badge.innerText(), label);
    }
    assert.equal(await card(page, 'current').getAttribute('aria-current'), 'step');
    assert.equal(await stage.locator('[aria-current="step"]').count(), 1);
    assert.equal(await link(page, 'current').getAttribute('href'), tileHref);
    assert.equal(await link(page, 'next').getAttribute('href'), movieHref);
    assert.equal(await link(page, 'done').getAttribute('href'), splitHref);
    assert.ok(await link(page, 'current').evaluate(el => el.getBoundingClientRect().top < innerHeight),
      'the primary action is visible when the overview opens');
    assert.deepEqual(await progress(page).evaluate(element => [element.value, element.max]), [1, 5]);
    await checkPlan(page, ['done', 'opened', 'ready', 'skipped', 'ready']);

    await stage.evaluate(el => Promise.all(
      [...el.querySelectorAll('.daily-illustration img')].map(img => img.decode())
    ));
    const movie = card(page, 'next').locator('.daily-illustration img');
    assert.match(await movie.getAttribute('src'), /movie-thumbs\/tile-gap\./);
    assert.equal(await stage.locator('video').count(), 0, 'the overview renders static movie art');
    const illustrations = await stage.locator('.daily-illustration').evaluateAll(
      elements => elements.map(element => element.innerHTML)
    );
    assert.equal(new Set(illustrations).size, steps.length, 'different lessons remain recognisable from their pictures');
    assert.ok(await stage.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'overview has no horizontal overflow');
    const sizes = await stage.locator('.daily-card').evaluateAll(cards => cards.map(element => {
      const box = element.getBoundingClientRect();
      const illustration = element.querySelector('.daily-illustration :is(svg,img)').getBoundingClientRect();
      return {
        state: element.dataset.dailyState, top: box.top, left: box.left, right: box.right,
        artWidth: illustration.width, artHeight: illustration.height,
      };
    }));
    const currentTop = sizes.find(box => box.state === 'current').top;
    for (const box of sizes) {
      assert.ok(box.top >= currentTop - 1, 'the next action is visible before the other tasks');
      assert.ok(box.left >= -1 && box.right <= width + 1, 'cards stay within the viewport');
      assert.ok(box.artWidth >= 56 && box.artHeight >= 40, 'task illustration stays visible');
    }
    for (const control of await stage.locator('.daily-card :is(a,button):visible').all()) {
      const area = await control.boundingBox();
      assert.ok(area.width >= 44 && area.height >= 44, 'card actions have touch-size targets');
    }

    await stage.screenshot({ path: join(output, 'daily-cards-' + width + '-' + size + '.png') });
  } finally {
    await page.close();
  }
}

async function checkNavigation() {
  const page = await makePage(390);
  try {
    await page.goto(new URL('#home', base).href);
    await page.locator('.mission-overview').click();
    await page.waitForURL(url => url.hash === '#daily');
    await checkHeadingFocus(page);

    const skip = card(page, 'current').locator('[data-skip]');
    await skip.focus();
    await page.keyboard.press('Enter');
    assert.equal(await link(page, 'current').getAttribute('href'), movieHref);
    assert.ok(await page.locator('.daily-page').evaluate(el => el.contains(document.activeElement)));
    await checkPlan(page, ['done', 'skipped', 'ready', 'skipped', 'ready']);

    await page.locator('.daily-card [data-again="1"]').click();
    const current = link(page, 'current');
    assert.equal(await current.getAttribute('href'), tileHref);
    await current.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    assert.ok(await current.evaluate(el => el.matches(':focus-visible') &&
      (getComputedStyle(el).outlineStyle !== 'none' || getComputedStyle(el).boxShadow !== 'none')));
    await page.keyboard.press('Enter');
    await page.waitForURL(url => url.hash === tileHref);
    const answer = page.locator('[data-number]');
    const submit = page.locator('[data-act="submit"]');
    await answer.fill('7');
    await submit.click();
    await checkPlan(page, ['done', 'opened', 'ready', 'skipped', 'ready']);
    await answer.fill('4');
    await submit.click();
    await page.locator('[data-clear-next]:visible').waitFor();
    await checkPlan(page, ['done', 'done', 'ready', 'skipped', 'ready']);
    const back = page.locator('#backlinks .back-to-daily');
    assert.equal(await back.getAttribute('href'), '#daily');
    assert.equal(await page.locator('#backlinks a').first().getAttribute('href'), '#daily');
    await back.click();
    await checkHeadingFocus(page);
    await page.locator('.daily-card').first().waitFor();
    assert.equal(await link(page, 'current').getAttribute('href'), movieHref);
    assert.equal(await card(page, 'done').count(), 2);
    assert.deepEqual(await progress(page).evaluate(el => [el.value, el.max]), [2, 5]);

    await link(page, 'current').tap();
    await page.waitForURL(url => url.hash === movieHref);
    const defer = page.locator('[data-film="daily-exit"]');
    await defer.waitFor();
    await page.locator('#backlinks .back-to-daily').click();
    await checkHeadingFocus(page);
    await page.locator('.daily-card').first().waitFor();
    await checkPlan(page, ['done', 'done', 'opened', 'skipped', 'ready']);
    assert.equal(await page.evaluate(key => localStorage.getItem(key), movieKey), null,
      'opening a movie card never records the film as watched');
  } finally {
    await page.close();
  }
}

async function checkFinished() {
  const page = await makePage(390, 'standard', steps.map(step => ({ ...step, status: 'done' })));
  try {
    assert.match(await page.locator('.daily-now h2').innerText(), /ぜんぶクリア/);
    await checkHeadingFocus(page, '.daily-now h2');
    assert.equal(await card(page, 'done').count(), steps.length);
    assert.equal(await card(page, 'current').count(), 0);
    assert.deepEqual(await progress(page).evaluate(el => [el.value, el.max]), [5, 5]);
    await page.locator('.daily-page').screenshot({ path: join(output, 'daily-cards-finished.png') });

    const replay = card(page, 'done').locator('a[href="' + splitHref + '"]');
    await replay.click();
    await page.waitForURL(url => url.hash === splitHref);
    await page.locator('.el-controls').waitFor();
    await checkPlan(page, ['done', 'done', 'done', 'done', 'done']);
  } finally {
    await page.close();
  }
}

try {
  await mkdir(output, { recursive: true });
  for (const width of [320, 390, 768, 1366]) await checkLayout(width);
  await checkLayout(320, 'large');
  await checkNavigation();
  await checkFinished();
  assert.deepEqual(errors, [], 'no application exceptions');
  console.log('Passed: illustrated daily cards, statuses, touch and keyboard controls, exact seed, truthful progress and finished-day replay.');
} finally {
  await browser.close();
}
