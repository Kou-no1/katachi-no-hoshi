import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';
const server = await createServer({
  configFile: false,
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false, ws: false },
  logLevel: 'error',
});
try {
  const { cardArt, previewKinds } = await server.ssrLoadModule('/src/portal/card-art.ts');
  const folder = new URL('../public/card-previews/', import.meta.url);
  if (process.argv.includes('--write')) await mkdir(folder, { recursive: true });
  for (const kind of previewKinds) {
    const path = new URL(kind + '.svg', folder),
      svg = cardArt(kind) + '\n';
    if (process.argv.includes('--write')) await writeFile(path, svg);
    else if ((await readFile(path, 'utf8')).replaceAll('\r\n', '\n') !== svg)
      throw Error(kind + ' の静止画を node scripts/card-posters.mjs --write で更新してください');
  }
} finally {
  await server.close();
}
