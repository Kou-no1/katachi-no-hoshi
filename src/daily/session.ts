import { validId } from '../progress/evidence';
export const DAILY_KEY = 'katachi-planet:daily:v1';
export const MOVIE_LOG_KEY = 'katachi-planet:movie-history:v1';
export type Role = 'retry' | 'related' | 'basic' | 'movie' | 'check';
export interface DailyStep {
  role: Role;
  id: string;
  seed: string;
  status: 'ready' | 'opened' | 'done' | 'skipped';
  startedAt?: number;
}
export interface DailyPlan {
  version: 1;
  day: number;
  steps: DailyStep[];
}
export interface MovieVisit {
  id: string;
  at: number;
}
export const localDay = (stamp: number) => {
  const date = new Date(stamp);
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
};
export function validPlan(p: unknown): p is DailyPlan {
  if (!p || typeof p !== 'object') return false;
  const s = p as Partial<DailyPlan>;
  return (
    s.version === 1 &&
    Number.isSafeInteger(s.day) &&
    Array.isArray(s.steps) &&
    s.steps.length > 0 &&
    s.steps.length <= 7 &&
    s.steps.every(
      (step) =>
        step &&
        validId(step.id) &&
        typeof step.seed === 'string' &&
        step.seed.length <= 128 &&
        ['retry', 'related', 'basic', 'movie', 'check'].includes(step.role) &&
        ['ready', 'opened', 'done', 'skipped'].includes(step.status) &&
        (step.startedAt === undefined
          ? step.status !== 'opened'
          : Number.isSafeInteger(step.startedAt) && step.startedAt >= 0 && step.startedAt < 8.64e15)
    )
  );
}
export function validViews(views: unknown): views is MovieVisit[] {
  if (!Array.isArray(views)) return false;
  const days = new Set<string>();
  for (const item of views) {
    if (
      !item ||
      !validId(item.id) ||
      !Number.isSafeInteger(item.at) ||
      item.at <= 0 ||
      item.at >= 8.64e15
    )
      return false;
    const key = item.id + ':' + localDay(item.at);
    if (days.has(key)) return false;
    days.add(key);
  }
  return true;
}

const fallback = new Map<string, string>();
function read(key: string): unknown {
  try {
    return JSON.parse(fallback.get(key) ?? localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}
function write(key: string, data: unknown) {
  const value = JSON.stringify(data);
  try {
    localStorage.setItem(key, value);
    fallback.delete(key);
  } catch {
    fallback.set(key, value);
  }
}
export function resetDailyRecords() {
  [DAILY_KEY, MOVIE_LOG_KEY].forEach((key) => {
    try {
      localStorage.removeItem(key);
      fallback.delete(key);
    } catch {
      fallback.set(key, 'null');
    }
  });
}
export function loadDaily(): DailyPlan | undefined {
  const plan = read(DAILY_KEY);
  return validPlan(plan) ? plan : undefined;
}
export function saveDaily(plan: DailyPlan) {
  write(DAILY_KEY, plan);
}
export function movieViews(): MovieVisit[] {
  const views = read(MOVIE_LOG_KEY);
  return validViews(views) ? views : [];
}
export function markMovieWatched(id: string, at = Date.now()) {
  if (!validId(id)) return;
  const views = movieViews().filter((v) => !(v.id === id && localDay(v.at) === localDay(at)));
  write(MOVIE_LOG_KEY, [...views, { id, at }]);
  const plan = loadDaily();
  const step =
    plan?.day === localDay(at) &&
    plan.steps.find(
      (s) => s.role === 'movie' && s.id === id && s.status === 'opened' && s.startedAt! <= at
    );
  if (plan && step) {
    step.status = 'done';
    saveDaily(plan);
  }
}
