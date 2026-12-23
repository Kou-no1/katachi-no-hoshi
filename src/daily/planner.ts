import { ELEMENTARY_TASKS, elementaryHref } from '../elementary/catalog';
import { JUNIOR_TASKS } from '../junior/catalog';
import { SENIOR_TASKS, seniorById } from '../senior/catalog';
import { AUX_TASKS } from '../auxiliary/catalog';
import { MOVIES, type Movie } from '../movies/catalog';
import { TASKS, TASK_BY_ID, taskHref } from '../portal/catalog';
import { dueFigures, independentlySolved, type Episode } from '../progress/evidence';
import { localDay, type DailyPlan, type DailyStep, type MovieVisit, type Role } from './session';

const families = new Map([...ELEMENTARY_TASKS, ...JUNIOR_TASKS, ...AUX_TASKS,...SENIOR_TASKS].map((t) => [t.id, t]));
const juniorId = (id: string) => id.startsWith('jr-') || id.startsWith('aux-');
function plannedSeed(id: string, n: number) {
  if (id === 'jr-proof') return 'proof:' + n;
  if (
    id === 'jr-bisector' ||
    id === 'jr-bisect-angle' ||
    id === 'jr-perpendicular' ||
    id === 'jr-tangent'
  )
    return 'compass:' + n;
  return String(n);
}
function researchHref(step: DailyStep) {
  const match = /^(proof|compass):([0-7])$/.exec(step.seed);
  return (
    (match ? '#' + match[1] + '/' + step.id : taskHref(step.id)) +
    '?view=check&seed=' +
    encodeURIComponent(match?.[2] ?? step.seed)
  );
}
const movies = new Map<string, (typeof MOVIES)[number]>(MOVIES.map((m) => [m.id, m]));
const eligible = TASKS.filter((t) => (t.lab === 'lesson' || t.lab === 'preschool' || families.has(t.id)) && seniorById.get(t.id)?.assessment !== 'self');
const byEligibleId = new Map(eligible.map((t) => [t.id, t]));

/** A movie may lead to an exploration that only awards a star. Daily checks
 * must come from the pool of activities that report submitted answers. */
export function relatedChecks(pool: typeof eligible, film?: Movie) {
  if (!film) return pool;
  return [
    ...pool.filter((t) => t.id === film.taskId),
    ...pool.filter((t) => t.id !== film.taskId && t.unit === film.unitId),
    ...pool.filter((t) => t.id !== film.taskId && t.unit !== film.unitId),
  ];
}
export function stepHref(step: DailyStep, daily = true) {
  let href =
    step.role === 'movie'
      ? '#movie/' + encodeURIComponent(step.id)
      : juniorId(step.id) || seniorById.has(step.id)
        ? researchHref(step)
        : families.has(step.id)
          ? elementaryHref(step.id, step.seed)
          : taskHref(step.id) + '?view=check';
  if (step.role !== 'movie' && /^reconstruction-(corner|square|stairs)$/.test(step.id) && /^(paper:)?[0-3]$/.test(step.seed))
    href += '&seed=' + step.seed;
  if (daily) href += (href.includes('?') ? '&' : '?') + 'daily=1';
  return href;
}
export function currentDailyStep(plan: DailyPlan) {
  return plan.steps.find(s => s.status === 'opened') ?? plan.steps.find(s => s.status === 'ready');
}
export function deferredDailyStep(plan: DailyPlan) {
  return plan.steps.find(step => step.status === 'skipped');
}
export function deferredAction(step: DailyStep) {
  return step.role === 'movie' ? 'あとにした どうがを みる' : 'あとにした おだいを やる';
}

function spaceRepeatedQuestions(plan: DailyPlan): DailyPlan {
  const { steps } = plan;
  const completed = steps.filter(s => s.status === 'done')
    .sort((a, b) => (a.startedAt ?? 0) - (b.startedAt ?? 0));
  // Opened activities resume first. Reorder only the slots that have yet to start.
  let previous = steps.filter(s => s.status === 'opened').at(-1) ?? completed.at(-1);
  for (const [index, step] of steps.entries()) {
    if (step.status !== 'ready') continue;
    if (step.role !== 'movie' && previous?.id === step.id && previous.role !== 'movie') {
      const different = steps.findIndex((s, i) => i > index && s.status === 'ready' &&
        (s.id !== step.id || s.role === 'movie'));
      if (different !== -1) [steps[index], steps[different]] = [steps[different], step];
    }
    previous = steps[index];
  }
  return plan;
}

