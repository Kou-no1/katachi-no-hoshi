/** Browser acceptance for a complete static release. Pass the preview/site directory URL.
 * Starts no public server and writes no student records from persisted profiles. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4173/');
const diagramsOnly = process.argv.includes('--diagrams-only');
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  args: ['--autoplay-policy=no-user-gesture-required'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(new URL('#lessons', base).href);
  await page.locator('[data-card-view="list"]').click();
  await page.locator('.movie-card').first().waitFor();
  const movies = await page.locator('.movie-card').evaluateAll((cards) =>
    cards.map((card) => {
      const title = card.querySelector('strong').cloneNode(true);
      title.querySelectorAll('rt,rp').forEach((el) => el.remove());
      return {
        href: card.getAttribute('href'),
        thumbnail: card.querySelector('img').src,
        title: title.textContent,
      };
    }),
  );
  assert.equal(movies.length, 75);
  let nativeCount = 0;
  const sizes = [320, 375, 768, 1024, 1366];
  for (const [i, movie] of movies.entries()) {
    assert.ok((await page.request.get(movie.thumbnail)).ok(), movie.thumbnail);
    await page.setViewportSize({ width: sizes[i % sizes.length], height: 800 });
    await page.goto(new URL(movie.href, base).href);
    const chapter = page.locator('[data-chapter]');
    await chapter.waitFor();
    const [id] = movie.href.split('/').slice(-1);
    await page.waitForFunction((title) => {
      const heading = document.querySelector('.film h1')?.cloneNode(true);
      heading?.querySelectorAll('rt,rp').forEach((el) => el.remove());
      return heading?.textContent === title;
    }, movie.title);
    assert.equal(await chapter.locator('option').count(), 7);
    const frames = [];
    for (const cue of ['2', '3', '4', '6']) {
      await chapter.selectOption(cue);
      frames.push(await page.locator('.film-diagram').innerHTML());
    }
    assert.notEqual(frames[1], frames[2], id + ' operation diagram');
    assert.ok(await page.locator('.film-links a[href^="#task/"]').count(), id + ' check link');
    if (i === 0) {
      // Exercise the browser print entry point without opening an OS print dialog.
      await page.evaluate(() => {
        window.print = () => { document.body.dataset.printed = 'true'; };
      });
      await page.locator('[data-film="sheet"]').click();
      await page.waitForFunction(() => document.body.dataset.printed === 'true');
      await page.emulateMedia({ media: 'print' });
      const figures = page.locator('.film-sheet-scenes figure');
      assert.equal(await figures.count(), 4, 'printable scene cards');
      assert.ok(await figures.first().isVisible(), 'scene cards must be shown on paper');
      assert.equal(await figures.locator('svg').count(), 4, 'a diagram on each scene card');
      await page.emulateMedia({ media: 'screen' });
    }
    if (id.startsWith('hs') && sizes[i % sizes.length] <= 375) {
      const value = page.locator('.film-value');
      assert.ok(await value.isVisible(), id + ' mobile equation');
      assert.ok(
        await value.evaluate(
          (el) => getComputedStyle(el).fontSize && parseFloat(getComputedStyle(el).fontSize) >= 16,
        ),
      );
    }
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      id + ' page width',
    );
    const panel = page.locator('[data-file-panel]');
    if (!diagramsOnly && (await panel.count())) {
      nativeCount++;
      await panel.locator('summary').click();
      const video = page.locator('video');
      await video.evaluate(async (v) => {
        v.muted = true;
        v.textTracks[0].mode = 'hidden';
        await v.play();
      });
      await page.waitForFunction(() => document.querySelector('video').currentTime > 0.15);
      await page.waitForFunction(() => document.querySelector('video').textTracks[0].cues?.length === 7);
      await video.evaluate((v) => {
        v.pause();
        v.currentTime = v.duration * 0.6;
      });
      await page.waitForFunction(() => {
        const v = document.querySelector('video');
        return !v.seeking && Math.abs(v.currentTime / v.duration - 0.6) < 0.01;
      });
      const info = await video.evaluate((v) => ({
        width: v.videoWidth,
        height: v.videoHeight,
        src: v.currentSrc,
        error: v.error?.code,
      }));
      assert.equal(info.width, 1920, id);
      assert.equal(info.height, 1080, id);
      assert.equal(info.error, undefined, id);
      assert.equal(new URL(info.src).origin, base.origin);
      assert.match(new URL(info.src).pathname, /\/media\/movies\/[a-f0-9]{16}\/[a-z0-9-]+\.mp4$/, id);
      const bytes = await page.request.get(info.src, { headers: { Range: 'bytes=0-127' } });
      assert.equal(bytes.status(), 206);
      assert.equal((await bytes.body()).length, 128);
      const vtt = await page.request.get(info.src.replace(/\.mp4$/, '.vtt'));
      assert.equal((await vtt.text()).match(/ --> /g).length, 7);
      for (const ext of ['.srt', '.png']) {
        assert.ok((await page.request.head(info.src.replace(/\.mp4$/, ext))).ok(), id + ext);
      }
    }
    console.log(id + ' OK');
  }
  if (!diagramsOnly) assert.equal(nativeCount, 18);
  assert.deepEqual(errors, []);
  console.log(
    movies.length +
      ' players, five viewport widths passed' +
      (diagramsOnly ? '' : ', ' + nativeCount + ' MP4 play/seek/range passed'),
  );
} finally {
  await browser.close();
}
