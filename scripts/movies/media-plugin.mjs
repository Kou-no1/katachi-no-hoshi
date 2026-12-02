import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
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
    const match = path.match(/\/media\/movies\/(turn|area-perimeter|cube-net)\.(mp4|vtt|srt|png)$/);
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
export const movieMedia = () => ({
  name: 'local-movie-media',
  configureServer: addMiddleware,
  configurePreviewServer: addMiddleware,
});