export function stepTitle(step: DailyStep) {
  return (step.role === 'movie' ? movies.get(step.id)?.title : byEligibleId.get(step.id)?.title) ?? '';
}
export function makePlan(
  history: readonly Episode[],
  watched: readonly MovieVisit[],
  now: number,
  preference: { grade?: string; skill?: string } = {}
): DailyPlan {
  const day = localDay(now);
  const steps: DailyStep[] = [];
  const seen = new Map<string, Set<string>>();
  for (const row of history) {
    const version = families.get(row.taskId)?.version ?? 1;
    if (row.version !== version) continue;
    if (!seen.has(row.taskId)) seen.set(row.taskId, new Set());
    seen.get(row.taskId)!.add(row.seed);
  }
  const claimed = (id: string, seed: string) => steps.some((s) => s.id === id && s.seed === seed);
  const masteredTier = new Map<string, number>();
  for (const e of history) {
    if (e.source === 'portal' && independentlySolved(e) && /^[0-7]$/.test(e.seed)) {
      masteredTier.set(
        e.taskId,
        Math.max(masteredTier.get(e.taskId) ?? -1, Math.floor(Number(e.seed) / 2))
      );
    }
  }
  const allowedSeeds = (id: string, role?: 'basic' | 'check', relatedSeed?: string) => {
    const count = families.get(id)!.variantCount;
    const previous = relatedSeed?.match(/^(?:(proof|compass):)?([0-7])$/);
    const variant = (n: number) =>
      previous ? (previous[1] ? previous[1] + ':' + n : String(n)) : plannedSeed(id, n);
    const containsTiers = juniorId(id) && /^[0-7]$/.test(variant(0));
    if (containsTiers) {
      const tier = previous
        ? Math.floor(Number(previous[2]) / 2)
        : role === 'basic'
          ? 0
          : Math.min(3, Math.max(1, (masteredTier.get(id) ?? 0) + 1));
      return [0, 1].map((i) => variant(tier * 2 + ((day + i) % 2)));
    }
    return Array.from({ length: count }, (_, i) => variant((day + i) % count));
  };
  const available = (id: string, role?: 'basic' | 'check', relatedSeed?: string) => {
    const task = families.get(id);
    if (!task) return seen.has(id) || claimed(id, '') ? undefined : '';
    for (const seed of allowedSeeds(id, role, relatedSeed)) {
      if (!seen.get(id)?.has(seed) && !claimed(id, seed)) return seed;
    }
  };
  function add(role: Role, id: string, seed = '') {
    if (claimed(id, seed)) return false;
    steps.push({ role, id, seed, status: 'ready' });
    return true;
  }
  const due = dueFigures(history, now).filter(
    (row) => byEligibleId.has(row.taskId) && row.version === (families.get(row.taskId)?.version ?? 1)
  );
  const primary = due[0];
  if (primary) {
    const subject = TASK_BY_ID.get(primary.taskId)!;
    const variant = available(primary.taskId, undefined, primary.seed);
    if (variant !== undefined) add('related', primary.taskId, variant);
    else {
      const relation = eligible.find(
        (t) =>
          t.id !== primary.taskId &&
          t.unit === subject.unit &&
          t.skills.some((s) => subject.skills.includes(s)) &&
          available(t.id) !== undefined
      );
      if (relation) add('related', relation.id, available(relation.id));
    }
    add('retry', primary.taskId, primary.seed);
    if (steps.length < 2 && due[1]) add('retry', due[1].taskId, due[1].seed);
  }
  const checked = history
    .filter((e) => e.checks && e.source === 'portal')
    .sort((a, b) => b.updatedAt - a.updatedAt);
  const latest = TASK_BY_ID.get(checked[0]?.taskId);
  const grade = preference.grade || latest?.grades.find((g) => /^(小[1-6]|中[1-3]|数学[ⅠⅡⅢAC])$/.test(g)) || '小1';
  const focus =
    preference.skill || (primary && TASK_BY_ID.get(primary.taskId)?.skills[0]) || latest?.skills[0];
  // Two different first-answer misses make a prerequisite worth offering.
  const misses = new Map<string, Set<string>>();
  const first = new Map<string, Episode>();
  for (const e of checked.slice().sort((a, b) => a.openedAt - b.openedAt)) {
    const key = JSON.stringify([e.taskId, e.version, e.seed]);
    if (!first.has(key)) first.set(key, e);
  }
  for (const e of first.values()) {
    if (e.firstCorrect !== false || now - e.updatedAt > 14 * 86400000) continue;
    if (!misses.has(e.taskId)) misses.set(e.taskId, new Set());
    misses.get(e.taskId)!.add(e.seed);
  }
  const prerequisites = new Set<string>();
  for (const [id, examples] of misses)
    if (examples.size >= 2) {
      for (const parent of families.get(id)?.prerequisiteIds ?? []) prerequisites.add(parent);
    }
  // Look for the same unfinished reasoning step in more than one problem.
  // A failed pointer/construction operation alone is not a failed proof.
  for (const [kind, parents] of [
    ['discovery', ['el-corresponding-vertex', 'el-equal-sides', 'el-equal-angles']],
    ['theorem', ['jr-congruence', 'jr-correspondence', 'jr-similarity-criteria']],
  ] as const) {
    const affected = new Set(
      history
        .filter((e) => e.geometry?.[kind]?.correct === false && now - e.updatedAt <= 14 * 86400000)
        .map((e) => e.taskId)
    );
    if (affected.size >= 2)
      for (const parent of parents) if (byEligibleId.has(parent)) prerequisites.add(parent);
  }
  const pool = eligible
    .filter((task) => !(juniorId(task.id) || task.lab==='senior') || task.grades.includes(grade) || prerequisites.has(task.id))
    .map((task, i) => ({
      task,
      weight:
        (task.grades.includes(grade) ? 20 : 0) +
        (focus && task.skills.includes(focus) ? 8 : 0) +
        (prerequisites.has(task.id) ? 32 : 0) +
        (families.has(task.id) ? 6 : 0) +
        (!seen.has(task.id) ? 2 : 0),
      rotate: (i + day) % eligible.length,
    }))
    .sort((a, b) => b.weight - a.weight || a.rotate - b.rotate)
    .map((item) => item.task);
  function fill(role: 'basic' | 'check', count: number, ordered = pool) {
    for (const t of ordered) {
      if (!count) break;
      const seed = available(t.id, role);
      if (seed === undefined || steps.some((s) => s.id === t.id)) continue;
      if (role === 'basic' && t.level !== 'basic') continue;
      if (role === 'check' && t.level === 'experience') continue;
      if (add(role, t.id, seed)) count--;
    }
    // When every eligible diagram has already been seen, practise a known one.
    // Keep its original identity so a correct response remains a retry.
    for (const t of ordered) {
      if (!count) break;
      if (
        steps.some((s) => s.id === t.id) ||
        (role === 'basic' && t.level !== 'basic') ||
        t.level === 'experience'
      )
        continue;
      const candidates = families.has(t.id) ? allowedSeeds(t.id, role) : [''];
      const seed = candidates.find((candidate) => seen.get(t.id)?.has(candidate));
      if (seed !== undefined && add(role, t.id, seed)) count--;
    }
  }
  fill('basic', 2);
  const topic =
    steps
      .slice()
      .reverse()
      .find((s) => s.role === 'basic') ?? steps[0];
  const target = topic && TASK_BY_ID.get(topic.id);
  const visited = new Set(watched.map((v) => v.id));
  const film = MOVIES.map((movie, i) => ({
    movie,
    weight:
      (movie.grade === grade ? 16 : 0) +
      (movie.taskId === target?.id ? 24 : 0) +
      (movie.unitId === target?.unit ? 6 : 0) +
      (!visited.has(movie.id) ? 5 : 0) +
      (focus && TASK_BY_ID.get(movie.taskId)?.skills.includes(focus) ? 4 : 0),
    rotate: (i + day) % MOVIES.length,
  })).sort((a, b) => b.weight - a.weight || a.rotate - b.rotate)[0]?.movie;
  if (film) add('movie', film.id);
  fill('check', 2, relatedChecks(pool, film));
  return spaceRepeatedQuestions({ version: 1, day, steps });
}

export function reconcile(plan: DailyPlan, history: readonly Episode[], views: readonly MovieVisit[]) {
  for (const step of plan.steps) {
    if (step.status !== 'opened' || step.startedAt === undefined) continue;
    const since = step.startedAt;
    const done =
      step.role === 'movie'
        ? views.some((v) => v.id === step.id && v.at >= since)
        : history.some(
            (e) =>
              e.taskId === step.id &&
              e.seed === step.seed &&
              e.source === 'portal' &&
              e.openedAt >= since &&
              (e.correct === true || (e.practiceFinished === true && !!e.geometry?.self)) &&
              e.version === (families.get(step.id)?.version ?? 1)
          );
    if (done) step.status = 'done';
  }
  return spaceRepeatedQuestions(plan);
}
