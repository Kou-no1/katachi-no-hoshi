// Hero integration gate. Exercises the real build at root and project mounts.
// Full offline installation, learning engines and reset epochs have separate gates.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { resolve, join, extname, sep } from 'node:path';
import { createRequire } from 'node:module';

const { chromium } = createRequire(process.env.PLAYWRIGHT_PACKAGE || import.meta.url)('playwright');
const dist = resolve('dist');
const output = resolve(process.env.CHECK_OUTPUT || 'work/r01-release-browser/hero');
const nested = '/katachi-no-hoshi/';
const portalKey = 'katachi-planet:portal:v2';
const prefKey = 'katachi-planet:portal-preferences:v1';
const motionKey = 'katachi-planet:card-motion:v1';
const topics = ['lines', 'left-right', 'compose', 'rotate', 'mirror', 'fold', 'blocks', 'net', 'school'];
const materials = ['rotate', 'tiles', 'angle', 'net', 'mirror', 'blocks', 'perpendicular', 'congruent', 'similar', 'split', 'section', 'vector'];
const movies = ['katachi-hero-desktop.webm', 'katachi-hero-desktop.mp4', 'katachi-hero-mobile.webm', 'katachi-hero-mobile.mp4'];
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.webm': 'video/webm', '.vtt': 'text/vtt', '.woff2': 'font/woff2' };
const results = [], errors = [], expectedVideoFailures = [], caseFailures = [];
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
const without = (state, keys) => Object.fromEntries(Object.entries(state).filter(([key]) => !keys.includes(key)));
const settled = page => page.locator('[data-home-hero] #home-hero-title').waitFor({ state: 'visible' });
const top = page => page.evaluate(() => scrollTo({ top: 0, left: 0, behavior: 'instant' }));

async function makePage(mount, { width = 390, size = 'standard', reducedMotion = 'reduce', paused = false, failVideo = false } = {}) {
  // Default SW policy avoids Playwright's service-worker-blocking init script in
  // opaque lesson iframes. Each case still gets isolated storage and caches.
  const context = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: width < 1024, reducedMotion, locale: 'ja-JP', timezoneId: 'Asia/Tokyo' });
  const page = await context.newPage();
  const movieUrls = new Set(movies.map(name => origin + mount + 'media/hero/' + name));
  const videoRequests = [], expectedFailures = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', error => errors.push(page.url() + ' ' + error.message));
  page.on('request', request => {
    if (movieUrls.has(request.url()) && request.resourceType() === 'media') videoRequests.push(request.url());
  });
  page.on('response', response => {
    if (!response.url().startsWith(origin + '/') || response.status() < 400) return;
    // Only the exact hero movie URLs intentionally fulfilled with 503 in
    // this case are expected failures. All application exceptions remain errors.
    if (failVideo && movieUrls.has(response.url()) && response.status() === 503) {
      const failure = { mount, status: response.status(), url: response.url() };
      expectedFailures.push(failure);
      expectedVideoFailures.push(failure);
    } else errors.push(response.status() + ' ' + response.url());
  });
  if (failVideo) await page.route(url => movieUrls.has(url.href), route => route.fulfill({ status: 503, contentType: 'text/plain', body: 'Hero video unavailable for the fallback case.' }));
  await page.addInitScript(({ portalKey, motionKey, size, paused }) => {
    if (window.top !== window || localStorage.getItem(portalKey)) return;
    localStorage.setItem(portalKey, JSON.stringify({ version: 2, migratedV1: true, epoch: 'hero-qa', episodes: [] }));
    localStorage.setItem('katachi-planet:text-size', size);
    localStorage.setItem('katachi-planet:ruby', 'on');
    localStorage.setItem('katachi-planet:qa-preserve', 'existing-value');
    localStorage.setItem('manabitane:katachi:r01-course:v1:attempt:hero-qa-points-0001', JSON.stringify({ version: 1, id: 'hero-qa-points-0001', step: 'points', seed: 7, started: 1700000000000, updated: 1700000000010, hint: false, support: false, wrong: false, reveal: false, complete: true }));
    if (paused) localStorage.setItem(motionKey, 'paused');
  }, { portalKey, motionKey, size, paused });
  const response = await page.goto(origin + mount + '#home');
  assert.equal(response.status(), 200);
  await settled(page);
  await page.locator('[data-home-entrance]').first().waitFor({ state: 'visible' });
  await page.evaluate(async () => { await document.fonts.ready; });
  return { context, page, videoRequests, expectedFailures };
}

