import './style.css';
import {resetCourse} from './portal/r01-topic-history';
import './pwa.css';
import { mountOfflineSettings } from './pwa';
import './portal/portal.css';
import './portal/sky.css';
import { researchIndex, COMPASS_IDS, PROOF_IDS } from './portal/research';
import { recordGeometry } from './portal/geometry-records';
import { stampLevel } from './progress/evidence';
import { readProgress, saveProgress } from './storage';
import { resetLearningRecords } from './learning/records';
import { baseText, observeFurigana } from './shared/furigana';
import { clearAnswerDrafts } from './shared/answer-draft';
import { portalProgress, type Confidence } from './progress';
import { mountLanguage } from './portal/language';
import { dailyMovieExit } from './daily/movie-exit';
import { rememberActivity } from './portal/resume';
import { canonicalSeed, elementaryHref } from './elementary/catalog';
import { loadDaily, localDay, markMovieWatched, resetDailyRecords } from './daily/session';
import { mountIndex, sections } from './portal/home';
import { observeMaterialCards } from './portal/card-motion';
import { mountClearNotice } from './portal/clear-notice';
import { mountTextSize } from './shared/text-size';
import { challengeNotice, openDailyActivity } from './portal/next-challenge';
import { setCardView } from './portal/material-cards';
import { TASK_BY_ID, taskHref } from './portal/catalog';
import type { GameContext, LabId, MountLab } from './types';

const app = document.querySelector<HTMLElement>('#app')!;
app.innerHTML = `
  <a class="skip-link" href="#lab-content">学習へすすむ</a>
  <header class="wrap site-header atlas-header"><a href="#home" class="brand"><svg class="sky-brand" viewBox="0 0 40 40" aria-hidden="true"><path d="M5 31 15 7 35 25Z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="15" cy="7" r="3" fill="currentColor"/></svg>カタチのほし</a>
  <details class="sky-directory"><summary>もくじ</summary><nav class="portal-nav" aria-label="教材をえらぶ">${Object.entries(
    sections
  )
    .map(([k, v]) => '<a href="#' + k + '" data-section="' + k + '">' + v + '</a>')
    .join('')}</nav></details>
    <details class="sky-settings"><summary>せってい</summary><div class="header-actions"><button class="button" id="ruby" aria-pressed="true">ふりがな</button><button class="button" id="sound" aria-pressed="false">よみあげ：オフ</button><button type="button" class="button" data-card-motion>カードの動き</button></div></details></header>
  <main class="wrap portal-main"><div id="backlinks"></div><section id="lab-content" tabindex="-1" aria-label="図形の学習"></section>
    <div id="language-note"></div><details class="adult-notes"><summary>おうちの方・先生へ</summary><p>「どこを見てわかった？」と聞いてみてください。ヒント、実物、紙にかいた図も使えます。学習記録と作品はこのブラウザに保存されます。</p>
    <button class="button" id="reset-progress">星と学習記録をリセット</button></details></main>
  <footer class="wrap site-footer"><a href="#home">✦ カタチのほし</a><a href="#records">学習記録</a></footer>
  <div id="toast" class="toast" role="status" hidden></div>
  <dialog class="reset-dialog"><h2>記録をリセットしますか？</h2><p>星と学習記録を消します。きほんの れんしゅうの 記録も消えます。作った作品と基地は残ります。</p><form method="dialog" class="button-row"><button class="button" value="cancel">やめる</button><button class="button" value="reset">リセットする</button></form></dialog>`;
