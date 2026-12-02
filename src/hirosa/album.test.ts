import { afterEach, expect, it, vi } from 'vitest';
import { SILHOUETTES } from './catalog';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

it('原作の作品だけを検査して読み、原作の保存をそのまま残す', async () => {
  const data = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => data.set(k, v),
  });
  const { today, loadAlbum, saveWork } = await import('./album');
  const sourceAlbum = JSON.stringify({
    date: today(),
    items: [
      { id: 'kotori', sizes: [4, 4, 4, 4, 1, 1], flower: true },
      { id: 'kotori', sizes: [9], flower: true },
      { id: 'bad-id', sizes: [1] },
    ],
  });
  data.set('hirosaNoTane.album', sourceAlbum);
  data.set(
    'hirosaNoTane.progress',
    JSON.stringify({ counts: [2, 9, -2], seen: [['kotori', 'invented'], [], []] })
  );
  const imported = loadAlbum();
  expect(imported.counts).toEqual([2, 3, 0]);
  expect(imported.seen).toEqual(['kotori']);
  expect(imported.works).toHaveLength(1);
  saveWork(SILHOUETTES[0], [4, 4, 4, 4, 1, 1]);
  expect(loadAlbum().works).toHaveLength(2);
  expect(loadAlbum().works[1].flower).toBe(true);
  expect(data.get('hirosaNoTane.album')).toBe(sourceAlbum);
});

it('保存が拒否されても同じページで作品と次のコースを引き継ぐ', async () => {
  vi.stubGlobal('localStorage', {
    getItem: () => null,
    setItem: () => {
      throw Error('quota');
    },
  });
  const { loadAlbum, nextPicture, saveWork } = await import('./album');
  for (let i = 0; i < 3; i++) saveWork(SILHOUETTES[0], [4, 4, 4, 4, 1, 1]);
  const book = loadAlbum();
  expect(book.works).toHaveLength(3);
  expect(book.works.filter((work) => work.flower)).toHaveLength(1);
  expect(nextPicture(SILHOUETTES[0], book, () => 0).level).toBe(2);
});