async function imageReady(page, mount, width) {
  const mobile = width < 768;
  const expected = origin + mount + 'media/hero/katachi-hero-' + (mobile ? 'mobile' : 'desktop') + '.webp';
  await page.waitForFunction(url => {
    const img = document.querySelector('.home-hero-art > picture > img');
    return img?.complete && img.naturalWidth > 0 && img.currentSrc === url;
  }, expected);
  const info = await page.locator('.home-hero-art > picture > img').evaluate(async img => {
    await img.decode();
    const style = getComputedStyle(img);
    return { width: img.naturalWidth, height: img.naturalHeight, src: img.currentSrc, alt: img.alt, display: style.display, visibility: style.visibility, opacity: Number(style.opacity) };
  });
  assert.equal(info.src, expected, 'picture resolves within the current mount');
  assert.deepEqual([info.width, info.height], mobile ? [1600, 900] : [1920, 600], 'matching responsive poster decodes');
  assert.equal(info.alt, '', 'the selectable heading carries the text; artwork is decorative');
  assert.ok(info.display !== 'none' && info.visibility === 'visible' && info.opacity > 0, 'poster remains rendered');
  return info;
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

async function layout(page, width, size) {
  assert.equal(await page.locator('h1').count(), 1, 'home has one h1');
  assert.equal((await plainText(page.locator('#home-hero-title'))).replace(/\s/g, ''), 'まわす。おる。つくる。');
  assert.equal(await page.locator('.mission-strip h1').count(), 0);
  assert.equal(await plainText(page.locator('.mission-strip h2')), 'きょうの おだい');
  assert.equal(await page.locator('html').getAttribute('data-text-size'), size);
  assert.equal(await page.locator('[data-hero-start]').getAttribute('href'), '#check');
  assert.equal(await page.locator('.home-hero-school').getAttribute('href'), '#courses');
  assert.equal(await page.locator('.home-hero-art').getAttribute('aria-hidden'), 'true');
  assert.equal(await page.locator('.home-hero-art > picture > img').getAttribute('src'), './media/hero/katachi-hero-desktop.webp');
  assert.equal(await page.locator('.home-hero-art > picture > source').getAttribute('srcset'), './media/hero/katachi-hero-mobile.webp');
  assert.equal(await page.locator('.home-hero-art > picture > source').getAttribute('media'), '(max-width: 47.99rem)');
  assert.deepEqual(await page.locator('[data-home-entrance]').evaluateAll(items=>items.map(el=>el.getAttribute('href'))), ['#check','#courses','#labs','#lessons']);
  assert.ok(await page.evaluate(() => {
    const selectors = ['.atlas-resume','.home-learning','.cut-play','.home-entrances','.home-growth','.home-video','.home-index-link'];
    const elements = selectors.map(selector => document.querySelector(selector));
    return elements.every(Boolean) && elements.slice(1).every((element, i) => elements[i].compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING);
  }), 'returning home shows resume, mission, play, entrances, growth, video and index in order');
  const geometry = await page.evaluate(() => {
    const rect = el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; };
    const hero = document.querySelector('[data-home-hero]');
    const copy = document.querySelector('.home-hero-copy');
    const art = document.querySelector('.home-hero-art');
    return { hero: rect(hero), copy: rect(copy), art: rect(art), copyFits: copy.scrollWidth <= copy.clientWidth + 1, titleFits: hero.querySelector('h1').scrollWidth <= hero.querySelector('h1').clientWidth + 1 };
  });
  assert.ok(geometry.copyFits && geometry.titleFits, 'hero text is not clipped: ' + JSON.stringify(geometry));
  assert.ok(geometry.copy.x >= geometry.hero.x - 1 && geometry.copy.right <= geometry.hero.right + 1, 'copy stays inside hero');
  if (width < 768) assert.ok(geometry.copy.bottom <= geometry.art.y + 1, 'mobile copy is in normal flow above the artwork: ' + JSON.stringify(geometry));
  else assert.ok(geometry.copy.right <= geometry.art.x + 1, 'desktop copy stays left of the artwork region: ' + JSON.stringify(geometry));
  await fits(page, '.home-hero-actions > button, .home-hero-actions > a', width);
  await fits(page, '[data-home-entrance]', width);
  return geometry;
}