const directory = app.querySelector<HTMLDetailsElement>('.sky-directory')!;
const wide = matchMedia('(min-width: 64rem)');
const syncMenu = () => {
  directory.open = wide.matches;
};
syncMenu();
wide.addEventListener('change', syncMenu);
directory.addEventListener('click', (event) => {
  if (!wide.matches && (event.target as Element).closest('a')) directory.open = false;
});
const settings = app.querySelector<HTMLElement>('.sky-settings .header-actions')!;
mountTextSize(settings);
mountOfflineSettings(settings);
const clearNotice = mountClearNotice(app, settings);
observeFurigana(app);
const host = document.querySelector<HTMLElement>('#lab-content')!;
const refreshCards = observeMaterialCards(host, app);
// In-place navigation can replace an exercise without a hashchange (e.g. the next mixed question).
host.addEventListener('click', event => {
  if ((event.target as Element).closest('[data-pass],[data-start],[data-act="retry"],[data-act="example"],[data-play="restart"],[data-act="check-mode"]')) clearNotice.reset();
}, {capture:true});
host.addEventListener('click', async (event) => {
  const mode = (event.target as Element).closest<HTMLElement>('[data-card-view]')?.dataset.cardView;
  if (mode !== 'list' && mode !== 'cards') return;
  setCardView(mode);
  await route();
  host.querySelector<HTMLElement>(`[data-card-view="${mode}"]`)?.focus({ preventScroll: true });
});
const header = document.querySelector<HTMLElement>('#backlinks')!;
const soundButton = document.querySelector<HTMLButtonElement>('#sound')!;
let sound = false;
let progress = readProgress();
let cleanup: (() => void) | undefined;
let sequence = 0;
let activeJourney = new AbortController();
let toastTimer = 0;
const modules: Record<LabId, () => Promise<MountLab>> = {
  preschool: () => import('./labs/preschool').then((m) => m.mountPreschool),
  puzzle: () => import('./labs/puzzle').then((m) => m.mountPuzzle),
  blocks: () => import('./labs/block-hub').then((m) => m.mountBlockHub),
  box: () => import('./labs/box-hub').then((m) => m.mountBoxHub),
  transform: () => import('./labs/transform').then((m) => m.mountTransform),
  reconstruction: () => import('./labs/reconstruction').then((m) => m.mountReconstruction),
  solids: () => import('./labs/solids').then((m) => m.mountSolids),
};
function speak(text: string, force = false) {
  if ((!force && !sound) || !('speechSynthesis' in window) || !text) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ja-JP';
  utterance.rate = 0.9;
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('ja'));
  utterance.voice = voices.find((v) => v.localService) ?? voices[0] ?? null;
  speechSynthesis.speak(utterance);
}
function toast(text: string) {
  const el = document.querySelector<HTMLElement>('#toast')!;
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (el.hidden = true), 2600);
}
function recordOpen(id: string, seed?: string) {
  const task = TASK_BY_ID.get(id);
  if (!task) return;
  const level = task.level;
  portalProgress.open(id, {
    seed,
    eligible: task.lab !== 'hirosa' && level !== undefined && level !== 'experience',
    level:
      level === 'experience' || level === 'basic' || level === 'applied' || level === 'transfer'
        ? level
        : undefined,
  });
}
function recordAnswer(
  id: string,
  correct: boolean,
  supported: boolean,
  answer = '',
  hintLevel?: number,
  confidence?: Confidence
) {
  portalProgress.answer(id, correct, supported, answer, { hintLevel, confidence });
}
function navigate(id: string, startAtQuestion = false) {
  const target = TASK_BY_ID.has(id) ? taskHref(id) + (startAtQuestion ? '?view=check' : '') : '#unit/' + encodeURIComponent(id);
  if (location.hash === target) void route();
  else location.hash = target;
}
function goHomeLink() {
  return '<a href="#home">← ホームへ</a>';
}
async function route() {
  const request = ++sequence;
  clearNotice.reset();
  activeJourney.abort();
  activeJourney = new AbortController();
  cleanup?.();
  cleanup = undefined;
  host.replaceChildren();
  refreshCards();
  const language = document.querySelector<HTMLElement>('#language-note')!;
  language.replaceChildren();
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  const [path, query = ''] = location.hash.slice(1).split('?');
  let [key, value = ''] = path.split('/');
  const rawId = value;
  const params = new URLSearchParams(query);
  const directCheck = params.get('view') === 'check';
  const remember = (id: string, seed?: string) =>
    rememberActivity(id, seed, params.get('daily') === '1' ? localDay(Date.now()) : null);
  try {
    value = decodeURIComponent(rawId);
  } catch {
    value = '';
  }
  if (!key) key = 'home';
  const previousPage=document.body.dataset.page;
  document.body.dataset.page = key;
  const task = ['task', 'proof', 'compass'].includes(key) ? TASK_BY_ID.get(value) : undefined;
  let currentTaskId = task?.id;
  let section =
    key === 'unit' ? (value === 'hirosa' ? 'labs' : 'lessons') : key === 'check' ? 'skills' : key;
  if (task) section = task.lab === 'hirosa' ? 'labs' : task.lab === 'lesson' ? 'lessons' : 'problems';
  if (key === 'movie') section = 'lessons';
  if (key === 'daily') section = 'home';
  if (key === 'dashboard') section = 'records';
  if (key === 'print' || key === 'mixed') section = 'problems';
  if (key === 'routes') section = 'courses';
  if (
    ['net-atlas', 'auxiliary', 'proof', 'compass', 'space-lab', 'observatory','projection-lab','section-lab','block-secrets'].includes(key) ||
    Object.hasOwn(modules, key)
  )
    section = 'labs';
  document.querySelectorAll<HTMLAnchorElement>('[data-section]').forEach((a) => {
    if (a.dataset.section === section) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  const inDaily = params.get('daily') === '1';
  header.innerHTML = inDaily ? '<a class="back-to-daily" href="#daily">← きょうの おだい</a>'
    : key === 'home' ? '' : goHomeLink();
  if (task && !inDaily)
    header.innerHTML +=
      task.lab === 'lesson' || task.lab === 'hirosa' || task.lab === 'elementary' || task.lab === 'senior'
        ? '<a href="#unit/' + task.unit + '">' + task.unitTitle + '</a>'
        : '<a href="#problems">問題集</a>';
  if (key === 'movie' && !inDaily) header.innerHTML += '<a href="#lessons">動く図形図鑑</a>';
  if (key === 'dashboard') header.innerHTML += '<a href="#records">学習記録</a>';
  if (key === 'block-secrets') header.innerHTML += '<a href="#labs">自由実験室</a>';
  if (key === 'net-atlas') header.innerHTML += '<a href="#box">はこづくり研究所</a>';
  if (key === 'print' && TASK_BY_ID.get(value)?.lab === 'elementary')
    header.innerHTML += '<a href="' + elementaryHref(value, params.get('seed') ?? 0, params.get('daily') === '1') + '">問題へ</a>';
  if (!inDaily && task?.lab === 'elementary') {
    const plan = loadDaily();
    if (plan?.day === localDay(Date.now()) && plan.steps.some(s => s.status === 'opened'))
      header.innerHTML += '<a href="#daily/start">きょうの おだいを つづける</a>';
  }
  if ((key === 'auxiliary' || key === 'proof' || key === 'compass') && !value) {
    host.innerHTML = '<article class="portal-page">' + researchIndex(key) + '</article>';
    refreshCards();
    window.scrollTo(0, 0);
    return;
  }
  if (
    (key === 'proof' && !PROOF_IDS.includes(value)) ||
    (key === 'compass' && !COMPASS_IDS.includes(value))
  ) {
    host.innerHTML = '<p>この教材は見つかりません。</p>' + goHomeLink();
    return;
  }
  if (Object.hasOwn(sections, key) || key === 'unit' || key === 'check') {
    cleanup = mountIndex(host, key, value, key==='check'&&params.getAll('paper').length===1?params.get('paper'):null);
    window.scrollTo(0, 0);
    const paperFocus=host.querySelector<HTMLElement>('[data-r01-paper-return-focus]');
    if(paperFocus){paperFocus.focus({preventScroll:true});paperFocus.scrollIntoView({block:'start',behavior:'instant'});}
    else if(key==='check'&&!value&&previousPage==='home'){host.querySelector<HTMLElement>('#home-foundations')?.focus({preventScroll:true});}
    return;
  }
  const lab = task?.lab ?? (Object.hasOwn(modules, key) ? (key as LabId) : undefined);
  if (
    !lab &&
    !['daily', 'dashboard', 'movie', 'print', 'net-atlas', 'observatory', 'space-lab','routes','mixed','projection-lab','section-lab','block-secrets'].includes(key)
  ) {
    host.innerHTML = '<p>この教材は見つかりません。</p>' + goHomeLink();
    return;
  }
  host.textContent = '教材をひらいているよ…';
  const onRead = (text: string) => speak(text, true);
  let lastClear = '';
  let nextNotice: ReturnType<typeof challengeNotice> | undefined;
  const nextSelector = '.el-controls a.button-primary,[data-journey-next],[data-ls="next"]';
  const syncNext = () => {
    if (!nextNotice || (!nextNotice.nextHref && !nextNotice.syncNative)) return;
    for (const control of host.querySelectorAll<HTMLElement>(nextSelector)) {
      if (baseText(control) !== nextNotice.next) control.textContent = nextNotice.next;
      if (nextNotice.nextHref && control instanceof HTMLAnchorElement && control.getAttribute('href') !== nextNotice.nextHref)
        control.setAttribute('href', nextNotice.nextHref);
    }
  };
  // Some solved players re-render when changing explanation wording or diagrams.
  const nextObserver = new MutationObserver(syncNext);
  activeJourney.signal.addEventListener('abort', () => nextObserver.disconnect(), { once: true });
  let generation = 0;
  function resetChallenge() {
    generation++;
    lastClear = '';
    nextNotice = undefined;
    nextObserver.disconnect();
    clearNotice.reset();
  }
  function celebrate(id: string, heading = 'クリア！') {
    if (request !== sequence || lastClear === id || params.get('print') === '1') return;
    lastClear = id;
    const version = generation, address = location.hash;
    // A player finishes rendering the answer and writing evidence before we select its next action.
    queueMicrotask(() => {
      if (version !== generation || request !== sequence || location.hash !== address) return;
      const notice = challengeNotice(host, id, key, params, heading);
      nextNotice = notice;
      syncNext();
      if(notice.nextHref||notice.syncNative)nextObserver.observe(host,{childList:true,subtree:true});
      clearNotice.show(notice);
    });
  }
  if (key !== 'print' && params.get('daily') === '1') {
    const redirect = openDailyActivity(value, location.hash);
    if (redirect) {
      location.replace(redirect);
      return;
    }
  }
  host.addEventListener('geometry-retry', resetChallenge, { signal: activeJourney.signal });
  if (key === 'proof') {
    host.addEventListener('click', e => {
      if ((e.target as Element).closest('[data-act="next"]')) resetChallenge();
    }, { capture: true, signal: activeJourney.signal });
    host.addEventListener('change', e => {
      if ((e.target as Element).matches('[data-stage]')) resetChallenge();
    }, { signal: activeJourney.signal });
  }
  host.addEventListener('geometry-step', e => {
    const mark = (e as CustomEvent).detail;
    const id = key === 'mixed' ? host.querySelector<HTMLElement>('[data-mixed-task]')?.dataset.mixedTask : task?.id;
    if (id && mark?.kind === 'answer' && mark.correct === true) celebrate(id);
    if (id && mark?.kind === 'self') celebrate(id, 'ふりかえりが できた！');
  }, {signal: activeJourney.signal});
  // Same central choice for the panel and the exercise's own Next button.
  host.addEventListener('click', event => {
    const target = (event.target as Element).closest('a,button');
    if (!lastClear || !nextNotice?.nextHref || !target?.matches(nextSelector + (inDaily ? ',[data-play="next"]' : ''))) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if(inDaily)challengeNotice(host,lastClear,key,params).advance();
    else nextNotice.advance();
  }, { capture: true, signal: activeJourney.signal });
  const checked: typeof recordAnswer = (id, correct, supported, answer, hintLevel, confidence) => {
    if (request !== sequence) return;
    recordAnswer(id, correct, supported, answer, hintLevel, confidence);
    if (correct) celebrate(id);
  };
  const activeOpen = (id: string, seed?: string) => {
    if (request !== sequence) return;
    resetChallenge();
    if (task && id !== task.id) params.delete('daily');
    remember(id, task?.lab === 'elementary' ? seed : undefined);
    currentTaskId = id;
    recordOpen(id, seed);
    if (task?.lab === 'elementary' && seed !== undefined) {
      params.set('seed', seed);
      history.replaceState(null, '', taskHref(id) + '?' + params.toString());
    } else if (task && TASK_BY_ID.has(id) && location.hash.split('?')[0] !== taskHref(id)) {
      history.replaceState(null, '', taskHref(id));
    }
  };
  try {
    if (key === 'mixed' || key === 'routes') {
      const { mountAtlas } = await import('./senior/routes');
      if (request !== sequence) return;
      cleanup = mountAtlas(host,key,value);
    } else if (key === 'daily' || key === 'dashboard') {
      const daily = await import('./daily');
      if (request !== sequence) return;
      cleanup = key === 'daily' ? daily.mountDaily(host) : daily.mountDashboard(host);
    } else if (key === 'observatory') {
      const { mountObservatory } = await import('./portal/observatory');
      if (request !== sequence) return;
      host.replaceChildren();
      cleanup = mountObservatory(host, advance => {
        if (request === sequence) clearNotice.show({
          heading: 'クリア！', detail: 'おてほんと 同じ むきに できたよ。', next: 'つぎの かたちへ', advance
        });
      }, resetChallenge, params.get('seed') ?? undefined);
    } else if (key === 'block-secrets') {
      const { mountBlockSecrets } = await import('./block-secrets');
      if (request !== sequence) return;
      cleanup = mountBlockSecrets(host);
    } else if (key === 'section-lab') {
      const { mountSectionLab } = await import('./section-lab');
      if (request !== sequence) return;
      cleanup = mountSectionLab(host);
    } else if (key === 'projection-lab') {
      const { mountProjectionLab } = await import('./projection-lab');
      if (request !== sequence) return;
      cleanup = mountProjectionLab(host);
    } else if (key === 'space-lab') {
      const { mountSpatial } = await import('./spatial');
      if (request !== sequence) return;
      cleanup = mountSpatial(host) ?? undefined;
    } else if ((lab === 'auxiliary' || lab === 'junior' || lab === 'senior') && task) {
      const rawSeed = Number(params.get('seed'));
      const seed = Number.isSafeInteger(rawSeed) ? ((rawSeed % 8) + 8) % 8 : 0;
      const speciality = key === 'compass' || key === 'proof';
      const mount =
        key === 'compass'
          ? (await import('./compass')).mountCompass
          : key === 'proof'
            ? (await import('./proof')).mountProof
            : lab === 'auxiliary'
              ? (await import('./auxiliary')).mountAuxiliary
              : lab === 'senior' ? (await import('./senior')).mountSenior : (await import('./junior')).mountJunior;
      if (request !== sequence) return;
      const recordedSeed = speciality ? key + ':' + seed : String(seed);
      if (params.get('print') !== '1') remember(task.id, recordedSeed);
      const stop = recordGeometry(host, task.id, recordedSeed, params.get('print') === '1');
      try {
        const unmount = mount(host, task.id, seed, directCheck, inDaily);
        cleanup = () => {
          stop();
          unmount?.();
        };
      } catch (error) {
        stop();
        throw error;
      }
    } else if (key === 'net-atlas') {
      const { mountNetAtlas } = await import('./labs/net-atlas');
      if (request !== sequence) return;
      cleanup = mountNetAtlas(host);
    } else if (key === 'movie') {
      const { MOVIES } = await import('./movies/catalog');
      if (request !== sequence) return;
      if (!MOVIES.some((m) => m.id === value)) {
        host.innerHTML = '<p>この動画は見つかりません。</p><a href="#lessons">図鑑へ</a>';
        return;
      }
      const { mountMovie } = await import('./movies/player');
      if (request !== sequence) return;
      remember('movie:' + value);
      cleanup = mountMovie(host, value, {
        onRead,
        dailyExit: params.get('daily') === '1' ? dailyMovieExit(value) : undefined,
        onWatch(id) {
          markMovieWatched(id);
          if (params.get('daily') === '1') celebrate(id, 'どうがを 見おわったよ！');
        },
      });
    } else if (key === 'print') {
      if (TASK_BY_ID.get(value)?.lab !== 'elementary') {
        host.innerHTML = '<p>このプリントは見つかりません。</p><a href="#problems">問題集へ</a>';
        return;
      }
      const { mountWorksheet } = await import('./elementary/player');
      if (request !== sequence) return;
      cleanup = mountWorksheet(
        host, value, params.get('seed') ?? '0',
        (id, seed) => portalProgress.example(id, seed),
        params.get('daily') === '1'
      );
    } else if (lab === 'elementary' && task) {
      const { mountElementary } = await import('./elementary/player');
      if (request !== sequence) return;
      cleanup = mountElementary(host, task.id, {
        seed: canonicalSeed(task.id, params.get('seed') ?? 0),
        daily: params.get('daily') === '1',
        startAtTest: directCheck,
        onRead,
        onOpen: activeOpen,
        onResult: checked,
        onSupport: (id, level) => portalProgress.support(id, level),
        onExample: (id) => portalProgress.example(id, 'example'),
      });
    } else if (lab === 'hirosa') {
      const { mountHirosa } = await import('./hirosa');
      if (request !== sequence) return;
      cleanup = mountHirosa(host, {
        taskId: task!.id,
        seed: params.get('seed'),
        onOpen: activeOpen,
        onResult: checked,
        onRead,
        onSupport: (id) => portalProgress.support(id),
      });
    } else if (lab === 'lesson') {
      const { mountLesson } = await import('./lessons/player');
      if (request !== sequence) return;
      const lessonId = task!.id;
      const mountAt = (startAtTest: boolean): (() => void) => mountLesson(host, lessonId, {
        daily: params.get('daily') === '1',
        onOpen: activeOpen,
        onResult: checked,
        onNavigate(id, startAtQuestion = false) {
          if (id === lessonId && !startAtQuestion && params.get('daily') === '1') {
            resetChallenge();
            stopLesson();
            stopLesson = mountAt(false);
          } else navigate(id, startAtQuestion);
        },
        onRead,
        startAtTest,
        onSupport: (id, level) => portalProgress.support(id, level),
      });
      let stopLesson = mountAt(directCheck);
      cleanup = () => stopLesson();
    } else if (lab && Object.hasOwn(modules, lab)) {
      const mount = await modules[lab as LabId]();
      if (request !== sequence) return;
      const context: GameContext = {
        initialTaskId: task?.id,
        startAtCheck: key === 'task' && lab === 'reconstruction' && directCheck,
        initialSeed: params.getAll('seed').length === 1 ? params.get('seed')! : '0',
        practice: lab === 'reconstruction' ? {
          open(id,seed,level) {
            if (request === sequence) portalProgress.open(id,{seed,eligible:true,level});
          },
          support(id,level) {
            if (request === sequence) portalProgress.support(id,level);
          },
          answer(id,correct,supported,answer) {
            if (request === sequence) portalProgress.answer(id,correct,supported,answer);
          },
        } : undefined,
        daily: params.get('daily') === '1',
        reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
        onNarrate: speak,
        onRead,
        onTaskOpen: activeOpen,
        onTaskCheck: recordAnswer,
        onTaskSupport: (id, level) => portalProgress.support(id, level),
        getCompleted: () => ({ ...progress.completed }),
        onComplete(id, label) {
          if (lab !== 'preschool') portalProgress.complete(id);
          celebrate(id);
          if (progress.completed[id]) return;
          progress.completed[id] = label;
          if (!saveProgress(progress)) toast('この画面を閉じるまで星を記録するよ。');
          speak('星を１つ見つけたよ。');
        },
      };
      cleanup = mount(host, context);
    }
    if (task && params.get('print') !== '1') {
      const badge = document.createElement('span');
      badge.className = 'practice-badge';
      header.append(badge);
      const update = () => {
        if (request !== sequence) return;
        const n = stampLevel(portalProgress.history(), currentTaskId ?? task.id);
        badge.textContent = ['○ ○ ○', '● ○ ○', '●─● ○', '△'][n] + '　れんしゅう ' + n + '／3かい';
      };
      update();
      const refresh = () => queueMicrotask(update);
      host.addEventListener('click', refresh);
      host.addEventListener('geometry-step', refresh);
      const old = cleanup;
      cleanup = () => {
        host.removeEventListener('click', refresh);
        host.removeEventListener('geometry-step', refresh);
        old?.();
      };
    }
    if (task?.lab === 'lesson') remember(task.id);
    if (key === 'movie' || key === 'net-atlas' || task)
      mountLanguage(language, key, value, task?.unit ?? '');
    if (inDaily) {
      const heading = host.querySelector<HTMLElement>('h1') ?? host.querySelector<HTMLElement>('.task-title,h2');
      heading?.setAttribute('tabindex', '-1');
      heading?.setAttribute('data-route-heading', '');
      heading?.focus({ preventScroll: true });
    }
    window.scrollTo(0, 0);
  } catch (error) {
    if (request !== sequence) return;
    console.error(error);
    host.innerHTML = '<p>教材をひらけませんでした。</p><button class="button">もういちど</button>';
    host.querySelector('button')!.onclick = () => void route();
  }
}
window.addEventListener('hashchange', () => void route());
document.querySelector<HTMLAnchorElement>('.skip-link')!.onclick = (e) => {
  e.preventDefault();
  host.focus();
  host.scrollIntoView();
};
soundButton.disabled = !('speechSynthesis' in window);
soundButton.onclick = () => {
  sound = !sound;
  soundButton.setAttribute('aria-pressed', String(sound));
  soundButton.textContent = sound ? 'よみあげ：オン' : 'よみあげ：オフ';
  if (sound) speak(baseText(host.querySelector('h1,.task-title,h2')));
  else speechSynthesis.cancel();
};
const ruby = document.querySelector<HTMLButtonElement>('#ruby')!;
function toggleRuby(show: boolean) {
  app.classList.toggle('ruby-off', !show);
  ruby.setAttribute('aria-pressed', String(show));
  ruby.textContent = show ? 'ふりがな：あり' : 'ふりがな：なし';
  app.dispatchEvent(new Event('reading-preference'));
}
try {
  toggleRuby(localStorage.getItem('katachi-planet:ruby') !== 'off');
} catch {
  /* default on */
}
ruby.onclick = () => {
  const show = ruby.getAttribute('aria-pressed') !== 'true';
  toggleRuby(show);
  try {
    localStorage.setItem('katachi-planet:ruby', show ? 'on' : 'off');
  } catch {
    /* use for this session */
  }
};
const dialog = document.querySelector('dialog')!;
document.querySelector<HTMLButtonElement>('#reset-progress')!.onclick = () => {
  dialog.returnValue = '';
  dialog.showModal();
};
dialog.onclose = () => {
  if (dialog.returnValue !== 'reset') return;
  cleanup?.();
  cleanup = undefined;
  resetLearningRecords();
  progress = { version: 1, completed: {} };
  saveProgress(progress);
  portalProgress.reset();
  resetDailyRecords();
  resetCourse();
  clearAnswerDrafts();
  rememberActivity(null);
  void route();
};
void route();
