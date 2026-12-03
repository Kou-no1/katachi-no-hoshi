import { createReadStream } from 'node:fs';
import { stat, readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const types = {
  mp4: 'video/mp4',
  vtt: 'text/vtt; charset=utf-8',
  srt: 'application/x-subrip',
  png: 'image/png',
};
function addMiddleware(server) {
  server.middlewares.use(async (req, res, next) => {
    const path = (req.url ?? '').split('?')[0];
    if (path.endsWith('/media/movies/manifest.json')) {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ version: 1 }));
      return;
    }
    const match = path.match(/\/media\/movies\/([a-z0-9]+(?:-[a-z0-9]+)*)\.(mp4|vtt|srt|png)$/);
    if (!match) return next();
    const file = fileURLToPath(
      new URL('../../media/movies/' + match[1] + '.' + match[2], import.meta.url)
    );
    try {
      const { size } = await stat(file);
      res.setHeader('Content-Type', types[match[2]]);
      res.setHeader('Accept-Ranges', 'bytes');
      const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
      const start = range ? Number(range[1]) : 0,
        end = range && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
      if (start > end || start >= size) {
        res.statusCode = 416;
        res.setHeader('Content-Range', 'bytes */' + size);
        res.end();
        return;
      }
      if (range) {
        res.statusCode = 206;
        res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
      }
      res.setHeader('Content-Length', end - start + 1);
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      const stream = createReadStream(file, { start, end });
      res.on('close', () => stream.destroy());
      stream.on('error', () => res.destroy());
      stream.pipe(res);
    } catch {
      next();
    }
  });
}
const source = fileURLToPath(new URL('../../media/movies/', import.meta.url));
async function packedMedia() {
  const names = (await readdir(source)).filter(name => /\.(mp4|vtt|srt|png)$/.test(name)).sort();
  const films = names.filter(name => name.endsWith('.mp4')).map(name => name.slice(0,-4));
  for (const id of films) {
    for (const ext of Object.keys(types)) {
      if (!names.includes(id + '.' + ext)) throw Error('Movie export incomplete: ' + id + '.' + ext);
    }
  }
  const digest = createHash('sha256');
  const files = [];
  for (const name of names) {
    const data = await readFile(join(source, name));
    const hash = createHash('sha256').update(data).digest('hex');
    digest.update(name + '\0' + hash + '\n');
    files.push({ name, data });
  }
  return { files, directory: 'media/movies/' + digest.digest('hex').slice(0,16) + '/' };
}

/** The release and its player ship together. Each change to media bytes produces a new URL. */
export function movieMedia() {
  let assets;
  return {
    name: 'bundled-movie-media',
    async config(_config, { command }) {
      if (command === 'build') assets = await packedMedia();
      return { define: {
        'import.meta.env.VITE_BUNDLED_MOVIE_DIR': JSON.stringify(assets?.directory ?? 'media/movies/'),
      } };
    },
    configureServer: addMiddleware,
    generateBundle() {
      for (const { name, data } of assets.files) {
        this.emitFile({ type: 'asset', fileName: assets.directory + name, source: data });
      }
    },
  };
}