async function still(page, noSource = false) {
  await page.waitForFunction(() => {
    const hero = document.querySelector('[data-home-hero]'), video = hero?.querySelector('[data-hero-video]');
    if (!video) return false;
    const style = getComputedStyle(video);
    return video.paused && !hero.hasAttribute('data-hero-playing') && (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0);
  });
  const state = await page.locator('[data-hero-video]').evaluate(video => {
    const style = getComputedStyle(video);
    return { source: video.getAttribute('src'), children: video.querySelectorAll('source[src]').length, hidden: style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0 };
  });
  assert.ok(state.hidden, 'stopped video exposes the static picture');
  if (noSource) {
    assert.equal(state.source, null, 'video has no src before playback is permitted');
    assert.equal(state.children, 0, 'no eager nested video sources');
  }
}

async function playing(page, mount, width) {
  await page.locator("[data-home-hero]").scrollIntoViewIfNeeded();
  const format = await page.locator('[data-hero-video]').evaluate(video => video.canPlayType('video/webm; codecs="vp9"') ? 'webm' : 'mp4');
  const filename = 'katachi-hero-' + (width < 768 ? 'mobile' : 'desktop') + '.' + format;
  const expected = origin + mount + 'media/hero/' + filename;
  let phase = 'visible-playback';
  try {
    await page.waitForFunction(url => {
      const hero = document.querySelector('[data-home-hero]'), video = hero?.querySelector('[data-hero-video]');
      if (!video) return false;
      const style = getComputedStyle(video);
      return video.currentSrc === url && video.readyState >= 2 && !video.paused && !video.error && hero.hasAttribute('data-hero-playing') && style.display !== 'none' && style.visibility === 'visible' && Number(style.opacity) > 0;
    }, expected, { timeout: 20000 });
    const state = await page.locator('[data-hero-video]').evaluate(video => {
      const style = getComputedStyle(video);
      return { time: video.currentTime, muted: video.muted, inline: video.playsInline, visible: style.display !== 'none' && style.visibility === 'visible' && Number(style.opacity) > 0 };
    });
    assert.ok(state.muted && state.inline && state.visible, 'actual playback is muted, inline and visible');
    phase = 'time-advance';
    await page.waitForFunction(time => {
      const video = document.querySelector('[data-hero-video]');
      return !video.paused && (video.currentTime > time + 0.06 || video.currentTime < time - 1);
    }, state.time, { timeout: 5000 });
  } catch (error) {
    if (error.name !== 'TimeoutError') throw error;
    const diagnostic = { mount, width, expected, phase };
    try {
      diagnostic.mediaState = await page.evaluate(() => {
        const hero = document.querySelector('[data-home-hero]'), video = hero?.querySelector('[data-hero-video]');
        const box = hero?.getBoundingClientRect(), style = video && getComputedStyle(video);
        return {
          currentSrc: video?.currentSrc ?? null,
          src: video?.getAttribute('src') ?? null,
          resolvedSrc: video?.src ?? null,
          error: video?.error ? { code: video.error.code, message: video.error.message } : null,
          readyState: video?.readyState ?? null,
          networkState: video?.networkState ?? null,
          paused: video?.paused ?? null,
          seeking: video?.seeking ?? null,
          currentTime: video?.currentTime ?? null,
          canPlay: { webm: video?.canPlayType('video/webm; codecs="vp9"') ?? null, mp4: video?.canPlayType('video/mp4; codecs="avc1.42E01E"') ?? null },
          viewport: { width: innerWidth, height: innerHeight, scrollX, scrollY },
          heroBox: box ? { x: box.x, y: box.y, width: box.width, height: box.height, bottom: box.bottom, right: box.right } : null,
          playingAttribute: hero?.hasAttribute('data-hero-playing') ?? null,
          opacity: style?.opacity ?? null,
          display: style?.display ?? null,
          visibility: style?.visibility ?? null,
          reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
          mobile: matchMedia('(max-width: 47.99rem)').matches,
          online: navigator.onLine,
          hidden: document.hidden,
        };
      });
    } catch (failure) { diagnostic.stateCaptureError = String(failure); }
    const basename = labelOf(mount) + '-' + width + '-playing-timeout';
    try { await page.screenshot({ path: join(output, basename + '.png'), timeout: 5000 }); }
    catch (failure) { diagnostic.screenshotError = String(failure); }
    console.error('Hero playback timeout: ' + JSON.stringify(diagnostic));
    try { await writeFile(join(output, basename + '.json'), JSON.stringify(diagnostic, null, 2)); }
    catch (failure) { console.error('Could not write hero timeout diagnostics: ' + String(failure)); }
    throw error;
  }
  return expected;
}

