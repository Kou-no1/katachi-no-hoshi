import { ELEMENTARY_TASKS, canonicalSeed } from '../elementary/catalog';
import type { TaskLevel } from '../learning/types';

export type Confidence = 'sure' | 'unsure' | 'difficult';
export interface Episode {
  key: string;
  taskId: string;
  version: number;
  seed: string;
  mode?: 'example';
  source: 'portal' | 'v1' | 'completion';
  level?: TaskLevel;
  eligible: boolean;
  openedAt: number;
  updatedAt: number;
  checks: number;
  firstAnswer: string | null;
  lastAnswer: string | null;
  firstCorrect: boolean | null;
  correct: boolean | null;
  supported: boolean;
  hintLevel: number;
  confidence?: Confidence;
  practiceFinished?: boolean;
  geometry?: Partial<Record<GeometryKind, GeometryMark>>;
}
export const GEOMETRY_KINDS = [
  'line',
  'discovery',
  'theorem',
  'hint',
  'example',
  'self',
  'answer',
] as const;
export type GeometryKind = (typeof GEOMETRY_KINDS)[number];
export type GeometryMark = {
  attempts: number;
  firstCorrect?: boolean;
  correct?: boolean;
  value: string;
  level?: number;
};
export const independentlySolved = (e: Episode) =>
  e.firstCorrect === true &&
  e.checks === 1 &&
  !e.supported &&
  e.geometry?.discovery?.firstCorrect !== false &&
  e.geometry?.theorem?.firstCorrect !== false;
export function stampLevel(rows: readonly Episode[], id: string): number {
  const attempts = rows.filter((e) => e.taskId === id);
  const completed = attempts.filter(
    (e) =>
      e.source !== 'completion' && e.mode !== 'example' && (e.correct === true || e.practiceFinished)
  );
  const star = attempts.find((e) => e.source === 'completion');
  // An undated migrated star covers an old v1 attempt. A dated star also
  // covers any earlier completed attempt; genuinely later sessions add stamps.
  const separateStar = star && !completed.some((e) => e.source === 'v1' || e.openedAt <= star.updatedAt);
  return Math.min(3, new Set(completed.map((e) => e.key)).size + (separateStar ? 1 : 0));
}
export function earnedStamps(history: readonly Episode[]) {
  const byTask = new Map<string, Episode[]>();
  for (const row of history) {
    const group = byTask.get(row.taskId);
    if (group) group.push(row);
    else byTask.set(row.taskId, [row]);
  }
  const stamps = new Map<string, number>();
  for (const [id, rows] of byTask) {
    const count = stampLevel(rows, id);
    if (count > 0) stamps.set(id, count);
  }
  return stamps;
}

export interface Backup {
  version: 2;
  migratedV1: true;
  episodes: Episode[];
}
const levels = ['experience', 'basic', 'applied', 'transfer'];
export const validId = (s: unknown): s is string =>
  typeof s === 'string' && /^[A-Za-z0-9_.:-]{1,160}$/.test(s);
const time = (v: unknown): v is number =>
  Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) < 8.64e15;
const answer = (v: unknown) => v === null || (typeof v === 'string' && v.length <= 12000);
const result = (v: unknown) => v === null || typeof v === 'boolean';

