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

async function tileWorksheetRoundTrip(page, useHeader, daily) {
  await page.locator('[data-number]').waitFor();
  const [path, query] = new URL(page.url()).hash.split('?');
  assert.equal(path, '#task/el-missing-tiles');
  const seed = new URLSearchParams(query).get('seed');
  assert.ok(seed && seed !== '0', 'use a non-default diagram to detect a lost seed');
  await page.locator('.el-links a[href^="#print/"]').click();
  await page.locator('.el-paper').waitFor();
  const link = page.locator((useHeader ? '#backlinks' : '.el-paper-controls') + ' a[href^="#task/"]');
  await link.click();
  await page.locator('[data-number]').waitFor();
  const [returned, params] = new URL(page.url()).hash.split('?');
  assert.equal(returned, path);
  assert.equal(new URLSearchParams(params).get('seed'), seed, 'return from the worksheet to the original diagram');
  assert.equal(new URLSearchParams(params).has('daily'), daily, 'return with the original daily or standalone context');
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
  await p.waitForURL((u) => u.hash.includes('el-split-shape') && u.hash.includes('seed=0'), {
    timeout: 20000,
  });
  assert(p.url().includes('daily=1'), 'automatic advance stays inside the day');
  await p.locator('.el-controls [data-choice="C"]').waitFor();
  await checkCounts(p, ['done', 'opened', 'ready']);
  await p.locator('.el-controls [data-choice="C"]').click();
  await p.locator('[data-act="submit"]').click();
  await p.locator(notice).waitFor();
  await p.locator(pause).click();
  const pausedUrl = p.url();
  await p.waitForTimeout(8500);
  assert.equal(p.url(), pausedUrl, 'the child can keep reading after pausing');
  await p.locator(next).click();
  await p.waitForURL((u) => u.hash.includes('el-missing-tiles') && u.hash.includes('seed=1') && u.hash.includes('daily=1'));
  await checkCounts(p, ['done', 'done', 'opened']);
  await setNumber(p, 2);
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
  await goto(p, 'home');
  await p.locator('.atlas-resume a').first().click();
  await p.locator('[data-number]').waitFor();
  assert.equal(new URL(p.url()).hash, new URL(returned).hash, 'standalone resume keeps its own diagram');
  await goto(p, 'task/el-missing-tiles?seed=3&view=check');
  await tileWorksheetRoundTrip(p, true, false);
  await tileWorksheetRoundTrip(p, false, false);
  await p.close();
}

