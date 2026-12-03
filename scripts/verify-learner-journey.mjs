import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';

const require = createRequire(process.env.PLAYWRIGHT_PACKAGE || import.meta.url);
const { chromium } = require('playwright');
const base = process.env.CHECK_URL || 'http://127.0.0.1:5271/';
const output = resolve(process.env.CHECK_OUTPUT || 'work/learner-journey');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const failures = [];

async function openPage(width) {
  const page = await browser.newPage({
    viewport: { width, height: width < 500 ? 844 : 900 },
    hasTouch: width < 1024,
    reducedMotion: 'reduce',
    locale: 'ja-JP',
  });
  page.on('pageerror', (e) => failures.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) failures.push(r.status() + ' ' + r.url());
  });
  return page;
}
const goto = (page, hash) => page.goto(new URL('#' + hash, base).href);
const shot = (page, name) => page.screenshot({ path: join(output, name + '.png') });
const notice = '.clear-notice:not([hidden])';
const pause = '[data-clear-pause]';
const next = '[data-clear-next]';
async function setNumber(page, answer) {
  await page.locator('[data-number]').fill(String(answer));
  await page.locator('[data-act="submit"]').click();
}
async function checkCounts(page, expected) {
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('katachi-planet:daily:v1')));
  assert.deepEqual(
    saved.steps.map((s) => s.status),
    expected
  );
}

async function dailyJourney() {
  const p = await openPage(390);
  // A valid saved day containing two distinct diagrams from the same family.
  // All answers and all earned progress below come from the ordinary controls.
  await p.addInitScript(() => {
    if (localStorage.getItem('katachi-planet:daily:v1')) return;
    const day = new Date();
    const ids = ['el-missing-tiles', 'el-missing-tiles', 'el-split-shape'];
    localStorage.setItem(
      'katachi-planet:daily:v1',
      JSON.stringify({
        version: 1,
        day: Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 86400000,
        steps: ids.map((id, i) => ({
          id,
          seed: i === 1 ? '1' : '0',
          role: i === 0 ? 'basic' : 'check',
          status: 'ready',
        })),
      })
    );
  });
  await goto(p, 'home');
  await p.locator('.mission-link[href="#daily/start"]').waitFor();
  await shot(p, 'home-390');
  await p.locator('.mission-link').click();
  await p.locator('[data-number]').waitFor();
  await checkCounts(p, ['opened', 'ready', 'ready']);
  await setNumber(p, 9);
  assert.equal(await p.locator(notice).count(), 0, 'wrong answer must leave the child in the activity');
  await checkCounts(p, ['opened', 'ready', 'ready']);
  await setNumber(p, 1);
  await p.locator(notice).waitFor();
  assert.match(await p.locator('#clear-title').innerText(), /クリア/);
  await checkCounts(p, ['done', 'ready', 'ready']);
  await shot(p, 'clear-390');
  const whitespace = await p.evaluate(() => {
    for (let y = 80; y < innerHeight; y += 4) {
      for (let x = 5; x < innerWidth - 5; x += 4) {
        const el = document.elementFromPoint(x, y);
        if (el?.matches('#lab-content,.el-page,.el-play,.el-controls,.el-links')) return { x, y };
      }
    }
    return null;
  });
  assert.ok(whitespace, 'there should be non-interactive space beside the question');
  await p.touchscreen.tap(whitespace.x, whitespace.y);
  assert.equal(
    await p.locator(notice).isVisible(),
    true,
    'tapping a margin keeps the next challenge scheduled'
  );
  await p.waitForURL((u) => u.hash.includes('el-missing-tiles') && u.hash.includes('seed=1'), {
    timeout: 20000,
  });
  await p.locator('[data-number]').waitFor();
  assert(p.url().includes('daily=1'), 'automatic advance stays inside the day');
  await checkCounts(p, ['done', 'opened', 'ready']);
  await setNumber(p, 2);
  await p.locator(notice).waitFor();
  await p.locator(pause).click();
  const pausedUrl = p.url();
  await p.waitForTimeout(8500);
  assert.equal(p.url(), pausedUrl, 'the child can keep reading after pausing');
  await p.locator(next).click();
  await p.locator('.el-controls [data-choice="C"]').click();
  await p.locator('[data-act="submit"]').click();
  await p.locator(notice).waitFor();
  await checkCounts(p, ['done', 'done', 'done']);
  assert.equal(await p.locator(pause).isVisible(), false, 'last activity offers the daily results');
  await p.locator(next).click();
  await p.locator('.daily-now h2').waitFor();
  assert.equal(new URL(p.url()).hash, '#daily');
  await goto(p, 'records');
  const records = p.locator('.learner-growth');
  assert.deepEqual(await records.locator('dd').allTextContents(), ['2こ', '1こ']);
  await records.locator('a[href*="el-missing-tiles"][href*="seed=1"]').waitFor();
  await shot(p, 'growth-390');
  await p.close();
}

async function standalone() {
  const p = await openPage(768);
  await goto(p, 'task/el-rectangle-area?seed=0&view=check');
  await setNumber(p, 6);
  await p.locator(notice).waitFor();
  await shot(p, 'clear-768');
  await p.locator(next).click();
  await p.waitForURL((u) => u.hash.includes('el-rectangle-area') && u.hash.includes('seed=1'));
  assert(!p.url().includes('daily=1'));
  await setNumber(p, 8);
  await p.locator(notice).waitFor();
  await p.goBack();
  await p.locator('[data-number]').waitFor();
  const returned = p.url();
  assert.equal(await p.locator(notice).count(), 0);
  await p.waitForTimeout(8500);
  assert.equal(p.url(), returned, 'the old timer must not navigate after Back');
  await p.close();
}

async function mixed() {
  const p = await openPage(1366);
  // Deterministically draw the first catalog exercise and its first diagram.
  await p.addInitScript(() => {
    Math.random = () => 0;
  });
  await goto(p, 'mixed/elementary');
  await p.locator('[data-start]').click();
  const field = p.locator('[data-mixed-task="el-split-shape"]');
  await field.locator('label').filter({ hasText: 'C' }).locator('input').check();
  await field.locator('button[type="submit"]').click();
  await p.locator(notice).waitFor();
  await p.locator(next).click();
  await p.waitForFunction(
    () => document.querySelector('[data-mixed-task]')?.dataset.mixedTask !== 'el-split-shape'
  );
  assert.equal(new URL(p.url()).hash, '#mixed/elementary');
  assert.equal(await p.locator('[data-mixed-task] form').count(), 1);
  await p.close();
}

try {
  await mkdir(output, { recursive: true });
  await dailyJourney();
  await standalone();
  await mixed();
  assert.deepEqual(failures, []);
  console.log(
    'Passed: daily start, incorrect response, automatic and manual advance, pause, final summary, repeated family, saved growth, standalone variants, Back and mixed practice.'
  );
} finally {
  await browser.close();
}
