import { currentDailyStep, deferredAction, deferredDailyStep, reconcile, stepHref } from '../daily/planner';
import { loadDaily, localDay, movieViews } from '../daily/session';
import { svgEscape } from '../geometry/diagram';
import { parseRoundSeed } from '../hirosa/logic';
import { earnedStamps, type Episode } from '../progress/evidence';
import { TASK_BY_ID } from './catalog';
import { growthArt } from './growth-art';
import { OBSERVATORY_ID } from './observatory';
import './learner-growth.css';
import {readCourseAchievements,courseHref,STEP_NAMES,type Achievement} from './r01-topic-history';
import {R01_TOPICS} from './r01-guide';
type GrowthRow=Episode|{course:Achievement;key:string;taskId:string;updatedAt:number};
export function growthTitle(row:GrowthRow){
  return 'course' in row?STEP_NAMES[row.course.step]:row.taskId===OBSERVATORY_ID?'星図の観測台':TASK_BY_ID.get(row.taskId)!.title;
}
function picture(row:GrowthRow){
  if(!('course' in row))return growthArt(row);
  const topic=R01_TOPICS.find(t=>t.id===row.course.topic);
  return '<svg viewBox="0 0 100 88" aria-hidden="true">'+(topic?.art??'')+'</svg>';
}

function finished(row: Episode) {
  return (
    row.mode !== 'example' &&
    (row.source === 'completion' || row.correct === true || row.practiceFinished)
  );
}

export function growthSummary(history: readonly Episode[], courses=readCourseAchievements()) {
  const stamps = earnedStamps(history);
  const latest = new Map<string, GrowthRow>();
  for (const row of history) {
    if ((!TASK_BY_ID.has(row.taskId) && row.taskId !== OBSERVATORY_ID) || !finished(row)) continue;
    const old = latest.get(row.taskId);
    // The star is a companion to the actual attempt. The attempt retains its seed and help level.
    if (old && 'course' in old) continue;
    if (old && old.source !== 'completion' && row.source === 'completion') continue;
    if (!old || old.source === 'completion' || old.updatedAt < row.updatedAt)
      latest.set(row.taskId, row);
  }
  for(const course of courses.values()){
    if(!course.count)continue;
    const taskId='course:'+course.step;
    latest.set(taskId,{course,key:taskId,taskId,updatedAt:course.last});
    stamps.set(taskId,Math.min(3,course.count) as 1|2|3);
  }
  const completed = [...latest.values()].sort(
    (a, b) => b.updatedAt - a.updatedAt || a.taskId.localeCompare(b.taskId)
  );
  return { completed, stamps, repeated: completed.filter((row) => stamps.get(row.taskId)! >= 2).length };
}

export function revisitHref(row: GrowthRow) {
  if('course' in row)return courseHref(row.course);
  if (row.taskId === OBSERVATORY_ID) {
    return row.source !== 'completion' && /^[0-5]$/.test(row.seed)
      ? '#observatory?seed=' + row.seed
      : '#observatory';
  }
  const href = stepHref({ id: row.taskId, seed: row.seed, role: 'retry', status: 'ready' }, false);
  if (TASK_BY_ID.get(row.taskId)?.lab === 'hirosa') {
    const seed = parseRoundSeed(row.seed);
    if (seed !== undefined) return href + '&seed=' + seed;
  }
  return href;
}

function recentLabel(row: GrowthRow) {
  if('course' in row)return row.course.result==='direct'?'ヒントなしでできた':'ヒントでできた';
  if (row.correct) return row.supported || row.hintLevel ? 'ヒントでできた' : 'ヒントなしでできた';
  return row.geometry?.self ? 'じぶんでたしかめた' : 'クリア';
}

const stampNames = ['', 'てん', 'せん', 'さんかく'];
const stampShapes = [
  '',
  '<circle cx="16" cy="16" r="3.2" fill="currentColor"/>',
  '<path d="m9 21 14-10"/><circle cx="9" cy="21" r="2" fill="currentColor"/><circle cx="23" cy="11" r="2" fill="currentColor"/>',
  '<path d="m8 22 8-14 8 14Z"/><g fill="currentColor"><circle cx="8" cy="22" r="1.8"/><circle cx="16" cy="8" r="1.8"/><circle cx="24" cy="22" r="1.8"/></g>',
];

export function stampMark(level: number): string {
  return '<svg class="growth-stamp-symbol" width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<circle cx="16" cy="16" r="14" stroke-width="1.3" stroke-dasharray="2 1.8"/>' +
    (stampShapes[level] ?? '') + '</svg>';
}

const iconPaths = {
  completed: '<path d="M5 5h15v17H5zM8 3v4m8-4v4M9 14l3 3 5-6"/>',
  repeated: '<path d="M5 11a8 8 0 1 1 1 7M5 5v6h6"/><path d="m9 14 3 3 5-6"/>',
  replay: '<path d="M5 10a8 8 0 1 1 1 9M5 4v6h6"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
};
function icon(kind: keyof typeof iconPaths) {
  return '<svg class="growth-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + iconPaths[kind] + '</svg>';
}

