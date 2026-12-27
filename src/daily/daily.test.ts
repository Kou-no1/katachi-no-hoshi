import { afterEach, describe, expect, it, vi } from 'vitest';
import { PortalProgress } from '../progress';
import { dueFigures, parseBackup, type Episode } from '../progress/evidence';
import { ELEMENTARY_TASKS } from '../elementary/catalog';
import { MOVIES } from '../movies/catalog';
import { TASKS } from '../portal/catalog';
import { currentDailyStep, makePlan, reconcile, relatedChecks, stepHref, stepTitle } from './planner';
import { learningReport } from './report';
import { dailyMovieExit } from './movie-exit';
import {
  localDay,
  loadDaily,
  markMovieWatched,
  movieViews,
  resetDailyRecords,
  saveDaily,
  type DailyPlan,
} from './session';

const at = (days: number, h = 12) => new Date(2026, 10, 9 + days, h).getTime();
class Store implements Storage {
  data = new Map<string, string>();
  get length() {
    return this.data.size;
  }
  clear() {
    this.data.clear();
  }
  key(n: number) {
    return [...this.data.keys()][n] ?? null;
  }
  setItem(k: string, v: string) {
    this.data.set(k, v);
  }
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
}
afterEach(() => vi.unstubAllGlobals());
const make = () =>
  new PortalProgress(
    new Store(),
    () => at(0),
    () => []
  );
