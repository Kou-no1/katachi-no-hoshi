import './style.css';
import './portal/portal.css';
import { readProgress, saveProgress } from './storage';
import { resetLearningRecords } from './learning/records';
import { baseText, observeFurigana } from './shared/furigana';
import { portalProgress, type Confidence } from './progress';
import { rememberActivity } from './portal/resume';
import { mountIndex, sections } from './portal/home';
import { TASK_BY_ID, taskHref } from './portal/catalog';
import type { GameContext, LabId, MountLab } from './types';

const app = document.querySelector<HTMLElement>('#app')!;
app.innerHTML = `
  <a class="skip-link" href="#lab-content">学習へすすむ</a>
  <header class="wrap site-header"><a href="#home" class="brand"><span class="brand-mark" aria-hidden="true">✦</span>カタチのほし</a>
    <div class="header-actions"><button class="button" id="ruby" aria-pressed="true">ふりがな</button><button class="button" id="sound" aria-pressed="false">よみあげ：オフ</button></div></header>
  <nav class="portal-nav wrap" aria-label="教材をえらぶ">${Object.entries(sections)
    .map(([k, v]) => '<a href="#' + k + '" data-section="' + k + '">' + v + '</a>')
    .join('')}</nav>
  <main class="wrap portal-main"><div id="backlinks"></div><section id="lab-content" tabindex="-1" aria-label="図形の学習"></section>
    <details class="adult-notes"><summary>おうちの方・先生へ</summary><p>「どこを見てわかった？」と聞いてみてください。ヒント、実物、紙にかいた図も使えます。学習記録と作品はこのブラウザに保存されます。</p>
    <button class="button" id="reset-progress">星と学習記録をリセット</button></details></main>
  <footer class="wrap site-footer"><a href="#home">✦ カタチのほし</a><a href="#records">学習記録</a></footer>
  <div id="toast" class="toast" role="status" hidden></div>
  <dialog class="reset-dialog"><h2>記録をリセットしますか？</h2><p>星と学習記録を消します。作った作品と基地は残ります。</p><form method="dialog" class="button-row"><button class="button" value="cancel">やめる</button><button class="button" value="reset">リセットする</button></form></dialog>`;
observeFurigana(app);
const host = document.querySelector<HTMLElement>('#lab-content')!;
const header = document.querySelector<HTMLElement>('#backlinks')!;
const soundButton = document.querySelector<HTMLButtonElement>('#sound')!;
let sound = false;
let progress = readProgress();
let cleanup: (() => void) | undefined;
let sequence = 0;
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
function navigate(id: string) {
  const target = TASK_BY_ID.has(id) ? taskHref(id) : '#unit/' + encodeURIComponent(id);
  if (location.hash === target) void route();
  else location.hash = target;
}
function goHomeLink() {
  return '<a href="#home">← ホームへ</a>';
}
async function route() {
  const request = ++sequence;
  cleanup?.();
  cleanup = undefined;
  host.replaceChildren();
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  let [key, value = ''] = location.hash.slice(1).split('/');
  const [rawId, query = ''] = value.split('?');
  const directCheck = new URLSearchParams(query).get('view') === 'check';
  try {
    value = decodeURIComponent(rawId);
  } catch {
    value = '';
  }
  if (!key) key = 'home';
  const task = key === 'task' ? TASK_BY_ID.get(value) : undefined;
  let section =
    key === 'unit' ? (value === 'hirosa' ? 'labs' : 'lessons') : key === 'check' ? 'skills' : key;
  if (task) section = task.lab === 'hirosa' ? 'labs' : task.lab === 'lesson' ? 'lessons' : 'problems';
  if (Object.hasOwn(modules, key)) section = 'labs';
  document.querySelectorAll<HTMLAnchorElement>('[data-section]').forEach((a) => {
    if (a.dataset.section === section) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  header.innerHTML = key === 'home' ? '' : goHomeLink();
  if (task)
    header.innerHTML +=
      task.lab === 'lesson' || task.lab === 'hirosa'
        ? '<a href="#unit/' + task.unit + '">' + task.unitTitle + '</a>'
        : '<a href="#problems">問題集</a>';
  if (Object.hasOwn(sections, key) || key === 'unit' || key === 'check') {
    cleanup = mountIndex(host, key, value);
    window.scrollTo(0, 0);
    return;
  }
  const lab = task?.lab ?? (Object.hasOwn(modules, key) ? (key as LabId) : undefined);
  if (!lab) {
    host.innerHTML = '<p>この教材は見つかりません。</p>' + goHomeLink();
    return;
  }
  host.textContent = '教材をひらいているよ…';
  const onRead = (text: string) => speak(text, true);
  const activeOpen = (id: string, seed?: string) => {
    if (request !== sequence) return;
    rememberActivity(id);
    recordOpen(id, seed);
    if (task && TASK_BY_ID.has(id) && location.hash.split('?')[0] !== taskHref(id))
      history.replaceState(null, '', taskHref(id));
  };
  try {
    if (lab === 'hirosa') {
      const { mountHirosa } = await import('./hirosa');
      if (request !== sequence) return;
      cleanup = mountHirosa(host, {
        taskId: task!.id,
        onOpen: activeOpen,
        onResult: recordAnswer,
        onRead,
        onSupport: (id) => portalProgress.support(id),
      });
    } else if (lab === 'lesson') {
      const { mountLesson } = await import('./lessons/player');
      if (request !== sequence) return;
      cleanup = mountLesson(host, task!.id, {
        onOpen: activeOpen,
        onResult: recordAnswer,
        onNavigate: navigate,
        onRead,
        startAtTest: directCheck,
        onSupport: (id, level) => portalProgress.support(id, level),
      });
    } else {
      const mount = await modules[lab]();
      if (request !== sequence) return;
      const context: GameContext = {
        initialTaskId: task?.id,
        reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
        onNarrate: speak,
        onRead,
        onTaskOpen: activeOpen,
        onTaskCheck: recordAnswer,
        onTaskSupport: (id, level) => portalProgress.support(id, level),
        getCompleted: () => ({ ...progress.completed }),
        onComplete(id, label) {
          if (lab !== 'preschool') portalProgress.complete(id);
          if (progress.completed[id]) return;
          progress.completed[id] = label;
          toast(
            saveProgress(progress) ? '✦ 星を１つ見つけたよ。' : '✦ この画面を閉じるまで星を記録するよ。'
          );
          speak('星を１つ見つけたよ。');
        },
      };
      cleanup = mount(host, context);
    }
    if (task) rememberActivity(task.id);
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
  rememberActivity(null);
  void route();
};
void route();
