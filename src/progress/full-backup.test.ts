import { describe, expect, it, vi } from 'vitest';
import { saveProgress } from '../storage';
import { exportFullBackup, parseFullBackup, restoreFullBackup, type FullBackup } from './full-backup';
import { FULL_JOURNAL, keys, recoverInterruptedRestore } from './restore-transaction';
import { PortalProgress } from './index';
import { parseBackup, stampLevel } from './evidence';

class Memory implements Storage {
  values = new Map<string, string>();
  failKey?: string;
  get length() {
    return this.values.size;
  }
  key(n: number) {
    return [...this.values.keys()][n] ?? null;
  }
  clear() {
    this.values.clear();
  }
  getItem(k: string) {
    return this.values.get(k) ?? null;
  }
  removeItem(k: string) {
    this.values.delete(k);
  }
  setItem(k: string, v: string) {
    if (this.failKey === k) {
      this.failKey = undefined;
      throw Error('quota');
    }
    this.values.set(k, v);
  }
}
const fixture = (): FullBackup => ({
  format: 'katachi-planet/full',
  version: 1,
  at: 100,
  progress: { version: 2, migratedV1: true, episodes: [] },
  stars: { version: 1, completed: { 'puzzle-turn': '回転' } },
  works: { version: 1, drafts: { free: [] }, creations: { free: [{ x: 0, y: 0, z: 0 }] } },
  base: { version: 1, theme: 'grass', placements: { free: { x: 1, z: 1, rotation: 3 } } },
  entry: { version: 1, attempts: [] },
  album: {
    version: 1,
    date: '2026-12-3',
    counts: [1, 0, 0],
    seen: ['kotori'],
    works: [{ id: 'kotori', flower: false, sizes: [1, 1, 1, 1, 1, 1] }],
  },
  prefs: null,
  ruby: 'on',
  terms: 'standard',
  resumeSeed: { id: 'puzzle-turn', seed: '2' },
  resume: 'puzzle-turn',
  plan: null,
  movies: [{ id: 'turn', at: 100 }],
});
describe('complete learner backup', () => {
  it('round-trips creations, base rotation, album, record and settings, without duplicating a second import', async () => {
    const store = new Memory(),
      p = new PortalProgress(
        store,
        () => 200,
        () => [],
      );
    p.open('puzzle-turn');
    p.answer('puzzle-turn', true, false, '1');
    const backup = fixture();
    backup.progress = JSON.parse(p.exportJSON());
    const incoming = parseFullBackup(JSON.stringify(backup));
    expect(incoming).toEqual(backup);
    store.setItem('unrelated', 'keep');
    await restoreFullBackup(incoming, store);
    await restoreFullBackup(incoming, store);
    expect(
      new PortalProgress(
        store,
        () => 200,
        () => [],
      ).history(),
    ).toHaveLength(1);
    for (const item of ['works', 'base', 'album', 'entry', 'stars', 'movies'] as const)
      expect(JSON.parse(store.getItem(keys[item])!)).toEqual(backup[item]);
    expect(store.getItem('unrelated')).toBe('keep');
    expect(store.getItem(keys.ruby)).toBe('on');
    expect(JSON.parse(store.getItem(keys.resumeSeed)!)).toEqual(backup.resumeSeed);
    expect(store.getItem(keys.terms)).toBe('standard');
  });
  it('restores the saved specialty route, observations, legacy stars and two actual repeats after reload', async () => {
    const target = new Memory(),
      source = new Memory();
    let at = 1;
    const p = new PortalProgress(
      source,
      () => at,
      () => [],
    );
    p.complete('box-1');
    for (const time of [10, 20]) {
      at = time;
      p.open('box-1');
      p.complete('box-1');
    }
    p.open('jr-proof', { seed: 'proof:3' });
    p.geometryStep('jr-proof', 'theorem', 'ASA', true);
    p.answer('jr-proof', true, false, '結論');
    p.geometryStep('jr-proof', 'self', '見直した');
    const b = fixture();
    b.progress = parseBackup(p.exportJSON());
    b.resume = 'jr-proof';
    b.resumeSeed = { id: 'jr-proof', seed: 'proof:3', dailyDay: 0 };
    b.plan = {
      version: 1,
      day: 0,
      steps: [{ id: 'jr-proof', seed: 'proof:3', role: 'check', status: 'done' }],
    };
    await restoreFullBackup(parseFullBackup(JSON.stringify(b)), target);
    const reloaded = new PortalProgress(target).history();
    expect(stampLevel(reloaded, 'box-1')).toBe(3);
    expect(reloaded.find((e) => e.taskId === 'jr-proof')?.geometry?.self?.value).toBe('見直した');
    expect(JSON.parse(target.getItem(keys.plan)!)).toEqual(b.plan);
    expect(JSON.parse(target.getItem(keys.resumeSeed)!)).toEqual(b.resumeSeed);
  });
  it('rejects invalid geometry, duplicate episodes, broken albums, and unexpected application types before mutation', async () => {
    const mutations: ((b: FullBackup) => void)[] = [
      (b) => {
        b.works.creations.free[0].y = 2;
      },
      (b) => {
        b.base.placements.free!.rotation = 6 as 0;
      },
      (b) => {
        b.album.works[0].sizes.pop();
      },
      (b) => {
        b.movies.push({ ...b.movies[0] });
      },
      (b) => {
        b.plan = {} as FullBackup['plan'];
      },
      (b) => {
        b.progress.version = 3 as 2;
      },
    ];
    const store = new Memory();
    store.setItem(keys.stars, 'original');
    for (const mutate of mutations) {
      const b = fixture();
      mutate(b);
      await expect(restoreFullBackup(b, store)).rejects.toThrow();
    }
    expect([...store.values]).toEqual([[keys.stars, 'original']]);
  });
  it('restores every old value on a partial write failure', async () => {
    const store = new Memory();
    store.setItem(keys.stars, 'old stars');
    store.setItem(keys.base, 'old base');
    store.setItem('else', 'keep');
    const before = new Map(store.values);
    store.failKey = keys.movies;
    await expect(restoreFullBackup(fixture(), store)).rejects.toThrow('quota');
    expect(store.values).toEqual(before);
  });
  it('recovers a journal before the head commit and preserves a completed replacement', () => {
    const store = new Memory();
    const journal = JSON.stringify({
      epoch: 'new',
      old: [
        [keys.stars, 'original'],
        [keys.head, null],
      ],
    });
    store.setItem(keys.stars, 'partial');
    store.setItem(FULL_JOURNAL, journal);
    recoverInterruptedRestore(store);
    expect(store.getItem(keys.stars)).toBe('original');
    store.setItem(keys.stars, 'new stars');
    store.setItem(FULL_JOURNAL, journal);
    store.setItem(keys.head, JSON.stringify({ epoch: 'new' }));
    recoverInterruptedRestore(store);
    expect(store.getItem(keys.stars)).toBe('new stars');
    expect(store.getItem(FULL_JOURNAL)).toBeNull();
  });
  it('exports in-memory stars and work when the browser refuses persistence', () => {
    const s = new Memory();
    s.setItem = () => {
      throw Error('forbidden');
    };
    s.getItem = () => {
      throw Error('forbidden');
    };
    vi.stubGlobal('localStorage', s);
    try {
      expect(saveProgress(fixture().stars)).toBe(false);
      const saved = exportFullBackup(s);
      expect(saved.stars).toEqual(fixture().stars);
      expect(parseFullBackup(JSON.stringify(saved))).toEqual(saved);
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it('does not apply unknown storage keys from a damaged journal', () => {
    const store = new Memory();
    store.setItem('another-app', 'safe');
    store.setItem(FULL_JOURNAL, JSON.stringify({ epoch: 'bad', old: [['another-app', 'replacement']] }));
    expect(() => recoverInterruptedRestore(store)).toThrow();
    expect(store.getItem('another-app')).toBe('safe');
  });
});
