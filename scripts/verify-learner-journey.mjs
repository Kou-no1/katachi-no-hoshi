import { legacyDaily } from './legacy-daily.mjs';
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

async function openPage(width, options = {}) {
  const page = await browser.newPage({
    viewport: { width, height: width < 500 ? 844 : 900 },
    hasTouch: width < 1024,
    reducedMotion: 'reduce',
    locale: 'ja-JP',
    timezoneId: 'Asia/Tokyo',
    ...options,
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
const dailyMovie = '#movie/tile-gap?daily=1';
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
  await p.addInitScript(() => localStorage.setItem('katachi-planet:auto-advance:v1', 'on'));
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
  await p.addInitScript(() => localStorage.setItem('katachi-planet:auto-advance:v1', 'on'));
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

async function reopenOnHome(page, width, height) {
  const storageState = await page.context().storageState();
  const time = await page.evaluate(() => Date.now());
  await page.close();
  const reopened = await openPage(width, { viewport: { width, height }, isMobile: true, storageState });
  await reopened.clock.install({ time: new Date(time + 1000) });
  await goto(reopened, 'home');
  return reopened;
}

async function watchDailyMovie(page) {
  const play = page.locator('[data-film="play"]');
  const seek = page.locator('[data-seek]');
  const duration = Number(await seek.getAttribute('max'));
  await play.tap();
  // Playback pauses at the prediction, then continues only on the learner's action.
  await page.clock.runFor(duration * 1000);
  const predictedAt = Number(await seek.inputValue());
  assert.ok(predictedAt > 0 && predictedAt < duration);
  assert.match(await play.innerText(), /つづきを/);
  await play.tap();
  await page.clock.runFor((duration - predictedAt) * 1000 + 250);
  await page.locator(notice).waitFor();
}

// Generate an ordinary learner's plan using a fixed local date.
async function rollover() {
  const p = await openPage(390);
  const key = 'katachi-planet:daily:v1';
  const time = Date.parse('2026-12-04T12:00:00+09:00');
  await p.clock.setFixedTime(time);
  await goto(p, 'home');
  await p.locator('.mission-link').waitFor();
  const seven = structuredClone(legacyDaily);
  seven.steps.unshift(
    { role: 'related', id: 'el-rectangle-area', seed: '1', status: 'done', startedAt: time },
    { role: 'retry', id: 'el-rectangle-area', seed: '0', status: 'done', startedAt: time }
  );
  for (const step of seven.steps.slice(2, -1)) Object.assign(step, { status: 'done', startedAt: time });
  await p.evaluate(([key, plan]) => localStorage.setItem(key, JSON.stringify(plan)), [key, seven]);
  await goto(p, 'daily');
  await p.locator('.daily-current a').waitFor();
  assert.deepEqual(await p.evaluate(k => JSON.parse(localStorage.getItem(k)), key), seven);
  await p.locator('.daily-current a').click();
  await p.locator('[data-play="choice"][data-value="0"]').click();
  await p.locator('[data-play="check"]').click();
  await p.locator(next).click();
  await p.locator('.daily-now h2').waitFor();
  await checkCounts(p, Array(7).fill('done'));
  await p.clock.setFixedTime(time + 86400000);
  await p.reload();
  await p.locator('.daily-current a').waitFor();
  const tomorrow = await p.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
  assert.equal(tomorrow.day, seven.day + 1);
  assert.equal(tomorrow.steps.length, 3);
  assert.equal(new Set(tomorrow.steps.map(s => s.id)).size, 3);
  assert.ok(tomorrow.steps.every(s => s.status === 'ready' && s.role !== 'movie'));
  await p.close();
}

async function savedMovieMission(watchFilm) {
  const width = watchFilm ? 768 : 390;
  const height = watchFilm ? 1024 : 844;
  let p = await openPage(width, { viewport: { width, height }, isMobile: true });
  await p.clock.install({ time: new Date('2026-12-04T12:00:00+09:00') });
  await p.addInitScript(plan => {
    const key = 'katachi-planet:daily:v1';
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(plan));
  }, legacyDaily);
  await goto(p, 'home');
  await p.locator('.mission-overview').tap();
  await p.locator('.daily-card[data-daily-state="current"] .daily-illustration').tap();
  await p.locator('.el-controls [data-choice="B"]').waitFor();
  const original = new URL(p.url()).hash;
  assert.match(original, /el-split-shape.*seed=3.*daily=1/);
  if (!watchFilm) {
    p = await reopenOnHome(p, width, height);
    assert.match(await p.locator('.mission-link').innerText(), /つづきを やる/);
    await p.locator('.mission-link').tap();
    await p.locator('.el-controls [data-choice="B"]').waitFor();
    assert.equal(new URL(p.url()).hash, original, 'closing and reopening keeps the daily exercise and seed');
  }
  await p.locator('.el-controls [data-choice="B"]').tap();
  await p.locator('[data-act="submit"]').tap();
  await p.locator(next).tap();
  await tileWorksheetRoundTrip(p, watchFilm, true);
  await checkCounts(p, ['done', 'opened', 'ready', 'ready', 'ready']);
  if (!watchFilm) {
    const dailyTile = new URL(p.url()).hash;
    await goto(p, 'task/el-missing-tiles?seed=1&view=check');
    await p.locator('#backlinks a[href="#daily/start"]').click();
    await p.waitForURL(u => u.hash !== '#daily/start' && new URLSearchParams(u.hash.split('?')[1]).get('daily') === '1');
    await p.locator('[data-number]').waitFor();
    assert.equal(new URL(p.url()).hash, dailyTile, 'the child can return to an interrupted daily tile problem');
  }
  await setNumber(p, 2);
  await p.locator(next).click();
  await p.locator('.film').waitFor();
  assert.equal(new URL(p.url()).hash, dailyMovie);
  await checkCounts(p, ['done', 'done', 'opened', 'ready', 'ready']);
  const movieExit = p.locator('[data-film="daily-exit"]');
  assert.equal(await movieExit.isVisible(), true, 'the primary movie action belongs to the mission');
  for (const control of [movieExit, p.locator('[data-film="play"]')]) {
    const area = await control.boundingBox();
    assert.ok(area && area.y >= 0 && area.y + area.height <= height && area.height >= 48,
      'watch and defer actions fit in the opening viewport at ' + width);
  }
  await shot(p, 'daily-film-' + width);

  if (watchFilm) {
    await watchDailyMovie(p);
    await checkCounts(p, ['done', 'done', 'done', 'ready', 'ready']);
    await p.locator(next).tap();
  } else {
    await movieExit.tap();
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
    await choice.tap();
    await p.locator('[data-play="check"]').tap();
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
  if (!watchFilm) {
    assert.match(await p.locator('.daily-now h2').innerText(), /あとにした どうがが あるよ/);
    await shot(p, 'daily-deferred-' + width);
    assert.equal(await p.evaluate(() => localStorage.getItem('katachi-planet:movie-history:v1')), null);
    p = await reopenOnHome(p, width, height);
    const resume = p.locator('.mission-link');
    assert.equal(await resume.getAttribute('href'), '#daily/resume');
    assert.match(await resume.innerText(), /あとにした どうがを みる/);
    await resume.tap();
    await p.waitForURL(url => url.hash === dailyMovie);
    await checkCounts(p, ['done', 'done', 'opened', 'done', 'done']);
    await watchDailyMovie(p);
    await p.locator(next).tap();
    await p.waitForURL(url => url.hash === '#daily');
  }
  assert.match(await p.locator('.daily-now h2').innerText(), /ぜんぶクリア/);
  await checkCounts(p, ['done', 'done', 'done', 'done', 'done']);
  assert.deepEqual(await p.locator('.daily-meter').evaluate(el => [el.value, el.max]), [5, 5]);
  await shot(p, 'daily-all-clear-' + width);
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
  await rollover();
  await savedMovieMission(false);
  await savedMovieMission(true);
  await repeatDailyLesson();
  await mixed();
  assert.deepEqual(failures, []);
  console.log(
    'Passed: daily start, incorrect response, automatic and manual advance, pause, final summary, repeated family, saved growth, standalone and daily resume, saved daily missions with a deferred or fully watched film, Back and mixed practice.'
  );
} finally {
  await browser.close();
}
