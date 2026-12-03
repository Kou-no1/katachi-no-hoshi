/** Check actual H.264/AAC streams and the decoded speech of every caption interval.
 * Requirements match the movie exporter. Run after media edits, before packaging a release. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdir, readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const directory = fileURLToPath(new URL('../../media/movies/', import.meta.url));
const ffmpeg = process.env.FFMPEG || 'ffmpeg';
const requested = process.argv.slice(2);
const names = requested.length
  ? requested.map((id) => id + '.mp4')
  : (await readdir(directory)).filter((name) => name.endsWith('.mp4')).sort();
const seconds = (stamp) => stamp.split(':').reduce((n, part) => n * 60 + Number(part), 0);
let totalCues = 0,
  totalBytes = 0;
for (const name of names) {
  const file = join(directory, name);
  const stem = file.slice(0, -4);
  const info = spawnSync(ffmpeg, ['-hide_banner', '-i', file], { encoding: 'utf8' });
  if (info.error) throw info.error;
  assert.match(info.stderr, /Video: h264.*1920x1080.*30 fps/, name);
  assert.match(info.stderr, /Audio: aac.*48000 Hz/, name);
  assert.match(info.stderr, /HTS Voice Mei/, name);
  const wav = spawnSync(
    ffmpeg,
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-i',
      file,
      '-vn',
      '-ar',
      '8000',
      '-ac',
      '1',
      '-f',
      's16le',
      'pipe:1',
    ],
    { maxBuffer: 5_000_000 },
  );
  assert.equal(wav.status, 0, name);
  const cues = [
    ...(await readFile(stem + '.vtt', 'utf8')).matchAll(
      /(\d\d:\d\d:\d\d\.\d+) --> (\d\d:\d\d:\d\d\.\d+)\r?\n([^\r\n]+)/g,
    ),
  ];
  assert.equal(cues.length, 7, name);
  for (const [, from, to, caption] of cues) {
    const start = 8000 * seconds(from),
      end = 8000 * seconds(to);
    assert.match(caption, /[ぁ-んァ-ヶ一-龠]/, name);
    let power = 0;
    for (let i = start; i < end; i++) power += wav.stdout.readInt16LE(2 * i) ** 2;
    assert.ok(Math.sqrt(power / (end - start)) > 100, name + ' silent cue ' + from);
  }
  assert.ok(Math.abs(wav.stdout.length / 16000 - seconds(cues.at(-1)[2])) < 0.12, name + ' duration');
  totalBytes += (await stat(file)).size;
  totalCues += cues.length;
  console.log(name, cues.length + ' cues');
}
console.log(
  names.length + ' films, ' + totalCues + ' audible Japanese caption intervals, ' + totalBytes + ' bytes',
);
