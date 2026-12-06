import { svgEscape as escape } from '../geometry/diagram';
import { dailyArt } from '../portal/growth-art';
import { currentDailyStep, stepHref, stepTitle } from './planner';
import type { DailyPlan, DailyStep } from './session';

const states = {
  current: { label: 'いま やる', icon: '<path d="M9 5l7 7-7 7Z" fill="currentColor"/>' },
  next: { label: 'つぎ', icon: '<path d="M4 12h15m-6-5 6 5-6 5"/>' },
  later: { label: 'この あと', icon: '<circle cx="12" cy="12" r="4"/>' },
  done: { label: 'クリア', icon: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>' },
  skipped: { label: 'あとで', icon: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' },
};
type CardState = keyof typeof states;

export function dailyProgress(plan: DailyPlan) {
  const done = plan.steps.filter(step => step.status === 'done').length;
  const total = plan.steps.length;
  return '<div class="daily-progress"><p class="daily-count" role="status"><strong>' + done +
    'こ</strong> クリア <span>／ ぜんぶで ' + total + 'こ</span></p>' +
    '<progress class="daily-meter" aria-label="きょう できた おだい" max="' + total + '" value="' + done +
    '"></progress></div>';
}

function statusMark(state: CardState) {
  const { label, icon } = states[state];
  return '<span class="daily-state"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    icon + '</svg>' + label + '</span>';
}

function card(step: DailyStep, state: CardState, index: number) {
  const movie = step.role === 'movie';
  const title = escape(stepTitle(step));
  const progress = state === 'current' ? ' aria-current="step"' : '';
  const action = state === 'done' ? (movie ? 'もういちど みる' : 'もういちど やる')
    : state !== 'current' ? (movie ? 'さきに みる' : 'さきに やる')
      : step.status === 'opened' ? 'つづきから' : movie ? 'どうがを みる' : 'はじめる';
  const body = '<span class="daily-illustration" aria-hidden="true">' + dailyArt(step) + '</span>' +
    '<span class="daily-card-copy">' + statusMark(state) + (movie ? '<span class="daily-format">どうが</span>' : '') +
    '<strong>' + title + '</strong>' +
    (state === 'skipped' ? '' : '<span class="daily-card-action">' + action + ' <span aria-hidden="true">→</span></span>') +
    '</span>';
  const button = state === 'skipped'
    ? '<button type="button" class="button daily-secondary" data-again="' + index + '">おだいに もどす</button>'
    : state === 'done' ? ''
      : '<button type="button" class="button daily-secondary" data-skip="' + index + '">あとで やる</button>';
  return '<li class="daily-card" data-daily-state="' + state + '"' + progress + '>' +
    (state === 'skipped' ? '<div class="daily-card-main">' + body + '</div>' :
      '<a class="daily-card-main daily-card-link" href="' + escape(stepHref(step, state !== 'done')) + '" data-open="' + index + '">' +
        body + '</a>') + button + '</li>';
}

export function dailyCards(plan: DailyPlan) {
  const current = currentDailyStep(plan);
  const next = currentDailyStep({ ...plan, steps: plan.steps.filter(step => step !== current) });
  const items = plan.steps.map((step, index) => ({ step, index }));
  const currentIndex = current ? plan.steps.indexOf(current) : -1;
  const pending = items.filter(({ step }) => step !== current && (step.status === 'ready' || step.status === 'opened'));
  // The next card follows the same priority as automatic advancement, even with several open activities.
  const following = pending.filter(({ step }) => step === next).concat(pending.filter(({ step }) => step !== next));
  const remaining = [
    ...following.map(({ step, index }) => card(step, step === next ? 'next' : 'later', index)),
    ...items.filter(({ step }) => step.status === 'done').map(({ step, index }) => card(step, 'done', index)),
    ...items.filter(({ step }) => step.status === 'skipped').map(({ step, index }) => card(step, 'skipped', index)),
  ].join('');
  const result = plan.steps.every(step => step.status === 'done') ? 'きょうのおだいを ぜんぶクリア！' : 'きょうは ここまで';
  return (current
    ? '<ul class="daily-current" aria-label="いま やる おだい">' + card(current, 'current', currentIndex) + '</ul>'
    : '<section class="daily-now"><h2 data-route-heading tabindex="-1">' + result + '</h2>' +
      '<a class="button button-primary" href="#records">できた おだいを みる</a></section>') +
    (remaining
      ? '<section class="daily-card-group"><h2>おだいの いちらん</h2><ul class="daily-card-grid">' + remaining + '</ul></section>'
      : '');
}