async function controls(page, on, disabled = false) {
  const states = await page.locator('[data-card-motion]').evaluateAll(items => items.map(el => ({ pressed: el.getAttribute('aria-pressed'), disabled: el.disabled })));
  assert.ok(states.length >= 2, 'hero and existing global motion controls exist');
  for (const state of states) assert.deepEqual(state, { pressed: String(on), disabled }, 'all global motion controls agree');
}

async function installCounters(page) {
  await page.evaluate(() => {
    if (window.__heroQa) return;
    window.__heroQa = { motion: 0, navigation: 0 };
    window.addEventListener('card-motion-change', () => { window.__heroQa.motion++; });
    window.addEventListener('hashchange', () => { if(location.hash==='#check')window.__heroQa.navigation++; });
  });
}

async function primaryAction(page) {
  await installCounters(page);
  const before = await savedState(page), calls = await page.evaluate(() => window.__heroQa.navigation);
  await page.locator('[data-hero-start]').click();
  await page.waitForURL(u=>u.hash==='#check');
  await page.waitForFunction(()=>document.activeElement?.id==='home-foundations');
  assert.equal(await page.evaluate(() => window.__heroQa.navigation), calls+1, 'one activation navigates once');
  assert.deepEqual(await page.locator('[data-r01-home-topic]').evaluateAll(items => items.map(el => el.dataset.r01HomeTopic)), topics);
  await fits(page,'[data-r01-home-topic]',(await page.viewportSize()).width);
  await page.locator('.r01g-footer a[href="#home"]').click(); await settled(page);
  assert.deepEqual(await savedState(page), before, 'choosing a topic area changes no saved state');
}
async function topicRoundTrip(page, mount) {
  const before = await savedState(page);
  await page.locator('[data-hero-start]').click();
  await page.locator('[data-r01-home-topic="rotate"]').click();
  await page.waitForURL(origin + mount + '#check/rotate');
  await page.locator('[data-r01-guide="detail"] [data-r01-start="rotate"]').waitFor({ state: 'visible' });
  await page.locator('.r01g-footer a[href="#home"]').click();
  await page.waitForURL(origin + mount + '#home');
  await settled(page);
  assert.deepEqual(await savedState(page), before, 'actual topic round trip changes no learning record');
}

