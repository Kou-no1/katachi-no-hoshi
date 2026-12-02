import type { Episode } from '../progress/evidence';
import { localDay, type MovieVisit } from './session';
export function learningReport(records: readonly Episode[], films: readonly MovieVisit[], now: number) {
  const eligible = records.filter(
    (e) => e.source === 'portal' && e.eligible && e.level !== 'experience'
  );
  const first = new Map<string, Episode>(),
    tied = new Set<string>(),
    firstFamily = new Map<string, number>();
  const identity = (e: Episode) => JSON.stringify([e.taskId, e.version, e.seed]);
  for (const e of records) {
    const k = identity(e),
      previous = first.get(k);
    if (!previous || e.openedAt < previous.openedAt) {
      first.set(k, e);
      tied.delete(k);
    } else if (e.openedAt === previous.openedAt) tied.add(k);
    if (e.mode !== 'example')
      firstFamily.set(e.taskId, Math.min(e.openedAt, firstFamily.get(e.taskId) ?? Infinity));
  }
  const fresh: Episode[] = [],
    related: Episode[] = [],
    repeat = new Set<string>(),
    later = new Set<string>();
  for (const e of eligible) {
    if (e.checks !== 1 || !e.firstCorrect || e.supported) continue;
    const k = identity(e),
      earliest = first.get(k)!;
    if (tied.has(k)) continue;
    if (e === earliest) {
      if ((firstFamily.get(e.taskId) ?? Infinity) < e.openedAt && e.seed !== '') related.push(e);
      else fresh.push(e);
    } else if (earliest.openedAt < e.openedAt) {
      repeat.add(k);
      if (localDay(earliest.openedAt) < localDay(e.openedAt)) later.add(k);
    }
  }
  const checked = records.filter((e) => e.checks > 0);
  const weekStart = localDay(now) - ((new Date(now).getDay() + 6) % 7);
  const weeks = Array.from({ length: 4 }, (_, index) => {
    const start = weekStart - 7 * index,
      end = start + 7;
    const inWeek = (at: number) => localDay(at) >= start && localDay(at) < end;
    const items = checked.filter((e) => inWeek(e.updatedAt));
    const watched = films.filter((v) => inWeek(v.at));
    return {
      start,
      activeDays: new Set([
        ...items.map((e) => localDay(e.updatedAt)),
        ...watched.map((v) => localDay(v.at)),
      ]).size,
      checked: new Set(items.map(identity)).size,
      movies: new Set(watched.map((v) => v.id)).size,
      supported: new Set(items.filter((e) => e.supported && e.correct).map(identity)).size,
    };
  });
  const misses = new Map<string, Episode>();
  const recentSuccess = new Map<string, number>();
  for (const e of eligible)
    if (e.correct && e.firstCorrect && !e.supported) {
      recentSuccess.set(identity(e), Math.max(e.updatedAt, recentSuccess.get(identity(e)) ?? 0));
    }
  for (const e of eligible
    .filter(
      (e) =>
        e.firstCorrect === false &&
        now - e.updatedAt <= 28 * 86400000 &&
        (recentSuccess.get(identity(e)) ?? 0) <= e.updatedAt
    )
    .sort((a, b) => b.updatedAt - a.updatedAt)) {
    if (!misses.has(e.taskId)) misses.set(e.taskId, e);
  }
  return {
    fresh: fresh.length,
    related: related.length,
    repeat: repeat.size,
    later: later.size,
    examples: new Set(records.filter((e) => e.mode === 'example').map(identity)).size,
    supported: new Set(checked.filter((e) => e.correct && e.supported).map(identity)).size,
    tasks: new Set(checked.map((e) => e.taskId)).size,
    movies: new Set(films.map((v) => v.id)).size,
    weeks,
    misses: [...misses.values()].slice(0, 4),
  };
}