export function validEpisode(value: unknown): value is Episode {
  if (!value || typeof value !== 'object') return false;
  const e = value as Partial<Episode>;
  if (
    !validId(e.key) ||
    !validId(e.taskId) ||
    !Number.isSafeInteger(e.version) ||
    Number(e.version) < 1 ||
    typeof e.seed !== 'string' ||
    e.seed.length > 128 ||
    !['portal', 'v1', 'completion'].includes(String(e.source)) ||
    typeof e.eligible !== 'boolean' ||
    !time(e.openedAt) ||
    !time(e.updatedAt) ||
    e.updatedAt < e.openedAt ||
    !Number.isSafeInteger(e.checks) ||
    Number(e.checks) < 0 ||
    !answer(e.firstAnswer) ||
    !answer(e.lastAnswer) ||
    !result(e.firstCorrect) ||
    !result(e.correct) ||
    typeof e.supported !== 'boolean' ||
    !Number.isInteger(e.hintLevel) ||
    Number(e.hintLevel) < 0 ||
    Number(e.hintLevel) > 3 ||
    (e.level !== undefined && !levels.includes(e.level)) ||
    (e.confidence !== undefined && !['sure', 'unsure', 'difficult'].includes(e.confidence))
  )
    return false;
  if (
    e.mode !== undefined &&
    (e.mode !== 'example' || e.source !== 'portal' || e.eligible || e.checks !== 0)
  )
    return false;
  if (e.hintLevel && !e.supported) return false;
  if (e.practiceFinished !== undefined && typeof e.practiceFinished !== 'boolean') return false;
  if (
    e.geometry !== undefined &&
    (!e.geometry ||
      typeof e.geometry !== 'object' ||
      Array.isArray(e.geometry) ||
      Object.entries(e.geometry).some(
        ([k, m]) =>
          !GEOMETRY_KINDS.includes(k as GeometryKind) ||
          !m ||
          typeof m !== 'object' ||
          !Number.isSafeInteger(m.attempts) ||
          m.attempts < 1 ||
          typeof m.value !== 'string' ||
          m.value.length > 300 ||
          (m.correct !== undefined && typeof m.correct !== 'boolean') ||
          (m.firstCorrect !== undefined && typeof m.firstCorrect !== 'boolean') ||
          (m.level !== undefined && (!Number.isInteger(m.level) || m.level < 0 || m.level > 3))
      ))
  )
    return false;
  if (e.source !== 'portal' && e.eligible) return false;
  if (
    e.source === 'completion' &&
    (e.key !== 'star:' + e.taskId || e.checks || e.supported || e.hintLevel)
  )
    return false;
  if (e.source === 'v1' && !e.checks) return false;
  if (!e.checks)
    return (
      e.firstCorrect === null && e.correct === null && e.firstAnswer === null && e.lastAnswer === null
    );
  if (typeof e.correct !== 'boolean') return false;
  if (e.checks === 1)
    return e.firstCorrect === e.correct && (e.source !== 'portal' || e.firstAnswer === e.lastAnswer);
  // The first successful check closes an episode. Only old v1 data may
  // have an unknown first result when a task was checked more than once.
  return e.firstCorrect === false || (e.source === 'v1' && e.firstCorrect === null);
}

const elementaryVersions = new Map(ELEMENTARY_TASKS.map((task) => [task.id, task.version]));
export function normalizeFigure(e: Episode): Episode {
  if (elementaryVersions.get(e.taskId) !== e.version || (e.mode === 'example' && e.seed === 'example'))
    return e;
  const seed = canonicalSeed(e.taskId, e.seed);
  return seed === e.seed ? e : { ...e, seed };
}

export function parseBackup(text: string): Backup {
  try {
    const b = JSON.parse(text);
    if (
      b?.version === 2 &&
      b.migratedV1 === true &&
      Array.isArray(b.episodes) &&
      b.episodes.every(validEpisode) &&
      new Set(b.episodes.map((e: Episode) => e.key)).size === b.episodes.length
    ) {
      return { version: 2, migratedV1: true, episodes: b.episodes.map(normalizeFigure) };
    }
  } catch {
    /* All invalid input uses the same actionable message. */
  }
  throw new Error('カタチのほしの きろくファイルを えらんでください。');
}

export type SkillState = 'unseen' | 'practising' | 'supported' | 'initial' | 'reviewed';
export const SKILL_STATE_LABELS: Record<SkillState, string> = {
  unseen: 'みかくにん',
  practising: 'れんしゅうちゅう',
  supported: 'ヒントで できた',
  initial: 'はじめての ずで たしかめた',
  reviewed: 'べつの ひにも たしかめた',
};
const figure = (e: Episode) => JSON.stringify([e.taskId, e.version, e.seed]);
function day(timestamp: number) {
  const d = new Date(timestamp);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
}

