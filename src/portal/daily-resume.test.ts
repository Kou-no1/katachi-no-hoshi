import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DAILY_KEY, localDay, saveDaily, type DailyPlan } from '../daily/session';
import { cardHome } from './home-cards';
import { rememberActivity } from './resume';

const day = localDay(Date.now());
const tile = 'el-missing-tiles';
let plan: DailyPlan;

function resumeHref() {
  const home = cardHome({ grade: '', skill: '' });
  return home.match(/<section class="atlas-resume">.*?href="([^"]+)"/)?.[1].replaceAll('&amp;', '&');
}

beforeEach(() => {
  const data = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
    removeItem: (key: string) => data.delete(key),
  });
  rememberActivity(null);
  plan = {
    version: 1, day, steps: [
      { id: tile, role: 'basic', seed: '1', status: 'done' },
      { id: 'tile-gap', role: 'movie', seed: '', status: 'opened', startedAt: Date.now() },
      { id: 'preschool-P01-03', role: 'check', seed: '', status: 'ready' },
    ],
  };
  saveDaily(plan);
});
afterEach(() => {
  rememberActivity(null);
  vi.unstubAllGlobals();
});

it('continues from a finished diagram and makes an unfinished deferred film available from home', () => {
  rememberActivity(tile, '1', day);
  expect(resumeHref()).toBe('#movie/tile-gap?daily=1');
  plan.steps[1].status = 'skipped';
  plan.steps[2].status = 'done';
  saveDaily(plan);
  expect(resumeHref()).toBe('#daily/resume');
  expect(cardHome({ grade: '', skill: '' })).toContain('あとにした どうがを みる');
  plan.steps[1].status = 'done';
  saveDaily(plan);
  expect(resumeHref()).toBe('#daily');
});

it('recovers a legacy companion-exercise bookmark while its scheduled film is still open', () => {
  localStorage.setItem('katachi-planet:portal-resume:v1', tile);
  localStorage.setItem('katachi-planet:resume-seed:v1', JSON.stringify({ id: tile, seed: '0' }));
  expect(resumeHref()).toBe('#movie/tile-gap?daily=1');
  expect(JSON.parse(localStorage.getItem(DAILY_KEY)!).steps[1].status).toBe('opened');
});

it('keeps independent and previous-day practice outside the daily plan', () => {
  rememberActivity(tile, '1');
  expect(resumeHref()).toBe('#task/el-missing-tiles?seed=1&view=check');
  rememberActivity(tile, '1', day - 1);
  expect(resumeHref()).toBe('#task/el-missing-tiles?seed=1&view=check');
});