async function layoutSuite(mount, width, size) {
  const name = labelOf(mount) + '-' + width + '-' + size;
  const { context, page, videoRequests } = await makePage(mount, { width, size });
  try {
    const before = await savedState(page);
    await imageReady(page, mount, width);
    const geometry = await layout(page, width, size);
    await still(page, true);
    await controls(page, false, true);
    assert.deepEqual(videoRequests, [], 'reduced-motion first paint requests no hero movie');
    if (width === 390 || width === 1280 || (width === 320 && size === 'large')) {
      await top(page);
      await page.screenshot({ path: join(output, name + '-top.png') });
      await page.locator('[data-home-hero]').screenshot({ path: join(output, name + '-hero.png') });
    }
    await primaryAction(page);
    await page.locator('.home-index-link').click(); await page.locator('#home-choices').waitFor();
    assert.deepEqual(await page.locator('[data-material]').evaluateAll(items => items.map(el => el.dataset.material).filter(id => !id.startsWith('film-')).sort()), [...materials].sort(), 'all twelve original materials remain');
    await page.locator('#backlinks a[href="#home"]').click(); await settled(page);
    if (width === 390) await topicRoundTrip(page, mount);
    if (width === 320 && size === 'large') {
      await top(page);
      await page.locator('.sky-directory > summary').click();
      assert.equal(await page.locator('.sky-directory').evaluate(el => el.open), true);
      await fits(page, '.sky-directory[open] .portal-nav a', width);
      await page.screenshot({ path: join(output, name + '-directory.png') });
      await page.locator('.sky-directory > summary').click();
      await page.locator('.sky-settings > summary').click();
      assert.equal(await page.locator('.sky-settings').evaluate(el => el.open), true);
      await fits(page, '.sky-settings[open] button:visible', width);
      await page.screenshot({ path: join(output, name + '-settings.png') });
      await page.locator('.sky-settings > summary').click();
    }
    assert.deepEqual(await savedState(page), before, 'layout, menus, scroll and navigation preserve saved records');
    report(name + ' responsive poster, one heading, layout, 48px actions, retained content and reduced motion', { geometry });
  } finally { await context.close(); }
}

