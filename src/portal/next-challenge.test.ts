import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { saveDaily, loadDaily, localDay, resetDailyRecords } from '../daily/session';
import { elementaryTask } from '../elementary/catalog';
import { portalProgress } from '../progress';
import type { Episode } from '../progress/evidence';
import { challengeNotice, openDailyActivity } from './next-challenge';

const id = 'el-split-shape';
const hash = '#task/' + id + '?seed=2&view=check&daily=1';
const noControls = { querySelector: () => null } as unknown as HTMLElement;
const query = new URLSearchParams(hash.split('?')[1]);
let now: number;

beforeEach(() => {
  now = Date.now();
  vi.stubGlobal('location', { hash });
  resetDailyRecords();
  saveDaily({
    version: 1,
    day: localDay(now),
    steps: [
      { id, seed: '1', role: 'retry', status: 'skipped' },
      { id, seed: '2', role: 'basic', status: 'ready' },
      { id: 'turn', seed: '', role: 'movie', status: 'ready' },
    ],
  });
});
afterEach(() => {
  resetDailyRecords();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('daily challenge handoff', () => {
  it('starts only the linked variant and retains its original start time on reload', () => {
    openDailyActivity(id, hash);
    const opened = loadDaily()!;
    expect(opened.steps.map((s) => s.status)).toEqual(['skipped', 'opened', 'ready']);
    openDailyActivity(id, hash);
    expect(loadDaily()).toEqual(opened);
  });

  it('credits the solved variant before selecting the next activity and leaves the movie unopened until navigation', () => {
    openDailyActivity(id, hash);
    const attempt = {
      taskId: id,
      seed: '2',
      source: 'portal',
      version: elementaryTask(id).version,
      openedAt: loadDaily()!.steps[1].startedAt!,
      correct: true,
    } as Episode;
    vi.spyOn(portalProgress, 'history').mockReturnValue([attempt]);
    const result = challengeNotice(noControls, id, 'task', query);
    expect(result.detail).toContain('1 こ できた');
    expect(result.next).toContain('どうが');
    expect(loadDaily()!.steps.map((s) => s.status)).toEqual(['skipped', 'done', 'ready']);
    result.advance();
    expect(location.hash).toBe('#daily/start');
  });

  it('keeps an all-finished or skipped plan at its summary', () => {
    const plan = loadDaily()!;
    plan.steps[1].status = 'done';
    plan.steps[2].status = 'skipped';
    saveDaily(plan);
    const result = challengeNotice(noControls, id, 'task', query);
    expect(result.end).toBe(true);
    expect(result.next).toBe('のこりの おだいへ');
    result.advance();
    expect(location.hash).toBe('#daily');
  });

  it('resumes at the next pending activity when a completed daily question is reopened', () => {
    const plan = loadDaily()!;
    plan.steps[1].status = 'done';
    saveDaily(plan);
    expect(openDailyActivity(id, hash)).toBe('#daily/start');
    expect(loadDaily()!.steps[2].status).toBe('ready');
    plan.steps[2].status = 'skipped';
    saveDaily(plan);
    expect(openDailyActivity(id, hash)).toBe('#daily');
  });

  it('opens the daily overview for a stale bookmark without changing its old plan', () => {
    const plan = loadDaily()!;
    plan.day--;
    saveDaily(plan);
    expect(openDailyActivity(id, hash)).toBe('#daily');
    expect(loadDaily()).toEqual(plan);
  });
});
