import { legacyDaily } from './legacy-daily.mjs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(process.env.PLAYWRIGHT_PACKAGE || import.meta.url);
const { chromium } = require('playwright');
const base = process.env.CHECK_URL || 'http://127.0.0.1:5272/';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const errors = [];
const planKey = 'katachi-planet:daily:v1';
const visibleClear = '.clear-notice:not([hidden])';
const meter = '.daily-meter';
const date = new Date('2026-12-04T12:00:00+09:00');

async function open(hash, storageState = undefined, width = 390) {
  const page = await browser.newPage({
    viewport: { width, height: width === 390 ? 844 : 1024 },
    hasTouch: true, isMobile: true, locale: 'ja-JP', timezoneId: 'Asia/Tokyo', storageState,
  });
  page.on('pageerror', error => errors.push(error.message));
  await page.clock.setFixedTime(date);
  await page.addInitScript(() => localStorage.setItem('katachi-planet:auto-advance:v1', 'off'));
  await page.goto(new URL(hash, base).href);
  return page;
}

async function reopen(page, hash, width = 390) {
  const storage = await page.context().storageState();
  await page.close();
  return open(hash, storage, width);
}

async function status(page, id) {
  return page.evaluate(({ key, id }) =>
    JSON.parse(localStorage.getItem(key)).steps.find(step => step.id === id).status, { key: planKey, id });
}

async function current(page, id) {
  const link = page.locator('.daily-card[data-daily-state="current"] .daily-card-link');
  await link.waitFor();
  assert.match(await link.getAttribute('href'), new RegExp(id));
  await link.tap();
}

async function resume(page, id, selector) {
  const width = page.viewportSize().width;
  const address = new URL(page.url()).hash;
  assert.ok(address.includes(id));
  const restarted = await reopen(page, '#home', width);
  assert.equal(await restarted.locator('.mission-overview').innerText(), 'ぜんぶの おだいを みる');
  const length = await restarted.evaluate(key => JSON.parse(localStorage.getItem(key)).steps.length, planKey);
  if (length === 3) assert.match(await restarted.locator('.mission-link').innerText(), /つづきから/);
  await restarted.locator('.mission-link[href="#daily/start"]').tap();
  await restarted.locator(selector).waitFor();
  assert.equal(new URL(restarted.url()).hash, address);
  assert.equal(await status(restarted, id), 'opened');
  assert.equal(await restarted.locator(visibleClear).count(), 0, 'restoring an answer does not grade it');
  return restarted;
}

async function daily(legacy) {
  const square = 'el-split-shape', tiles = 'el-missing-tiles', triangle = 'preschool-P01-03';
  const storage = legacy ? { origins: [{ origin: new URL(base).origin,
    localStorage: [{ name: planKey, value: JSON.stringify(legacyDaily) }] }], cookies: [] } : undefined;
  let page = await open('#daily', storage);
  if (!legacy) {
    const plan = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), planKey);
    assert.deepEqual(plan.steps.map(s => s.role), ['basic', 'check', 'check']);
    assert.match(await page.locator('.daily-heading h1').innerText(), /^きょうの おだい$/);
  }
  const squareChoice = '.el-controls [data-choice="B"]';
  await current(page, square);
  await page.locator(squareChoice).tap();
  page = await resume(page, square, squareChoice);
  assert.equal(await page.locator(squareChoice).getAttribute('aria-pressed'), 'true');
  await page.locator('[data-act="submit"]').tap();
  await page.locator('[data-clear-next]').tap();
  await page.locator('[data-number]').fill('2');
  page = await resume(page, tiles, '[data-number]');
  assert.equal(await page.locator('[data-number]').inputValue(), '2');
  await page.locator('[data-act="submit"]').tap();
  await page.locator('[data-clear-next]').tap();
  if (legacy) await page.locator('[data-film="daily-exit"]').tap();
  const triangleChoice = '[data-play="choice"][data-value="0"]';
  await page.locator(triangleChoice).tap();
  page = await resume(page, triangle, triangleChoice);
  assert.equal(await page.locator(triangleChoice).getAttribute('aria-pressed'), 'true');
  await page.locator('[data-play="check"]').tap();
  await page.locator(visibleClear).waitFor();
  assert.deepEqual(await Promise.all([square, tiles, triangle].map(id => status(page, id))),
    ['done', 'done', 'done']);
  await page.locator('.back-to-daily').tap();
  assert.equal(await page.locator(meter).evaluate(element => element.value), 3);
  if (!legacy) {
    assert.equal(await page.locator('.daily-now h2').innerText(), 'きょうの 3こ、おしまい！');
    assert.deepEqual(await page.locator('.daily-finish a').evaluateAll(links => links.map(a => a.hash)), ['#home', '#lessons', '#index']);
    assert.deepEqual(await page.locator('.daily-finish a').allInnerTexts(), ['ホームへ', 'どうがを みる', 'すきな おだいを えらぶ']);
    await page.locator('.daily-finish a[href="#lessons"]').tap();
    await page.waitForURL(url => url.hash === '#lessons');
  }
  await page.close();
}

async function standalone() {
  const address = '#task/el-missing-tiles?seed=4&view=check';
  const number = '[data-number]';
  let page = await open(address, undefined, 768);
  await page.locator(number).fill('４');
  await page.locator('.el-links a[href^="#print/"]').tap();
  await page.locator('.el-paper-controls a[href^="#task/"]').tap();
  assert.equal(await page.locator(number).inputValue(), '４');
  page = await reopen(page, address, 768);
  assert.equal(await page.locator(number).inputValue(), '４');
  await page.goto(new URL('#task/el-missing-tiles?seed=5&view=check', base).href);
  assert.equal(await page.locator(number).inputValue(), '');
  await page.goto(new URL(address, base).href);
  assert.equal(await page.locator(number).inputValue(), '４');
  await page.locator('[data-act="submit"]').tap();
  await page.locator(visibleClear).waitFor();
  page = await reopen(page, address, 768);
  assert.equal(await page.locator(number).inputValue(), '', 'a completed draft cannot reappear');
  await page.close();
}

try {
  await daily(true);
  await daily(false);
  await standalone();
  assert.deepEqual(errors, [], 'no application exceptions');
  console.log('Passed: close and reopen with daily selections and numeric answers, then grade manually; print round trip, seed isolation and cleared answers.');
} finally {
  await browser.close();
}