function recentItem(row: GrowthRow, level: number) {
  const title = growthTitle(row);
  return `<li><a class="growth-card" href="${svgEscape(revisitHref(row))}">
    <span class="growth-picture" aria-hidden="true">${picture(row)}</span>
    <span class="growth-card-body">
      <strong class="growth-title">${svgEscape(title)}</strong>
      <span class="growth-outcome">${recentLabel(row)}</span>
      <span class="growth-earned" data-stamp-level="${level}">${stampMark(level)}<span>${stampNames[level]}の <span class="growth-word">スタンプ</span></span></span>
    </span>
    <span class="growth-replay">${icon('replay')}<span>もういちど <span class="growth-word">やる</span></span></span>
  </a></li>`;
}

function dailyLink(history: readonly Episode[]) {
  const saved = loadDaily();
  const today = saved?.day === localDay(Date.now()) ? reconcile(saved, history, movieViews()) : undefined;
  const pending = today && currentDailyStep(today);
  const deferred = today && !pending ? deferredDailyStep(today) : undefined;
  const label = pending ? 'きょうの おだいを つづける' : deferred ? deferredAction(deferred)
    : today ? 'きょうの けっかを みる' : 'きょうの おだいを みる';
  return `<a class="growth-daily" href="${pending ? '#daily/start' : deferred ? '#daily/resume' : '#daily'}"><span>${label}</span>${icon('arrow')}</a>`;
}

function stampKey() {
  const stages = [1, 2, 3].map(level =>
    `<li>${stampMark(level)}<span>${level}かい${level === 3 ? '〜' : ''}</span><strong>${stampNames[level]}</strong></li>`
  ).join('');
  return '<div class="growth-stamp-key"><h3>スタンプの そだちかた</h3>' +
    '<p>おなじ おだいが できるたびに そだつよ。</p><ol>' + stages + '</ol></div>';
}

/** A short home summary of the existing problem/lab records, not an ability assessment. */
export function homeGrowth(history: readonly Episode[]) {
  const { completed, stamps, repeated } = growthSummary(history);
  const latest = completed[0];
  const level = latest ? stamps.get(latest.taskId)! : 0;
  const title = latest?.taskId === OBSERVATORY_ID
    ? '星図の観測台'
    : latest ? growthTitle(latest) : '';
  return '<section class="home-growth" aria-labelledby="home-growth-title">' +
    '<div class="home-growth-heading"><h2 id="home-growth-title">わたしの あしあと</h2>' +
    '<span class="home-growth-scope" title="問題・ラボの記録と、きほんの れんしゅうの記録を 合わせた 数です。">問題・ラボ・きほんの記録</span></div>' +
    (latest
      ? '<dl class="home-growth-counts"><div><dt>できた おだい</dt><dd>' + completed.length +
        '<small>こ</small></dd></div><div><dt>2かい いじょう できた おだい</dt><dd>' + repeated +
        '<small>こ</small></dd></div></dl>' +
        '<a class="home-growth-latest" href="' + svgEscape(revisitHref(latest)) + '">' +
        '<span class="home-growth-stamp" data-stamp-level="' + level + '">' + stampMark(level) +
        '<span>' + stampNames[level] + 'の スタンプ</span></span>' +
        '<span class="home-growth-activity"><small>さいきん できた おだい</small><strong>' + svgEscape(title) +
        '</strong><span>' + recentLabel(latest) + '</span></span>' +
        '<span class="home-growth-replay">もういちど<span aria-hidden="true"> →</span></span></a>'
      : '<p class="home-growth-empty">おだいが ひとつ できると、ここに スタンプが つくよ。</p>') +
    '<nav class="home-growth-links" aria-label="記録をみる">' +
    '<a href="#records">わたしの あしあと<span aria-hidden="true"> →</span></a>' +
    '<a href="./r01-course/index.html?view=records">基礎コースの記録<span aria-hidden="true"> →</span></a>' +
    '</nav></section>';
}

export function learnerGrowth(history: readonly Episode[], view: 'home' | 'records') {
  const { completed, stamps, repeated } = growthSummary(history);
  const home = view === 'home';
  const items = completed.slice(0, 3);
  return (
    '<section class="learner-growth" aria-label="わたしのあしあと"><div class="growth-heading"><h2>わたしの あしあと</h2>' +
    (home ? '' : dailyLink(history)) + '</div>' +
    '<dl class="growth-counts"><div><dt>' + icon('completed') + '<span>できた おだい</span></dt><dd>' +
    completed.length +
    '<small>こ</small></dd></div>' +
    '<div><dt>' + icon('repeated') + '<span>2かい いじょう できた おだい</span></dt><dd>' +
    repeated +
    '<small>こ</small></dd></div></dl>' +
    (items.length
      ? '<h3>さいきん できた おだい</h3><ul class="growth-cards">' +
        items.map((row) => recentItem(row, stamps.get(row.taskId)!)).join('') +
        '</ul>'
      : '<p class="growth-empty">おだいが ひとつ できると、ここに えが ならぶよ。</p>') +
    (home ? '' : stampKey()) +
    '</section>'
  );
}
