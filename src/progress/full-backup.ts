import { normalizeBase, readBase, type BaseSave } from '../base-storage';
import { normalizeWorkshop, readWorkshop, type WorkshopSave } from '../workshop-storage';
import {
  normalizeLearningRecords,
  readLearningRecords,
  type LearningRecords,
} from '../learning/records';
import { normalizeAlbum, loadAlbum, type Scrapbook } from '../hirosa/album';
import { readProgress, type Progress } from '../storage';
import {
  loadDaily,
  movieViews,
  validPlan,
  validViews,
  type DailyPlan,
  type MovieVisit,
} from '../daily/session';
import { parseBackup, validId, type Backup } from './evidence';
import { portalProgress } from './index';
import type { ResumeVariant } from '../portal/resume';
import { commitRestore, keys, withRestoreLock } from './restore-transaction';

export interface FullBackup {
  format: 'katachi-planet/full';
  version: 1;
  at: number;
  progress: Backup;
  stars: Progress;
  works: WorkshopSave;
  entry: LearningRecords;
  base: BaseSave;
  album: Scrapbook;
  plan: DailyPlan | null;
  movies: MovieVisit[];
  prefs: { grade: string; skill: string } | null;
  resume: string | null;
  resumeSeed?: ResumeVariant | null;
  terms?: 'easy' | 'standard' | null;
  ruby: 'on' | 'off' | null;
}
const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
function stable(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stable);
  if (!object(value)) return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((k) => [k, stable(value[k])])
  );
}
function matches(a: unknown, b: unknown) {
  return JSON.stringify(stable(a)) === JSON.stringify(stable(b));
}
const fail = () => {
  throw Error('ファイルの 形式や 保存した 内容を たしかめてください。');
};
export function parseFullBackup(text: string): FullBackup {
  const x = JSON.parse(text);
  if (
    !object(x) ||
    x.format !== 'katachi-planet/full' ||
    x.version !== 1 ||
    typeof x.at !== 'number' ||
    !Number.isSafeInteger(x.at) ||
    x.at < 0 ||
    x.at >= 8.64e15
  )
    return fail();
  const progress = parseBackup(JSON.stringify(x.progress));
  if (
    !object(x.stars) ||
    x.stars.version !== 1 ||
    !object(x.stars.completed) ||
    !Object.entries(x.stars.completed).every(
      ([id, label]) => validId(id) && id.length < 100 && typeof label === 'string' && label.length < 100
    ) ||
    !object(x.works) ||
    !object(x.base) ||
    !object(x.entry) ||
    !Array.isArray(x.entry.attempts) ||
    !object(x.album) ||
    typeof x.album.date !== 'string' ||
    !/^\d{4}-\d{1,2}-\d{1,2}$/.test(x.album.date)
  )
    return fail();
  const works = normalizeWorkshop(x.works),
    base = normalizeBase(x.base);
  const entry = normalizeLearningRecords(x.entry),
    album = normalizeAlbum(x.album, x.album.date);
  if (
    !matches(x.works, works) ||
    !matches(x.base, base) ||
    !matches(x.album, album) ||
    !entry ||
    x.entry.attempts.length !== entry.attempts.length
  )
    return fail();
  const originals = new Map(x.entry.attempts.filter(object).map((a) => [a.attemptId, a]));
  if (
    !entry.attempts.every((a) => {
      const old = originals.get(a.attemptId);
      return old && matches({ ...old, firstAt: old.firstAt ?? old.at }, a);
    })
  )
    return fail();
  if (
    (x.plan !== null && !validPlan(x.plan)) ||
    !validViews(x.movies) ||
    (x.ruby !== null && x.ruby !== 'on' && x.ruby !== 'off') ||
    (x.resume !== null && !validId(x.resume)) ||
    (x.terms != null && x.terms !== 'easy' && x.terms !== 'standard') ||
    (x.resumeSeed != null &&
      (!object(x.resumeSeed) ||
        !validId(x.resumeSeed.id) ||
        typeof x.resumeSeed.seed !== 'string' ||
        x.resumeSeed.seed.length > 128 ||
        (x.resumeSeed.dailyDay != null && !Number.isSafeInteger(x.resumeSeed.dailyDay)))) ||
    (x.prefs !== null &&
      (!object(x.prefs) ||
        typeof x.prefs.grade !== 'string' ||
        x.prefs.grade.length > 32 ||
        typeof x.prefs.skill !== 'string' ||
        x.prefs.skill.length > 32))
  )
    return fail();
  return { ...x, works, base, album, entry, progress } as FullBackup;
}

export function exportFullBackup(storage?: Storage): FullBackup {
  const get = (key: string) => {
    try {
      return (storage ?? globalThis.localStorage).getItem(key);
    } catch {
      return null;
    }
  };
  // A newer in-memory album can exist after quota failure. The old saved date
  // still matters when today's gallery has no pictures of its own.
  const live = loadAlbum();
  const saved = get(keys.album),
    previous = saved ? JSON.parse(saved) : null;
  const album = previous && previous.date !== live.date && live.works.length === 0 ? previous : live;
  const rawPrefs = get(keys.prefs),
    rawSeed = get(keys.resumeSeed);
  const snapshot: FullBackup = {
    format: 'katachi-planet/full',
    version: 1,
    at: Date.now(),
    progress: parseBackup(portalProgress.exportJSON()),
    stars: readProgress(),
    works: readWorkshop(),
    base: readBase({ completedCount: Number.MAX_SAFE_INTEGER }),
    entry: readLearningRecords(),
    album,
    plan: loadDaily() ?? null,
    movies: movieViews(),
    prefs: rawPrefs ? JSON.parse(rawPrefs) : null,
    resume: get(keys.resume),
    resumeSeed: rawSeed ? JSON.parse(rawSeed) : null,
    terms: get(keys.terms) as FullBackup['terms'],
    ruby: get(keys.ruby) as FullBackup['ruby'],
  };
  return parseFullBackup(JSON.stringify(snapshot));
}

export async function restoreFullBackup(backup: FullBackup, storage = localStorage) {
  const b = parseFullBackup(JSON.stringify(backup));
  const epoch =
    globalThis.crypto?.randomUUID?.() ??
    Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  const json = (x: unknown) => (x === null ? null : JSON.stringify(x));
  await withRestoreLock(() =>
    commitRestore(
      storage,
      [
        [keys.stars, json(b.stars)],
        [keys.entry, json(b.entry)],
        [keys.works, json(b.works)],
        [keys.base, json(b.base)],
        [keys.album, json(b.album)],
        [keys.plan, json(b.plan)],
        [keys.movies, json(b.movies)],
        [keys.prefs, json(b.prefs)],
        [keys.resume, b.resume],
        [keys.resumeSeed, json(b.resumeSeed ?? null)],
        [keys.terms, b.terms ?? null],
        [keys.ruby, b.ruby],
        [keys.head, json({ ...b.progress, epoch })],
      ],
      epoch
    )
  );
}
export const backupCounts = (b: FullBackup) => ({
  stars: Object.keys(b.stars.completed).length,
  exercises: b.progress.episodes.length,
  works: Object.keys(b.works.creations).length,
  base: Object.keys(b.base.placements).length,
  album: b.album.works.length,
});