async function motionSuite(mount) {
  const { context, page } = await makePage(mount, { width: 1280, reducedMotion: 'no-preference' });
  try {
    const before = await savedState(page);
    await imageReady(page, mount, 1280);
    await playing(page, mount, 1280);
    await controls(page, true);
    await installCounters(page);
    await page.locator('[data-hero-motion]').click();
    await still(page);
    await controls(page, false);
    assert.equal(await page.evaluate(key => localStorage.getItem(key), motionKey), 'paused');
    await page.locator('[data-hero-motion]').click();
    await playing(page, mount, 1280);
    await controls(page, true);
    assert.equal(await page.evaluate(() => window.__heroQa.motion), 2, 'each click dispatches exactly one global change');
    await top(page);
    await still(page);
    assert.ok(await page.locator('[data-home-hero]').evaluate(el => el.getBoundingClientRect().top >= innerHeight), 'hero is outside the viewport');
    await top(page);
    await playing(page, mount, 1280);
    for (const width of [390, 768]) {
      await page.setViewportSize({ width, height: 900 });
      await top(page);
      await imageReady(page, mount, width);
      await playing(page, mount, width);
      if (width === 390) {
        // The supplied movie reaches its highest geometry near 8.125 seconds.
        // Capture that actual playing frame to review the mobile crop.
        await page.locator('[data-hero-video]').evaluate(video => { video.currentTime = 8.125; });
        await page.waitForFunction(() => {
          const hero = document.querySelector('[data-home-hero]'), video = hero?.querySelector('[data-hero-video]');
          return !!video && !video.seeking && video.currentTime >= 8.125 && video.readyState >= 2 && !video.paused && !video.error && hero.hasAttribute('data-hero-playing');
        });
        await page.screenshot({ path: join(output, labelOf(mount) + '-390-motion-late.png') });
      }
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await still(page);
    await controls(page, false, true);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await playing(page, mount, 768);
    await controls(page, true);
    await page.locator('.sky-settings > summary').click();
    await page.locator('.sky-settings [data-card-motion]').click();
    await still(page);
    await controls(page, false);
    await page.locator('.sky-settings > summary').click();
    assert.equal(await page.evaluate(() => window.__heroQa.motion), 3, 'existing settings stop the hero through the same single event');
    const after = await savedState(page);
    assert.equal(after[motionKey], 'paused');
    assert.deepEqual(without(after, [motionKey]), without(before, [motionKey]), 'motion changes only the existing motion preference');
    report(labelOf(mount) + ' real video playback, global stop/resume, viewport pause, 768px source switch and live reduced motion');
  } finally { await context.close(); }
}

async function remountSuite(mount) {
  const { context, page, videoRequests } = await makePage(mount, { width: 1280, reducedMotion: 'no-preference', paused: true });
  const detached = [];
  try {
    const before = await savedState(page);
    await imageReady(page, mount, 1280);
    await still(page, true);
    await controls(page, false);
    assert.deepEqual(videoRequests, [], 'saved pause prevents initial movie loading');
    await installCounters(page);
    for (const [grade, skill] of [['数学C', 'REASON'], ['', '']]) {
      const oldVideo = await page.locator('[data-hero-video]').elementHandle();
      detached.push(oldVideo);
      await page.locator('.home-index-link').click(); await page.locator('#home-choices').waitFor();
      const preferences = page.locator('[data-home-preferences]');
      if (!await preferences.evaluate(el => el.open)) await page.locator('[data-home-preferences] > summary').click();
      assert.equal(await preferences.evaluate(el => el.open), true, 'preferences are open before selecting the next setting');
      await page.locator('[data-home-pref="grade"][value="' + grade + '"]').check();
      await page.locator('[data-home-pref="skill"][value="' + skill + '"]').check();
      await page.locator('[data-home-pref-save]').click();
      await page.locator('#backlinks a[href="#home"]').click();
      await settled(page);
      assert.equal(await page.locator('[data-home-hero]').count(), 1);
      assert.deepEqual(await oldVideo.evaluate(video => ({ connected: video.isConnected, paused: video.paused, source: video.getAttribute('src') })), { connected: false, paused: true, source: null }, 'old hero is detached and its media is released');
      await still(page, true);
      await top(page);
      const calls = await page.evaluate(() => window.__heroQa.motion);
      await page.locator('[data-hero-motion]').click();
      await playing(page, mount, 1280);
      await page.locator('[data-hero-motion]').click();
      await still(page);
      assert.equal(await page.evaluate(() => window.__heroQa.motion), calls + 2, 'remount leaves one global listener per activation');
      await primaryAction(page);
      for (const video of detached) assert.deepEqual(await video.evaluate(el => ({ paused: el.paused, source: el.getAttribute('src') })), { paused: true, source: null }, 'detached movies stay inactive after later toggles');
    }
    await page.reload();
    await settled(page);
    await top(page);
    await imageReady(page, mount, 1280);
    await still(page, true);
    await controls(page, false);
    await installCounters(page);
    await page.locator('[data-hero-motion]').click();
    await playing(page, mount, 1280);
    await page.locator('[data-hero-motion]').click();
    await still(page);
    assert.equal(await page.evaluate(() => window.__heroQa.motion), 2, 'reloaded home still toggles once per click');
    await primaryAction(page);
    assert.deepEqual(without(await savedState(page), [prefKey, motionKey]), without(before, [prefKey, motionKey]), 'preferences and motion remounts preserve all learning data');
    report(labelOf(mount) + ' saved pause, two preference remounts, media cleanup, reload and single listeners');
  } finally {
    for (const video of detached) await video.dispose();
    await context.close();
  }
}

async function fallbackSuite(mount) {
  const failed = await makePage(mount, { width: 1280, reducedMotion: 'no-preference', failVideo: true });
  try {
    const before = await savedState(failed.page);
    await imageReady(failed.page, mount, 1280);
    await failed.page.locator('[data-home-hero]').scrollIntoViewIfNeeded();
    await failed.page.waitForFunction(() => !!document.querySelector('[data-hero-video]')?.error);
    await still(failed.page);
    assert.ok(failed.expectedFailures.length > 0, 'the case actually received its deliberate movie HTTP failure');
    await primaryAction(failed.page);
    await failed.page.locator('.home-hero-school').click();
    await failed.page.waitForURL(origin + mount + '#courses');
    await failed.page.waitForFunction(() => {
      const heading = document.querySelector('main h1')?.cloneNode(true);
      heading?.querySelectorAll('rt,rp').forEach(el => el.remove());
      return document.body.dataset.page === 'courses' && heading?.textContent.trim() === '学年・科目';
    });
    assert.equal(await plainText(failed.page.locator('main h1')), '学年・科目');
    assert.deepEqual(await savedState(failed.page), before, 'movie failure leaves navigation and saved learning data intact');
  } finally { await failed.context.close(); }
  // This tests a loaded home's offline transition. Installation and a cold
  // offline reload are deliberately exercised by the dedicated PWA gate.
  const offline = await makePage(mount, { width: 390, reducedMotion: 'no-preference', paused: true });
  try {
    const before = await savedState(offline.page);
    await imageReady(offline.page, mount, 390);
    await offline.context.setOffline(true);
    await offline.page.waitForFunction(() => navigator.onLine === false);
    await offline.page.locator('[data-hero-motion]').click();
    await still(offline.page, true);
    await imageReady(offline.page, mount, 390);
    assert.deepEqual(offline.videoRequests, [], 'offline home does not attempt to fetch a movie');
    await primaryAction(offline.page);
    await offline.page.locator('[data-hero-start]').click();
    await offline.page.locator('[data-r01-guide="index"]').waitFor();
    assert.equal(await offline.page.locator('[data-r01-home-topic]').count(), 9);
    await offline.page.locator('.r01g-footer a[href="#home"]').click(); await settled(offline.page);
    assert.deepEqual(without(await savedState(offline.page), [motionKey]), without(before, [motionKey]), 'offline actions preserve learning data');
    report(labelOf(mount) + ' unavailable video and offline transition retain the decoded picture and working actions');
  } finally { await offline.context.close(); }
}

async function capture(name, run) {
  try { await run(); }
  catch (error) {
    const failure = { name, failure: String(error.stack || error) };
    caseFailures.push(failure);
    console.error('FAIL ' + name + '\n' + failure.failure);
    // A setup failure can occur before a suite reaches its own finally block.
    // These isolated cases are sequential, so release any such context now.
    await Promise.allSettled(browser.contexts().map(context => context.close()));
  }
}

try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  for (const mount of ['/', nested]) {
    const label = labelOf(mount);
    for (const width of [320, 390, 768, 1280]) await capture(label + '-' + width + '-standard', () => layoutSuite(mount, width, 'standard'));
    await capture(label + '-320-large', () => layoutSuite(mount, 320, 'large'));
    await capture(label + '-motion', () => motionSuite(mount));
    await capture(label + '-remount', () => remountSuite(mount));
    await capture(label + '-fallback', () => fallbackSuite(mount));
  }
  assert.deepEqual(errors, [], 'no application exceptions or unexpected failed local resources');
  assert.deepEqual(caseFailures, [], 'all hero scenarios pass; every failure is included in the report');
  await writeFile(join(output, 'report.json'), JSON.stringify({ ok: true, browser: browser.version(), results, errors, expectedVideoFailures, caseFailures }, null, 2));
  console.log('Hero integration passed: ' + results.length + ' scenarios.');
} catch (error) {
  await writeFile(join(output, 'report.json'), JSON.stringify({ ok: false, results, errors, expectedVideoFailures, caseFailures, failure: String(error.stack || error) }, null, 2));
  throw error;
} finally {
  await browser?.close();
  server.closeAllConnections();
  await new Promise(ok => server.close(ok));
}
