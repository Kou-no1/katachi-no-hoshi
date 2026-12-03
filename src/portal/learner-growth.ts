import { stepHref } from '../daily/planner';
import { svgEscape } from '../geometry/diagram';
import { stampLevel, type Episode } from '../progress/evidence';
import { TASK_BY_ID } from './catalog';
import { OBSERVATORY_ID } from './observatory';
import './learner-growth.css';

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

function finished(row: Episode) {
  return (
    row.mode !== 'example' &&
    (row.source === 'completion' || row.correct === true || row.practiceFinished)
  );
}

export function growthSummary(history: readonly Episode[]) {
  const stamps = earnedStamps(history);
  const latest = new Map<string, Episode>();
  for (const row of history) {
    if ((!TASK_BY_ID.has(row.taskId) && row.taskId !== OBSERVATORY_ID) || !finished(row)) continue;
    const old = latest.get(row.taskId);
    // The star is a companion to the actual attempt. The attempt retains its seed and help level.
    if (old && old.source !== 'completion' && row.source === 'completion') continue;
    if (!old || old.source === 'completion' || old.updatedAt < row.updatedAt)
      latest.set(row.taskId, row);
  }
  const completed = [...latest.values()].sort(
    (a, b) => b.updatedAt - a.updatedAt || a.taskId.localeCompare(b.taskId)
  );
  return { completed, stamps, repeated: completed.filter((row) => stamps.get(row.taskId)! >= 2).length };
}

export function revisitHref(row: Episode) {
  if (row.taskId === OBSERVATORY_ID) return '#observatory';
  return stepHref({ id: row.taskId, seed: row.seed, role: 'retry', status: 'ready' }, false);
}

function recentLabel(row: Episode) {
  if (row.correct) return row.supported || row.hintLevel ? 'ヒントでできた' : 'ヒントなしでできた';
  return row.geometry?.self ? 'じぶんでたしかめた' : 'クリア';
}

function recentItem(row: Episode, level: number) {
  const title = row.taskId === OBSERVATORY_ID ? '星図の観測台' : TASK_BY_ID.get(row.taskId)!.title;
  const stamp = ['', '点', '線', '三角形'][level];
  return (
    '<li><a href="' +
    svgEscape(revisitHref(row)) +
    '"><span><strong>' +
    svgEscape(title) +
    '</strong><small>' +
    recentLabel(row) +
    ' ・ ' +
    stamp +
    'のスタンプ</small></span><span>もういちど →</span></a></li>'
  );
}

export function learnerGrowth(history: readonly Episode[], view: 'home' | 'records') {
  const { completed, stamps, repeated } = growthSummary(history);
  const home = view === 'home';
  const items = completed.slice(0, home ? 1 : 3);
  return (
    '<section class="learner-growth" aria-label="わたしのあしあと"><h2>わたしのあしあと</h2>' +
    '<dl><div><dt>できたおだい</dt><dd>' +
    completed.length +
    '<small>こ</small></dd></div>' +
    '<div><dt>2回いじょうできたおだい</dt><dd>' +
    repeated +
    '<small>こ</small></dd></div></dl>' +
    (items.length
      ? '<h3>さいきんできたおだい</h3><ul>' +
        items.map((row) => recentItem(row, stamps.get(row.taskId)!)).join('') +
        '</ul>'
      : '<p>おだいが ひとつできると、ここに のるよ。</p>') +
    (home ? '' : '<p>同じおだいをくり返すと、スタンプが 点 → 線 → 三角形 にそだつよ。</p>') +
    '</section>'
  );
}
