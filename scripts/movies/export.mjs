/** Render geometry at exact times and encode H.264. Run from any working directory. */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('../../', import.meta.url));
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const encoder = process.env.FFMPEG || 'ffmpeg';
const selected = process.argv.slice(2);
const defaultFilms = ['turn', 'area-perimeter', 'cube-net'];
const fullHD = { width: 1920, height: 1080 },
  thumbSize = { width: 300, height: 225 },
  fps = 30;
const server = await createServer({
  root,
  configFile: false,
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, hmr: false },
});
let browser;
function stamp(seconds, separator) {
  return (
    '00:' +
    String(Math.floor(seconds / 60)).padStart(2, '0') +
    ':' +
    String(seconds % 60).padStart(2, '0') +
    separator +
    '000'
  );
}
try {
  await server.listen();
  const url = server.resolvedUrls.local[0] + 'scripts/movies/frame.html';
  browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  });
  const page = await browser.newPage({ viewport: fullHD });
  await page.goto(url);
  await page.waitForFunction(() => !!window.drawFrame);
  const { movies, chapters, scripts } = await page.evaluate(() => window.movieData);
  const dir = path.join(root, 'media', 'movies'),
    thumbDir = path.join(root, 'public', 'movie-thumbs');
  await fs.mkdir(dir, { recursive: true });
  await fs.mkdir(thumbDir, { recursive: true });
  const filmIds = selected.length ? selected.filter((x) => x !== '--thumbs-only') : defaultFilms;
  for (const id of filmIds) if (!movies.some((m) => m.id === id)) throw Error('Unknown movie ' + id);
  await page.setViewportSize(thumbSize);
  for (const movie of movies) {
    await page.evaluate(({ id }) => window.drawFrame(id, 30, true), movie);
    await page.screenshot({ path: path.join(thumbDir, movie.id + '.png') });
  }
  await page.setViewportSize(fullHD);
  for (const id of filmIds) {
    const duration = movies.find((m) => m.id === id).duration;
    const output = path.join(dir, id);
    const entries = (separator) =>
      chapters
        .map(
          (ch, i) =>
            i +
            1 +
            '\n' +
            stamp(ch.time, separator) +
            ' --> ' +
            stamp(chapters[i + 1]?.time ?? duration, separator) +
            '\n' +
            scripts[id][i] +
            '\n'
        )
        .join('\n');
    await fs.writeFile(output + '.srt', entries(','));
    await fs.writeFile(output + '.vtt', 'WEBVTT\n\n' + entries('.'));
    await page.evaluate((id) => window.drawFrame(id, 30), id);
    await page.screenshot({ path: output + '.png' });
    const proc = spawn(
      encoder,
      [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        String(fps),
        '-vcodec',
        'mjpeg',
        '-i',
        'pipe:0',
        '-an',
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '23',
        '-threads',
        '3',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        output + '.mp4',
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] }
    );
    const finished = once(proc, 'close');
    finished.catch(() => {});
    let last = '',
      image;
    try {
      for (let frame = 0; frame < duration * fps; frame++) {
        const t = frame / fps,
          chapter = chapters.findLastIndex((ch) => t >= ch.time);
        // Only movement between 18 and 28 seconds changes within a chapter.
        const key = t > 18 && t < 28 ? 'motion' + frame : 'hold' + chapter;
        if (key !== last) {
          await page.evaluate(([id, time]) => window.drawFrame(id, time), [id, t]);
          image = await page.screenshot({ type: 'jpeg', quality: 92 });
          last = key;
        }
        if (!proc.stdin.write(image)) await once(proc.stdin, 'drain');
      }
      proc.stdin.end();
      if ((await finished)[0] !== 0) throw Error('FFmpeg failed ' + id);
    } catch (error) {
      proc.kill();
      throw error;
    }
    console.log(id + ' ' + duration + 's 1920×1080 30 fps');
  }
} finally {
  await browser?.close();
  await server.close();
}