// Recreate the reported day using the real planner, without preloading a plan
// or writing any learning records. Only the date and playback clock are controlled.
async function generatedMission(watchFilm) {
  const p = await openPage(watchFilm ? 1024 : 390);
  await p.clock.install({ time: new Date(2026, 11, 4, 12) });
  await goto(p, 'home');
  await p.locator('.mission-link').click();
  await p.locator('.el-controls [data-choice="B"]').waitFor();
  const original = new URL(p.url()).hash;
  assert.match(original, /el-split-shape.*seed=3.*daily=1/);
  if (!watchFilm) {
    await goto(p, 'home');
    await p.reload();
    await p.locator('.atlas-resume a').first().click();
    await p.locator('.el-controls [data-choice="B"]').waitFor();
    assert.equal(new URL(p.url()).hash, original, 'resuming at home keeps the daily exercise and seed');
  }
  await p.locator('.el-controls [data-choice="B"]').click();
  await p.locator('[data-act="submit"]').click();
  await p.locator(next).click();
  await tileWorksheetRoundTrip(p, watchFilm, true);
  await checkCounts(p, ['done', 'opened', 'ready', 'ready', 'ready']);
  if (!watchFilm) {
    const dailyTile = new URL(p.url()).hash;
    await goto(p, 'task/el-missing-tiles?seed=1&view=check');
    await p.locator('#backlinks a[href="#daily/start"]').click();
    await p.locator('[data-number]').waitFor();
    assert.equal(new URL(p.url()).hash, dailyTile, 'the child can return to an interrupted daily tile problem');
  }
  await setNumber(p, 2);
  await p.locator(next).click();
  await p.locator('.film').waitFor();
  assert.match(new URL(p.url()).hash, /movie\/tile-gap\?daily=1/);
  await checkCounts(p, ['done', 'done', 'opened', 'ready', 'ready']);
  const movieExit = p.locator('[data-film="daily-exit"]');
  assert.equal(await movieExit.isVisible(), true, 'the primary movie action belongs to the mission');

  if (watchFilm) {
    const play = p.locator('[data-film="play"]');
    const seek = p.locator('[data-seek]');
    const duration = Number(await seek.getAttribute('max'));
    await play.click();
    // The first pause invites the learner to predict before watching the rest.
    await p.clock.runFor(duration * 1000);
    const predictedAt = Number(await seek.inputValue());
    assert.ok(predictedAt > 0 && predictedAt < duration);
    await play.click();
    await p.clock.runFor((duration - predictedAt) * 1000 + 250);
    await p.locator(notice).waitFor();
    await checkCounts(p, ['done', 'done', 'done', 'ready', 'ready']);
    await p.locator(next).click();
  } else {
    await movieExit.click();
  }
  const filmStatus = watchFilm ? 'done' : 'skipped';
  for (const [index, id] of ['preschool-P01-03', 'preschool-P01-04'].entries()) {
    await p.waitForURL(url => {
      const [path, query] = url.hash.split('?');
      return path === '#task/' + id && new URLSearchParams(query).get('daily') === '1';
    });
    const choice = p.locator('[data-play="choice"][data-value="0"]');
    await choice.waitFor();
    await checkCounts(p, ['done', 'done', filmStatus, index ? 'done' : 'opened', index ? 'opened' : 'ready']);
    const unrelatedNext = p.locator('[data-play="next"]:visible:enabled');
    assert.equal(await unrelatedNext.count(), 0, 'an unanswered daily exercise cannot open a standalone problem');
    const dailyNext = p.locator('.pre-result [data-journey-next]');
    assert.equal(await dailyNext.isVisible(), false, 'solve the question before continuing');
    await choice.click();
    await p.locator('[data-play="check"]').click();
    if (!watchFilm && index === 0) {
      await p.locator(notice).waitFor();
      await p.keyboard.press('Escape');
      await p.locator(notice).waitFor({ state: 'hidden' });
      await dailyNext.click();
    } else {
      await p.locator(next).click();
    }
  }
  await p.locator('.daily-now h2').waitFor();
  assert.equal(new URL(p.url()).hash, '#daily');
  await checkCounts(p, ['done', 'done', filmStatus, 'done', 'done']);
  assert.match(await p.locator('.daily-now h2').innerText(), watchFilm ? /ぜんぶクリア/ : /ここまで/);
  await p.close();
}

async function repeatDailyLesson() {
  const p = await openPage(768);
  const ids = ['lesson-E11-03', 'lesson-P08-01'];
  await p.addInitScript((ids) => {
    if (localStorage.getItem('katachi-planet:daily:v1')) return;
    const date = new Date();
    localStorage.setItem('katachi-planet:daily:v1', JSON.stringify({
      version: 1,
      day: Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000,
      steps: ids.map(id => ({ id, seed: '', role: 'check', status: 'ready' })),
    }));
  }, ids);
  const answer = async (name) => {
    await p.getByRole('button', { name, exact: true }).click();
    await p.locator('[data-ls="check"]').click();
    await p.locator(notice).waitFor();
  };
  await goto(p, 'daily/start');
  await answer('いいえ');
  const first = new URL(p.url()).hash;
  await p.locator('[data-ls="practice"]').click();
  await p.locator('[data-ls="test"]').waitFor();
  assert.equal(new URL(p.url()).hash, first, 'practising the same lesson preserves its daily address');
  assert.equal(await p.locator(notice).count(), 0, 'the previous result does not interrupt practice');
  await p.locator('[data-ls="test"]').click();
  await answer('いいえ');
  await checkCounts(p, ['done', 'ready']);
  await p.keyboard.press('Escape');
  await p.locator('[data-journey-next]').click();
  await p.waitForURL(u => u.hash.includes(ids[1]) && u.hash.includes('daily=1'));
  await answer('E');
  await p.keyboard.press('Escape');
  await p.locator('[data-journey-next]').click();
  await p.locator('.daily-now h2').waitFor();
  assert.equal(new URL(p.url()).hash, '#daily');
  await checkCounts(p, ['done', 'done']);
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
  await generatedMission(false);
  await generatedMission(true);
  await repeatDailyLesson();
  await mixed();
  assert.deepEqual(failures, []);
  console.log(
    'Passed: daily start, incorrect response, automatic and manual advance, pause, final summary, repeated family, saved growth, standalone and daily resume, generated daily missions with a deferred or fully watched film, Back and mixed practice.'
  );
} finally {
  await browser.close();
}
