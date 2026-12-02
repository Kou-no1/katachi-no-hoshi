import { COLORS, SILHOUETTES, type Silhouette } from './catalog';
import { cellsOf } from './logic';

export interface Work {
  id: string;
  sizes: number[];
  flower: boolean;
}
export interface Scrapbook {
  version: 1;
  counts: number[];
  seen: string[];
  date: string;
  works: Work[];
}
const KEY = 'katachi-planet:hirosa:album:v1';
const byId = new Map(SILHOUETTES.map((p) => [p.id, p]));
let memory: Scrapbook | undefined;
let memoryOnly = false;
export function today() {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-');
}
function object(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}
export function normalizeAlbum(raw: unknown, date: string): Scrapbook {
  const record = object(raw);
  const counts = Array.isArray(record.counts) ? record.counts : [];
  const seen = Array.isArray(record.seen) ? record.seen.flat() : [];
  const works: Work[] = [];
  if (record.date === date && Array.isArray(record.works)) {
    for (const rawItem of record.works.slice(-100)) {
      const item = object(rawItem);
      const picture = typeof item.id === 'string' && byId.get(item.id);
      if (!picture || !Array.isArray(item.sizes) || item.sizes.length !== cellsOf(picture.rows).length)
        continue;
      if (item.sizes.every((n) => Number.isInteger(n) && Object.hasOwn(COLORS, n))) {
        works.push({ id: picture.id, sizes: [...item.sizes], flower: item.flower === true });
      }
    }
  }
  return {
    version: 1,
    date,
    works,
    counts: [0, 1, 2].map((i) =>
      Number.isInteger(counts[i]) ? Math.min(3, Math.max(0, counts[i])) : 0
    ),
    seen: [...new Set(seen.filter((id): id is string => typeof id === 'string' && byId.has(id)))],
  };
}
function read(key: string): unknown {
  const raw = localStorage.getItem(key);
  if (!raw || raw.length > 1_000_000) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
export function loadAlbum(): Scrapbook {
  const date = today();
  if (memoryOnly && memory) return normalizeAlbum(memory, date);
  try {
    const current = object(read(KEY));
    if (current.version === 1) return normalizeAlbum(current, date);
    // Only import pictures and flower counts visible on this origin.
    const progress = object(read('hirosaNoTane.progress'));
    const album = object(read('hirosaNoTane.album'));
    return normalizeAlbum({ ...progress, date: album.date, works: album.items }, date);
  } catch {
    return normalizeAlbum(memory, date);
  }
}
export function saveWork(picture: Silhouette, sizes: number[]): Scrapbook {
  const book = loadAlbum();
  const index = picture.level - 1;
  const flower = book.counts[index] === 2;
  book.counts[index] = Math.min(3, book.counts[index] + 1);
  if (!book.seen.includes(picture.id)) book.seen.push(picture.id);
  book.works = [...book.works.slice(-99), { id: picture.id, sizes, flower }];
  memory = book;
  try {
    localStorage.setItem(KEY, JSON.stringify(book));
    memoryOnly = false;
  } catch {
    memoryOnly = true;
  }
  return book;
}
export function nextPicture(current: Silhouette, album: Scrapbook, random: () => number): Silhouette {
  const level = album.counts[current.level - 1] < 3 ? current.level : Math.min(3, current.level + 1);
  const mixed = album.counts[2] === 3;
  const candidates = SILHOUETTES.filter((p) => p.id !== current.id && (mixed || p.level === level));
  const unseen = candidates.filter((p) => !album.seen.includes(p.id));
  const pool = unseen.length ? unseen : candidates;
  return pool[Math.floor(random() * pool.length)];
}
