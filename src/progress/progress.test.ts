import { afterEach, describe, expect, it, vi } from 'vitest';
import { PORTAL_KEY, PortalProgress } from './index';
import { parseBackup } from './evidence';

class MemoryStorage implements Storage {
  private items = new Map<string, string>();
  failWrite = false;
  get length() {
    return this.items.size;
  }
  key(i: number) {
    return [...this.items.keys()][i] ?? null;
  }
  getItem(key: string) {
    return this.items.get(key) ?? null;
  }
  removeItem(key: string) {
    this.items.delete(key);
  }
  clear() {
    this.items.clear();
  }
  setItem(key: string, value: string) {
    if (this.failWrite) throw new Error('storage limit');
    this.items.set(key, value);
  }
}
const at = (days: number) => new Date(2026, 10, 1 + days, 12).getTime();
const make = (s = new MemoryStorage(), clock = () => at(0)) => new PortalProgress(s, clock, () => []);
afterEach(() => vi.unstubAllGlobals());

describe('presentation and evidence', () => {
  it('records first exposure even without an answer, including after reload', () => {
    const storage = new MemoryStorage();
    make(storage).open('turn', { level: 'applied' });
    const reloaded = make(storage);
    reloaded.open('turn', { level: 'applied', at: at(1) });
    reloaded.answer('turn', true, false, 'B', { at: at(1) });
    expect(reloaded.summary()).toMatchObject({
      seen: 1,
      completed: 1,
      independent: 0,
      attempts: 1,
      reviewed: 1,
    });
  });
  it('keeps the first and last answers, attempts and cumulative hints through retries', () => {
    const p = make();
    p.open('angle', { level: 'basic' });
    p.answer('angle', false, false, '150°');
    p.support('angle', 2);
    p.answer('angle', true, false, '30°', { confidence: 'unsure' });
    p.support('angle', 1);
    expect(parseBackup(p.exportJSON()).episodes[0]).toMatchObject({
      firstAnswer: '150°',
      lastAnswer: '30°',
      firstCorrect: false,
      correct: true,
      hintLevel: 2,
      checks: 2,
      supported: true,
      confidence: 'unsure',
    });
    expect(p.summary()).toMatchObject({ supported: 1, independent: 0 });
  });
  it('protects successful evidence after a later exploratory hint', () => {
    const p = make();
    p.open('X');
    p.answer('X', true, false, '4');
    p.support('X', 2);
    expect(p.summary()).toMatchObject({ independent: 1, supported: 0 });
  });
  it('separates versions and seeds and never treats untracked checks or experiences as independent', () => {
    const p = make();
    p.open('X', { version: 1 });
    p.open('X', { version: 2, seed: 'a', level: 'applied' });
    p.answer('X', true, false);
    p.open('X', { version: 2, seed: 'b', level: 'applied' });
    p.answer('X', true, false);
    p.answer('Z', true, false);
    p.open('Y', { level: 'experience' });
    p.answer('Y', true, false);
    expect(p.summary()).toMatchObject({ seen: 3, independent: 1, completed: 3 });
  });
  it('filters summaries and recommendations by catalog IDs', () => {
    const p = make();
    p.open('A');
    p.answer('A', true, false);
    p.open('B');
    expect(p.summary(['B'])).toMatchObject({ seen: 1, independent: 0 });
    expect(p.recommend(['C', 'A'])).toBe('C');
    expect(p.recommend([])).toBeUndefined();
  });
  it('establishes skill evidence from five distinct basic/applied items and two new later-day items', () => {
    const p = make(),
      ids = Array.from({ length: 8 }, (_, i) => 'q' + i);
    for (let i = 0; i < 5; i++) {
      p.open(ids[i], { level: 'basic', at: at(0) });
      p.answer(ids[i], i !== 0, false);
      if (i < 4) expect(p.skillState(ids)).toBe('practising');
    }
    expect(p.skillState(ids)).toBe('initial');
    for (const [i, d] of [
      [5, 6],
      [6, 7],
      [7, 8],
    ]) {
      p.open(ids[i], { level: 'transfer', at: at(d) });
      p.answer(ids[i], true, false, undefined, { at: at(d) });
    }
    expect(p.skillState(ids)).toBe('reviewed');
  });
  it('requires two distinct first wrong answers before suggesting a prerequisite', () => {
    const p = make();
    p.open('A');
    p.answer('A', false, false);
    p.answer('A', false, false);
    expect(p.needsPrerequisite(['A', 'B'])).toBe(false);
    p.open('B');
    p.answer('B', false, false);
    expect(p.needsPrerequisite(['A', 'B'])).toBe(true);
    p.open('C');
    p.answer('C', true, false);
    expect(p.needsPrerequisite(['A', 'B', 'C'])).toBe(false);
  });
  it('schedules 1, 3, 7, 14 calendar days without early reviews postponing a due date', () => {
    let d = 0;
    const p = make(new MemoryStorage(), () => at(d));
    const solve = () => {
      p.open('net', { level: 'basic' });
      p.answer('net', true, false);
    };
    solve();
    expect(p.due()).toEqual([]);
    for (const next of [1, 4, 11, 25]) {
      if (next > 1) {
        d = next - 1;
        solve();
        expect(p.due()).toEqual([]);
      }
      d = next;
      expect(p.due()).toEqual(['net']);
      solve();
    }
    d = 26;
    p.open('net');
    p.answer('net', false, false);
    d = 27;
    expect(p.due()).toEqual(['net']);
  });
});

