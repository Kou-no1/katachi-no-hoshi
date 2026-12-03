/** Render geometry at exact times and encode H.264. Run from any working directory. */
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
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
const fullHD = { width: 1920, height: 1080 },
  thumbSize = { width: 300, height: 225 },
  fps = 30;
const server = await createServer({
  root,
  configFile: false,
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, hmr: false },
});
const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'katachi-narration-'));
let browser, staging;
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
  const { movies, chapters: timelines, scripts } = await page.evaluate(() => window.movieData);
  const dir = path.join(root, 'media', 'movies'),
    thumbDir = path.join(root, 'public', 'movie-thumbs');
  await fs.mkdir(dir, { recursive: true });
  await fs.mkdir(thumbDir, { recursive: true });
  const requested = selected.filter(id => id !== '--thumbs-only');
  const thumbsOnly = selected.includes('--thumbs-only');
  for (const id of requested) if (!movies.some((m) => m.id === id)) throw Error('Unknown movie ' + id);
  const filmIds = thumbsOnly ? [] : requested.length ? requested : movies.filter(m => m.mp4).map(m => m.id);
  const covers = thumbsOnly && requested.length ? movies.filter(m => requested.includes(m.id)) : movies;
  if (filmIds.length) staging = await fs.mkdtemp(path.join(dir, '.render-'));
  await page.setViewportSize(thumbSize);
  for (const movie of covers) {
    await page.evaluate(({ id, time }) => window.drawFrame(id, time, true), {
      id: movie.id,
      time: movie.duration === 48 ? 30 : timelines[movie.id][4].time + 1,
    });
    await page.screenshot({ path: path.join(thumbDir, movie.id + '.png') });
  }
  await page.setViewportSize(fullHD);
  for (const id of filmIds) {
    const movie = movies.find((m) => m.id === id);
    const { duration } = movie,
      chapters = timelines[id];
    const wav = path.join(temp, id + '.wav');
    if (movie.narrated) {
      const voice = spawn(
        process.env.MOVIE_PYTHON || 'python',
        [path.join(root, 'scripts', 'movies', 'narrate.py'), wav],
        { stdio: ['pipe', 'inherit', 'inherit'] }
      );
      const closed = once(voice, 'close');
      voice.stdin.end(
        JSON.stringify({
          duration,
          cues: chapters.map((ch, i) => ({
            start: ch.time,
            end: chapters[i + 1]?.time ?? duration,
            text: scripts[id][i],
          })),
        })
      );
      if ((await closed)[0] !== 0) throw Error('Japanese narration failed for ' + id);
    }
    const output = path.join(staging, id);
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
    await page.evaluate(
      ([id, time]) => window.drawFrame(id, time),
      [id, movie.duration === 48 ? 30 : chapters[4].time + 1]
    );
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
        ...(movie.narrated
          ? [
              '-i',
              wav,
              '-c:a',
              'aac',
              '-b:a',
              '72k',
              '-metadata:s:a:0',
              'language=jpn',
              '-metadata',
              'comment=Voice: HTS Voice Mei, MMDAgent Project Team, Copyright 2009-2013 Nagoya Institute of Technology Department of Computer Science. CC BY 3.0 https://creativecommons.org/licenses/by/3.0/ . Original Japanese text synthesized with Open JTalk.',
            ]
          : ['-an']),
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '23',
        '-threads',
        '2',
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
        // Only the operation chapter changes between cue boundaries.
        const key = t > chapters[3].time && t < chapters[4].time ? 'motion' + frame : 'hold' + chapter;
        if (key !== last) {
          await page.evaluate(([id, time]) => window.drawFrame(id, time), [id, t]);
          image = await page.screenshot({ type: 'jpeg', quality: 92 });
          last = key;
        }
        if (!proc.stdin.write(image)) await once(proc.stdin, 'drain');
      }
      proc.stdin.end();
      if ((await finished)[0] !== 0) throw Error('FFmpeg failed ' + id);
      for (const ext of ['.srt', '.vtt', '.png', '.mp4']) {
        await fs.rename(output + ext, path.join(dir, id + ext));
      }
    } catch (error) {
      proc.kill();
      throw error;
    }
    console.log(id + ' ' + duration + 's 1920×1080 30 fps');
  }
} finally {
  await browser?.close();
  await server.close();
  if (staging) await fs.rm(staging, { recursive: true, force: true });
  await fs.rm(temp, { recursive: true, force: true });
}