const family = ELEMENTARY_TASKS[0];
function answer(p: PortalProgress, seed: string, day: number, right: boolean, support = false) {
  p.open(family.id, { version: 1, seed, at: at(day), eligible: true, level: 'basic' });
  p.answer(family.id, right, support, 'test', { at: at(day) });
}
describe('generated diagrams and individual review', () => {
  it('canonicalises equivalent seeds at creation and when importing raw history', () => {
    const p = make();
    answer(p, '0', 0, false);
    answer(p, String(family.variantCount), 1, true);
    const result = learningReport(p.history(), [], at(1));
    expect(result).toMatchObject({ fresh: 0, related: 0, repeat: 1, later: 1 });
    expect(p.history().map((e) => e.seed)).toEqual(['0', '0']);
    const raw = JSON.parse(p.exportJSON());
    raw.episodes[1].seed = String(family.variantCount);
    expect(parseBackup(JSON.stringify(raw)).episodes[1].seed).toBe('0');
    p.importJSON(JSON.stringify(raw));
    expect(p.history()).toHaveLength(2);
  });
  it('keeps an example separate and never awards fresh credit for an exposed figure', () => {
    const p = make();
    p.example(family.id, 'example');
    p.answer(family.id, true, false, '1');
    expect(p.history()[0]).toMatchObject({ mode: 'example', checks: 0 });
    expect(p.summary().seen).toBe(0);
    p.open(family.id, { mode: 'example', seed: '1', at: at(0) });
    answer(p, '1', 1, true);
    answer(p, '2', 2, true);
    answer(p, '3', 3, true, true);
    const result = learningReport(p.history(), [], at(3));
    expect(result).toMatchObject({
      examples: 2,
      fresh: 0,
      related: 1,
      repeat: 1,
      later: 1,
      supported: 1,
    });
  });
  it('preserves 1/3/7/14 day intervals separately for each variant', () => {
    const p = make();
    answer(p, '0', 0, true);
    answer(p, '1', 1, true);
    expect(dueFigures(p.history(), at(1)).map((e) => e.seed)).toEqual(['0']);
    answer(p, '0', 1, true);
    expect(dueFigures(p.history(), at(3)).map((e) => e.seed)).toEqual(['1']);
    for (const next of [4, 11, 25]) {
      expect(dueFigures(p.history(), at(next)).some((e) => e.seed === '0')).toBe(true);
      answer(p, '0', next, true);
      expect(dueFigures(p.history(), at(next + 1)).some((e) => e.seed === '0')).toBe(false);
    }
  });
  it.each(['supported', 'corrected'] as const)('avoids previously opened basic/check figures over 60 days (%s)', mode => {
    const p = make();
    p.open(family.id, { level: 'basic', at: at(0) });
    const example = p.history()[0];
    const history: Episode[] = [];
    const opened = new Set<string>();
    const tasks = new Set<string>();
    let repeats = 0, retries = 0;
    for (let day = 0; day < 60; day++) {
      const now = at(day);
      const plan = makePlan(history, [], now, { grade: '小1' });
      expect(plan.steps).toHaveLength(3);
      for (const { role, id, seed } of plan.steps) {
        const key = id + '/' + seed;
        if (role === 'retry') {
          expect(opened.has(key)).toBe(true);
          retries++;
        } else {
          expect(['basic', 'check']).toContain(role);
          if (opened.has(key)) repeats++;
        }
        opened.add(key);
        tasks.add(id);
        history.push({
          ...example, key: day + '/' + key, taskId: id, seed,
          version: ELEMENTARY_TASKS.find(task => task.id === id)?.version ?? 1,
          openedAt: now, updatedAt: now, checks: mode === 'supported' ? 1 : 2,
          supported: mode === 'supported', firstCorrect: mode === 'supported', correct: true,
          firstAnswer: mode === 'supported' ? '1' : '0', lastAnswer: '1',
        });
      }
    }
    expect(retries).toBe(59);
    expect(opened.size).toBe(121); // Three new diagrams, then two new ones per day.
    expect(repeats, mode + ' / ' + tasks.size + ' tasks').toBe(0);
  });
  it('excludes even unanswered figures when rebuilding a plan', () => {
    const p = make();
    const first = makePlan([], [], at(0));
    for (const step of first.steps) p.open(step.id, { seed: step.seed, at: at(0) });
    const next = makePlan(p.history(), [], at(0));
    expect(next.steps).toHaveLength(3);
    for (const step of next.steps) {
      expect(first.steps.some(old => old.id === step.id && old.seed === step.seed)).toBe(false);
    }
  });
  it('reserves the first due tile diagram and uses different warm-up and check tasks', () => {
    const p = make();
    const tile = 'el-missing-tiles';
    p.open(tile, { seed: '2', at: at(0), eligible: true, level: 'basic' });
    p.answer(tile, false, false, '0', { at: at(0) });
    const plan = makePlan(p.history(), [], at(2), { grade: '小1' });
    expect(plan.steps.map(s => s.role)).toEqual(['basic', 'retry', 'check']);
    const [different, retry, check] = plan.steps;
    expect(retry).toMatchObject({ id: tile, seed: '2' });
    expect(different.id).not.toBe(tile);
    expect(check.id).not.toBe(tile);
    expect(check.id).not.toBe(different.id);
    expect(stepHref(retry)).toContain('seed=2&view=check&daily=1');
    expect(new Set(plan.steps.map((s) => s.id + '/' + s.seed)).size).toBe(plan.steps.length);
  });
  it('starts with a different diagram from a familiar basic task before it becomes due', () => {
    const p = make();
    p.open('el-missing-tiles', { seed: '2', at: at(0), eligible: true, level: 'basic' });
    p.answer('el-missing-tiles', true, false, '2', { at: at(0) });
    const plan = makePlan(p.history(), [], at(0, 15), { grade: '小1' });
    expect(plan.steps.map(s => s.role)).toEqual(['basic', 'check', 'check']);
    expect(plan.steps[0].id).toBe('el-missing-tiles');
    expect(plan.steps[0].seed).not.toBe('2');
    expect(new Set(plan.steps.map(s => s.id)).size).toBe(3);
  });
  it('keeps the old seven-step schedule, including the related variant and exact retry', () => {
    vi.stubGlobal('localStorage', new Store());
    const plan: DailyPlan = { version: 1, day: localDay(at(1)), steps: [
      { role: 'related', id: 'el-missing-tiles', seed: '1', status: 'ready' },
      { role: 'basic', id: 'el-split-shape', seed: '3', status: 'ready' },
      { role: 'retry', id: 'el-missing-tiles', seed: '2', status: 'ready' },
      { role: 'basic', id: 'el-rectangle-area', seed: '1', status: 'ready' },
      { role: 'movie', id: 'tile-gap', seed: '', status: 'ready' },
      { role: 'check', id: 'preschool-P01-03', seed: '', status: 'ready' },
      { role: 'check', id: 'preschool-P01-04', seed: '', status: 'ready' },
    ] };
    saveDaily(plan);
    expect(reconcile(loadDaily()!, [], [])).toEqual(plan);
    expect(plan.steps.every(s => stepTitle(s))).toBe(true);
  });
  it('spaces an existing plan around skipped activities and resumes each exact unsolved diagram', () => {
    const tile = 'el-missing-tiles';
    const plan: DailyPlan = { version: 1, day: localDay(at(0)), steps: [
      { id: tile, role: 'related', seed: '1', status: 'done', startedAt: at(0) },
      { id: 'tile-gap', role: 'movie', seed: '', status: 'skipped' },
      { id: tile, role: 'retry', seed: '2', status: 'ready' },
      { id: 'el-split-shape', role: 'basic', seed: '0', status: 'ready' },
    ] };
    const [done, skipped, retry, different] = plan.steps;
    reconcile(plan, [], []);
    expect(plan.steps).toEqual([done, skipped, different, retry]);
    expect(currentDailyStep(plan)).toBe(different);
    different.status = 'done';
    different.startedAt = at(0, 13);
    expect(currentDailyStep(reconcile(plan, [], []))).toBe(retry);
    retry.status = 'done';
    expect(currentDailyStep(reconcile(plan, [], []))).toBeUndefined();
  });
  it('preserves an already opened retry even if a different activity is still available', () => {
    const plan: DailyPlan = { version: 1, day: localDay(at(0)), steps: [
      { id: 'el-missing-tiles', role: 'related', seed: '1', status: 'done', startedAt: at(0) },
      { id: 'el-missing-tiles', role: 'retry', seed: '2', status: 'opened', startedAt: at(0, 13) },
      { id: 'el-split-shape', role: 'basic', seed: '0', status: 'ready' },
    ] };
    const before = structuredClone(plan);
    expect(currentDailyStep(reconcile(plan, [], []))).toEqual(before.steps[1]);
    expect(plan).toEqual(before);
  });
  it('uses answer-reporting tasks for every video, including a film with a star-only suggested lab', () => {
    const pool = TASKS.filter(
      (t) => t.lab === 'lesson' || t.lab === 'preschool' || t.lab === 'elementary'
    );
    for (const film of MOVIES) {
      const order = relatedChecks(pool, film);
      expect(new Set(order)).toEqual(new Set(pool));
      if (pool.some((t) => t.id === film.taskId)) expect(order[0].id).toBe(film.taskId);
    }
    const hidden = MOVIES.find((m) => m.id === 'hidden-block')!;
    expect(hidden.taskId).toBe('blocks-lookout');
    const first = relatedChecks(pool, hidden)[0];
    expect(first.unit).toBe('P13');
    expect(first.lab).toBe('lesson');
    expect(stepTitle({ role: 'check', id: hidden.taskId, seed: '', status: 'opened' })).toBe('');
  });
  it('uses known figures when exhausted and still completes a saved four-question and movie plan', () => {
    const p = make();
    p.open(family.id, { level: 'basic', at: at(0) });
    const example = p.history()[0];
    const seen: Episode[] = [];
    for (const task of TASKS.filter(
      (t) => t.lab === 'lesson' || t.lab === 'preschool' || t.lab === 'elementary'
    )) {
      const generated = ELEMENTARY_TASKS.find((t) => t.id === task.id);
      for (let i = 0; i < (generated?.variantCount ?? 1); i++)
        seen.push({
          ...example,
          taskId: task.id,
          key: task.id + '-' + i,
          seed: generated ? String(i) : '',
        });
    }
    const exhausted = seen.map(row => ({ ...row, source: 'portal' as const,
      checks: 1, firstCorrect: true, correct: true, supported: false, updatedAt: at(1) }));
    const plan = makePlan(exhausted, [], at(1, 13));
    expect(plan.steps.map(s => s.role)).toEqual(['basic', 'check', 'check']);
    expect(new Set(plan.steps.map(s => s.id)).size).toBe(3);
    const extra = TASKS.find(t => t.level === 'basic' && seen.some(e => e.taskId === t.id) &&
      !plan.steps.some(s => s.id === t.id))!;
    const legacy: DailyPlan = { ...plan, steps: [plan.steps[0],
      { role: 'basic', id: extra.id, seed: seen.find(e => e.taskId === extra.id)!.seed, status: 'ready' },
      { role: 'movie', id: 'tile-gap', seed: '', status: 'ready' }, ...plan.steps.slice(1)] };
    expect(legacy.steps.map(s => s.role)).toEqual(['basic', 'basic', 'movie', 'check', 'check']);
    const views = [];
    const after = [...seen];
    for (const step of legacy.steps) {
      step.status = 'opened';
      step.startedAt = at(1);
      if (step.role === 'movie') views.push({ id: step.id, at: at(1, 13) });
      else {
        const prior = seen.find((e) => e.taskId === step.id && e.seed === step.seed);
        expect(prior).toBeDefined();
        after.push({
          ...prior!,
          openedAt: at(1),
          updatedAt: at(1, 13),
          checks: 1,
          correct: true,
          firstCorrect: true,
          firstAnswer: '1',
          lastAnswer: '1',
        });
      }
    }
    expect(reconcile(legacy, after, views).steps.every((s) => s.status === 'done')).toBe(true);
    expect(learningReport(after, views, at(1, 14))).toMatchObject({
      fresh: 0,
      related: 0,
      repeat: 4,
      later: 4,
    });
  });
  it('only completes opened tasks for the right seed after launch, and preserves skipped steps', () => {
    const p = make();
    const plan: DailyPlan = {
      version: 1,
      day: localDay(at(0)),
      steps: [
        { role: 'related', id: family.id, seed: '0', status: 'opened', startedAt: at(0, 13) },
        { role: 'check', id: family.id, seed: '1', status: 'skipped' },
      ],
    };
    answer(p, '0', 0, true);
    answer(p, '1', 1, true);
    expect(reconcile(plan, p.history(), []).steps.map((s) => s.status)).toEqual(['opened', 'skipped']);
    answer(p, '0', 2, true, true);
    expect(reconcile(plan, p.history(), []).steps.map((s) => s.status)).toEqual(['done', 'skipped']);
  });
  it('only credits movie completion and deduplicates replays in the same day', () => {
    vi.stubGlobal('localStorage', new Store());
    const plan: DailyPlan = {
      version: 1,
      day: localDay(at(0)),
      steps: [{ id: 'turn', seed: '', role: 'movie', status: 'opened', startedAt: at(0) }],
    };
    saveDaily(plan);
    markMovieWatched('turn', at(0, 13));
    markMovieWatched('turn', at(0, 14));
    expect(movieViews()).toHaveLength(1);
    expect(loadDaily()!.steps[0].status).toBe('done');
    markMovieWatched('turn', at(1));
    expect(movieViews()).toHaveLength(2);
    resetDailyRecords();
    expect(loadDaily()).toBeUndefined();
    expect(movieViews()).toEqual([]);
  });
  it('leaves an unwatched daily movie for later and opens the next planned activity', () => {
    vi.stubGlobal('localStorage', new Store());
    const now = Date.now();
    saveDaily({ version: 1, day: localDay(now), steps: [
      { role: 'movie', id: 'tile-gap', seed: '', status: 'opened', startedAt: now },
      { role: 'check', id: 'preschool-P01-03', seed: '', status: 'ready' },
    ] });
    const action = dailyMovieExit('tile-gap');
    expect(action.label()).toContain('あとにして');
    expect(loadDaily()!.steps[0].status).toBe('opened');
    expect(action.leave()).toBe('#daily/start');
    expect(loadDaily()!.steps.map(s => s.status)).toEqual(['skipped', 'ready']);
    expect(movieViews()).toEqual([]);
  });
  it('retains a finished movie and opens the daily result after the last activity', () => {
    vi.stubGlobal('localStorage', new Store());
    const now = Date.now();
    saveDaily({ version: 1, day: localDay(now), steps: [
      { role: 'movie', id: 'tile-gap', seed: '', status: 'opened', startedAt: now },
    ] });
    const action = dailyMovieExit('tile-gap');
    expect(action.label()).toContain('あとにして');
    markMovieWatched('tile-gap', now);
    expect(action.label()).toBe('きょうの きろくへ');
    expect(action.leave()).toBe('#daily');
    expect(loadDaily()!.steps[0].status).toBe('done');
  });
  it('does not skip a new day’s movie from an old open player', () => {
    vi.stubGlobal('localStorage', new Store());
    const clock = vi.spyOn(Date, 'now').mockReturnValue(at(0));
    try {
      const old = dailyMovieExit('tile-gap');
      clock.mockReturnValue(at(1));
      saveDaily({ version: 1, day: localDay(at(1)), steps: [
        { role: 'movie', id: 'tile-gap', seed: '', status: 'opened', startedAt: at(1) },
      ] });
      expect(old.leave()).toBe('#daily');
      expect(loadDaily()!.steps[0].status).toBe('opened');
    } finally {
      clock.mockRestore();
    }
  });
  it('groups activity by local calendar weeks and combines movies and questions on the same day', () => {
    const p = make();
    answer(p, '0', -1, true);
    answer(p, '1', 0, true);
    const report = learningReport(p.history(), [{ id: 'turn', at: at(0) }], at(0));
    expect(report.weeks[0]).toMatchObject({ checked: 1, movies: 1, activeDays: 1 });
    expect(report.weeks[1]).toMatchObject({ checked: 1, movies: 0, activeDays: 1 });
  });
});