describe('migration and backup', () => {
  it('copies v1 evidence once, preserving sources and not inventing unknown first outcomes', () => {
    const store = new MemoryStorage();
    vi.stubGlobal('localStorage', store);
    store.setItem(
      'katachi-planet:prototype:v1',
      JSON.stringify({ version: 1, completed: { 'puzzle-turn': '星' } })
    );
    const raw = JSON.stringify({
      version: 1,
      attempts: [
        {
          attemptId: 'a-1',
          taskId: 'preschool-P10-03',
          taskVersion: 1,
          level: 'basic',
          firstAnswer: { kind: 'position', cell: 4 },
          checks: 2,
          hintLevel: 1,
          supportUsed: false,
          correct: true,
          firstAt: 1,
          at: 2,
        },
      ],
    });
    store.setItem('katachi-planet:learning:v1', raw);
    const p = new PortalProgress(store),
      twice = new PortalProgress(store);
    expect(p.summary()).toMatchObject({
      completed: 2,
      independent: 0,
      supported: 1,
      legacyCompleted: 1,
    });
    const backup = parseBackup(twice.exportJSON());
    expect(backup.episodes).toHaveLength(2);
    expect(backup.episodes.find((e) => e.source === 'v1')).toMatchObject({
      openedAt: 1,
      updatedAt: 2,
      firstCorrect: null,
    });
    p.reset();
    expect(new PortalProgress(store).summary().seen).toBe(0);
    expect(store.getItem('katachi-planet:learning:v1')).toBe(raw);
    expect(store.getItem('katachi-planet:prototype:v1')).toContain('puzzle-turn');
  });
  it('merges a backup without duplicating answers and keeps the original on invalid input', () => {
    const source = make();
    source.open('a');
    source.answer('a', true, false);
    const dest = make();
    dest.open('b');
    dest.importJSON(source.exportJSON());
    dest.importJSON(source.exportJSON());
    const before = dest.exportJSON();
    expect(dest.summary()).toMatchObject({ seen: 2, independent: 1 });
    expect(() => dest.importJSON(before.replace('"version":2', '"version":42'))).toThrow();
    expect(dest.exportJSON()).toBe(before);
    expect(() => dest.importJSON(before.replace('"checks":1', '"checks":-1'))).toThrow();
    expect(dest.exportJSON()).toBe(before);
  });
  it('carries support across re-imports of earlier states of an episode', () => {
    const src = make(),
      dest = make();
    src.open('x');
    src.support('x', 1);
    dest.importJSON(src.exportJSON());
    src.answer('x', true, false, undefined, { at: at(1) });
    dest.importJSON(src.exportJSON());
    expect(dest.summary()).toMatchObject({ completed: 1, supported: 1, independent: 0 });
  });
  it('isolates writes from two open tabs and rejects invalid backups with conflicting episode identity', () => {
    const storage = new MemoryStorage(),
      a = make(storage),
      b = make(storage);
    a.open('a');
    b.open('b');
    a.answer('a', true, false);
    b.answer('b', true, true);
    expect(a.summary()).toMatchObject({ seen: 2, completed: 2, supported: 1 });
    const raw = b.exportJSON();
    expect(() => a.importJSON(raw.replace('"taskId":"a"', '"taskId":"b"'))).toThrow();
    expect(a.exportJSON()).toBe(raw);
  });
  it('falls back on quota error, exports memory records and retries saving pending episodes', () => {
    const s = new MemoryStorage(),
      p = make(s);
    p.open('a');
    s.failWrite = true;
    p.answer('a', true, false);
    expect(p.persistent).toBe(false);
    expect(parseBackup(p.exportJSON()).episodes[0].correct).toBe(true);
    s.failWrite = false;
    expect(p.persistent).toBe(true);
    expect(make(s).summary().independent).toBe(1);
  });
  it('handles unavailable or damaged storage without overwriting a damaged backup', () => {
    const damaged = new MemoryStorage();
    damaged.setItem(PORTAL_KEY, '{bad');
    const p = make(damaged);
    p.open('a');
    p.answer('a', true, false);
    expect(p.persistent).toBe(false);
    expect(damaged.getItem(PORTAL_KEY)).toBe('{bad');
    expect(p.summary().completed).toBe(1);
    const denied = new MemoryStorage();
    denied.failWrite = true;
    const q = make(denied);
    q.open('a');
    q.answer('a', true, true);
    expect(q.summary().supported).toBe(1);
    expect(q.persistent).toBe(false);
    denied.failWrite = false;
    expect(q.persistent).toBe(true);
    expect(make(denied).summary().supported).toBe(1);
  });
  it('rejects internally contradictory outcomes without partially importing them', () => {
    const p = make();
    p.open('x');
    p.answer('x', true, false, 'yes');
    const source = JSON.parse(p.exportJSON());
    for (const change of [{ correct: false }, { checks: 2 }, { lastAnswer: 'no' }]) {
      const e = { ...source.episodes[0], ...change };
      expect(() => p.importJSON(JSON.stringify({ ...source, episodes: [e] }))).toThrow();
      expect(p.summary().independent).toBe(1);
    }
  });
  it('merges a later answer even in the same millisecond and retains earlier support', () => {
    const a = make(),
      b = make();
    a.open('q');
    a.support('q', 1);
    b.importJSON(a.exportJSON());
    a.answer('q', true, false, 'A');
    b.importJSON(a.exportJSON());
    expect(b.summary()).toMatchObject({ completed: 1, supported: 1, independent: 0 });
  });
  it('keeps the previous disk backup on a failed import write, then persists the merged record after recovery', () => {
    const storage = new MemoryStorage(),
      a = make(storage),
      b = make();
    a.open('local');
    b.open('imported');
    b.answer('imported', true, false);
    storage.failWrite = true;
    a.importJSON(b.exportJSON());
    expect(a.persistent).toBe(false);
    expect(make(storage).summary().seen).toBe(1);
    storage.failWrite = false;
    expect(a.persistent).toBe(true);
    expect(make(storage).summary().seen).toBe(2);
  });
});