export function analyse(episodes: readonly Episode[], ids?: readonly string[]) {
  const allowed = ids && new Set(ids);
  const rows = episodes.filter((e) => !allowed || allowed.has(e.taskId));
  const first = new Map<string, Episode>();
  const ties = new Set<string>();
  for (const e of rows) {
    const key = figure(e);
    const other = first.get(key);
    if (!other || e.openedAt < other.openedAt) {
      first.set(key, e);
      ties.delete(key);
    } else if (e.openedAt === other.openedAt && e.source !== 'completion') {
      // Simultaneous opens from different tabs cannot establish novelty.
      ties.add(key);
    }
  }
  const fresh = [...first.entries()]
    .filter(
      ([key, e]) =>
        !ties.has(key) && e.source === 'portal' && e.eligible && e.level !== 'experience' && e.checks > 0
    )
    .map(([, e]) => e)
    .sort((a, b) => a.updatedAt - b.updatedAt);
  const independent = independentlySolved;
  const checked = rows.filter((e) => e.checks > 0).sort((a, b) => a.updatedAt - b.updatedAt);
  const countIds = (list: Episode[]) => new Set(list.map((e) => e.taskId)).size;
  const reviewed = checked.filter((e) => {
    const firstDate = first.get(figure(e))?.openedAt;
    return (
      !!firstDate &&
      day(firstDate) < day(e.openedAt) &&
      independent(e) &&
      e.source === 'portal' &&
      e.eligible &&
      e.level !== 'experience'
    );
  });
  const summary = {
    seen: countIds(rows.filter((e) => e.mode !== 'example')),
    completed: countIds(rows.filter((e) => e.correct || e.source === 'completion')),
    independent: countIds(fresh.filter(independent)),
    supported: countIds(checked.filter((e) => e.correct && e.supported)),
    reviewed: countIds(reviewed),
    attempts: checked.length,
    legacyCompleted: countIds(rows.filter((e) => e.source === 'completion')),
  };
  let skill: SkillState = !rows.length ? 'unseen' : summary.supported ? 'supported' : 'practising';
  const distinct = new Set<string>();
  let tried = 0,
    passed = 0,
    qualifiedDay: number | undefined,
    followups = 0;
  for (const e of fresh) {
    if (distinct.has(e.taskId)) continue;
    distinct.add(e.taskId);
    if (qualifiedDay !== undefined) {
      if (day(e.openedAt) >= qualifiedDay + 7 && independent(e)) followups++;
    } else if (e.level === 'basic' || e.level === 'applied') {
      tried++;
      if (independent(e)) passed++;
      if (tried >= 5 && passed / tried >= 0.8) qualifiedDay = day(e.updatedAt);
    }
  }
  if (qualifiedDay !== undefined) skill = followups >= 2 ? 'reviewed' : 'initial';
  const latest = checked
    .filter((e) => e.source === 'portal' && e.eligible && e.level !== 'experience')
    .slice(-2);
  const needsPrerequisite =
    latest.length === 2 &&
    latest[0].taskId !== latest[1].taskId &&
    latest.every((e) => e.firstCorrect === false);
  return { rows, summary, skill, needsPrerequisite };
}

const intervals = [1, 3, 7, 14];
export function dueFigures(episodes: readonly Episode[], now: number, ids?: readonly string[]) {
  const allowed = ids && new Set(ids);
  const schedule = new Map<string, { step: number; due: number; episode: Episode }>();
  for (const e of [...episodes].sort((a, b) => a.updatedAt - b.updatedAt)) {
    if (!e.checks || (allowed && !allowed.has(e.taskId)) || e.level === 'experience') continue;
    const key = figure(e);
    const prev = schedule.get(key),
      today = day(e.updatedAt);
    if (!independentlySolved(e)) {
      schedule.set(key, { step: 0, due: today + 1, episode: e });
    } else if (!prev || today >= prev.due) {
      const step = prev ? Math.min(intervals.length - 1, prev.step + 1) : 0;
      schedule.set(key, { step, due: today + intervals[step], episode: e });
    }
  }
  return [...schedule]
    .filter(([, s]) => s.due <= day(now))
    .sort((a, b) => a[1].due - b[1].due)
    .map(([, s]) => ({
      taskId: s.episode.taskId,
      version: s.episode.version,
      seed: s.episode.seed,
      day: s.due,
    }));
}
export function dueIds(episodes: readonly Episode[], now: number, ids?: readonly string[]) {
  return [...new Set(dueFigures(episodes, now, ids).map((due) => due.taskId))];
}
