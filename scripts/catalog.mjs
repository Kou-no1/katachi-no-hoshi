import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false },
  logLevel: 'error',
});
try {
  const { TASKS } = await server.ssrLoadModule('/src/portal/catalog.ts');
  const { MOVIES } = await server.ssrLoadModule('/src/movies/catalog.ts');
  const { seniorCourses } = await server.ssrLoadModule('/src/senior/catalog.ts');
  const row =
    '基準課題 ' +
    TASKS.length +
    ' 系統（既存 ' +
    TASKS.filter((t) => t.lab !== 'senior').length +
    '、高校 ' +
    TASKS.filter((t) => t.lab === 'senior').length +
    '）。動画 ' +
    MOVIES.length +
    ' 本、うち MP4 ' +
    MOVIES.filter((m) => m.mp4).length +
    ' 本。';
  const counts = seniorCourses.map((c) => c.name + ' ' + c.families.length).join(' ／ ');
  const start = '<!-- catalog:start -->',
    end = '<!-- catalog:end -->';
  for (const file of ['README.md', 'docs/PORTAL.md']) {
    const before = await readFile(file, 'utf8'),
      a = before.indexOf(start),
      b = before.indexOf(end);
    if (a < 0 || b < a) throw Error(file + ' にカタログ表示欄がありません');
    const next =
      before.slice(0, a) + [start, row, '', counts, end].join('\n') + before.slice(b + end.length);
    if (process.argv.includes('--write')) await writeFile(file, next);
    else if (before.replaceAll('\r\n', '\n') !== next.replaceAll('\r\n', '\n'))
      throw Error(file + ' の集計を npm run catalog:write で更新してください');
  }
  console.log(row + ' ' + counts);
} finally {
  await server.close();
}
