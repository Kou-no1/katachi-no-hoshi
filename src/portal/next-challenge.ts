import { currentDailyStep, deferredDailyStep, reconcile, stepHref, stepTitle } from '../daily/planner';
import { loadDaily, localDay, movieViews, saveDaily } from '../daily/session';
import {messages,nextStep} from './next-step';
import { portalProgress } from '../progress';
import { baseText } from '../shared/furigana';
import { TASK_BY_ID, TASKS, taskHref } from './catalog';
import type { ClearNotice } from './clear-notice';

const jump = (href: string) => () => {
  location.hash = href;
};

function activityKey(hash: string) {
  const [path, query] = hash.split('?');
  return path + '/' + (new URLSearchParams(query).get('seed') ?? '');
}

// A bookmarked daily activity can be opened without visiting the day's list first.
export function openDailyActivity(id: string, hash: string) {
  const saved = loadDaily();
  if (!saved || saved.day !== localDay(Date.now())) return '#daily';
  const plan = reconcile(saved, portalProgress.history(), movieViews());
  const step = plan.steps.find((s) => s.id === id && activityKey(stepHref(s)) === activityKey(hash));
  if (step?.status === 'ready') {
    step.status = 'opened';
    step.startedAt = Date.now();
  }
  saveDaily(plan);
  if (!step) return '#daily';
  if (step.status !== 'opened') return currentDailyStep(plan) ? '#daily/start' : '#daily';
}

function dailyNotice(id: string, heading: string, explanation: string): ClearNotice {
  const previous = loadDaily();
  if (!previous || previous.day !== localDay(Date.now()))
    return {
      heading,
      detail: 'きょうの おだいを えらびなおそう。',
      next: 'きょうの おだいへ',
      nextHref: '#daily',
      advance: jump('#daily'),
      end: true,
    };
  const plan = reconcile(previous, portalProgress.history(), movieViews());
  saveDaily(plan);
  const done = plan.steps.filter((s) => s.status === 'done').length;
  const current = currentDailyStep(plan);
  const credited = plan.steps.some(
    (s) => s.id === id && s.status === 'done' && activityKey(stepHref(s)) === activityKey(location.hash)
  );
  const end = !current || !credited;
  const deferred = current ? undefined : deferredDailyStep(plan);
  const next = !end ? current.role === 'movie' ? 'つぎの どうがへ' : 'つぎの おだいへ'
    : deferred ? 'のこりの おだいへ' : 'きょうの きろくへ';
  return {
    heading: done === plan.steps.length ? 'ぜんぶ クリア！' : heading,
    detail: (explanation ? explanation + ' ' : '') +
      'きょうは ' + plan.steps.length + ' こ のうち ' + done + ' こ できたよ。' +
      (current && credited ? 'つぎは「' + stepTitle(current) + '」。' : deferred
        ? deferred.role === 'movie' ? 'あとにした どうがが あるよ。' : 'あとにした おだいが あるよ。' : ''),
    next,
    nextHref: end ? '#daily' : '#daily/start',
    advance: jump(end ? '#daily' : '#daily/start'),
    end,
  };
}

export function challengeNotice(
  host: HTMLElement,
  id: string,
  page: string,
  params: URLSearchParams,
  heading = 'クリア！'
): ClearNotice {
  if (params.get('daily') === '1')
    return dailyNotice(id, heading, messages[id]?.[0]??baseText(host.querySelector('.pre-explanation:not([hidden])')));
  const task = TASK_BY_ID.get(id);
  const detail = messages[id]?.[0]??task?.title??'';
  const next = (advance: () => void, label = 'つぎの おだいへ'): ClearNotice => ({
    heading,
    detail,
    next: label,
    advance,
  });
  const finish = (): ClearNotice => ({
    heading,
    detail: detail + '　ここまで できたよ。',
    next: 'きろくを 見る',
    advance: jump('#records'),
    end: true,
  });
  const native = (selector: string) => {
    const el = host.querySelector<HTMLElement>(selector);
    return el && !el.closest('[hidden]') && !el.matches(':disabled') ? next(() => el.click()) : finish();
  };
  if (page === 'mixed') return native('[data-pass]');
  if (!task) return finish();
  const plan=nextStep(id,Number(params.get('seed'))||0,page,portalProgress.history());
  if(plan){
    const link=plan.primary;
    const item=link?{...next(jump(link.href),link.label),nextHref:link.href}:native('[data-ls="next"]');
    return {...item,syncNative:true,end:link?link.href==='#records':item.end,progress:plan.progress,reason:plan.reason,secondary:plan.secondary};
  }
  if (page === 'proof' && host.querySelector<HTMLSelectElement>('[data-stage]')?.value === '6') {
    const writeProof = host.querySelector<HTMLButtonElement>('[data-act="next"]');
    if (writeProof) return next(() => writeProof.click(), 'じぶんの ことばで 書く');
  }
  if (['auxiliary', 'junior', 'senior'].includes(task.lab)) {
    const seed = Number(params.get('seed')) || 0;
    const variant = task.lab === 'junior' && page === 'task' ? seed ^ 1 : (seed + 1) % 8;
    const path = page === 'proof' || page === 'compass' ? '#' + page + '/' + id : taskHref(id);
    return next(jump(path + '?view=check&seed=' + variant), 'つぎの 図へ');
  }
  if (task.lab === 'hirosa') return native('[data-next]');
  if (task.lab === 'lesson') return native('[data-ls="next"]');
  if (task.lab === 'preschool') {
    if (
      host.querySelector('[data-set-finished]') ||
      !TASKS.some((t) => t.unit === task.unit && t.lab === task.lab && t.id > id)
    )
      return finish();
    return native('[data-play="next"]');
  }
  const selectors: Partial<Record<typeof task.lab, string>> = {
    box: id.startsWith('box-measure-') ? '#measure-next' : '#box-next',
    transform: '[data-transform-action="next"]',
    reconstruction: '#reconstruction-next',
    solids: '#solids-next',
    blocks: id.startsWith('blocks-build-')
      ? '#construction-next'
      : '.blocks-building-picker [aria-pressed="true"] + button',
  };
  const selector = selectors[task.lab];
  if (selector) return native(selector);
  const siblings = TASKS.filter((t) => t.lab === task.lab && t.unit === task.unit);
  const following = siblings[siblings.findIndex((t) => t.id === id) + 1];
  return following ? next(jump(taskHref(following.id))) : finish();
}
