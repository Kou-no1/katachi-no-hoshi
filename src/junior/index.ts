import { svgEscape as esc } from '../geometry/diagram';
import { answerDraft } from '../shared/answer-draft';
import { DIFFICULTIES, JUNIOR_TASKS, juniorHref, juniorSeed } from './catalog';
import { drawFigure } from './figures';
import { easyWords, juniorWording } from './glossary';
import { juniorQuestion } from './model';
import { COMPASS_IDS, PROOF_IDS, juniorPaper } from './print';
import { matches } from './types';
import './style.css';

function hintLevel(value: unknown): number {
  return value === 1 || value === 2 ? value : 0;
}

export function mountJunior(
  root: HTMLElement,
  id: string,
  rawSeed: number,
  check: boolean,
  daily = false
): () => void {
  const task = JUNIOR_TASKS.find((t) => t.id === id);
  if (!task) throw Error('Unknown junior task ' + id);
  const t = task,
    seed = juniorSeed(rawSeed),
    p = juniorQuestion(id, seed),
    tier = Math.floor(seed / 2);
  const abort = new AbortController();
  const href = juniorHref(id, seed, check);
  const qs = new URLSearchParams(location.hash.split('?')[1]);
  const printing = qs.get('print') === '1';
  const draft = answerDraft({ id, seed: String(seed), version: task.version, daily }, (stored) => {
    if (!stored || typeof stored !== 'object') return;
    const value = stored as Record<string, unknown>;
    const guess = typeof value.guess === 'string' &&
      (p.choices ? p.choices.includes(value.guess) : value.guess.length <= 40) ? value.guess : '';
    const hint = hintLevel(value.hint);
    const stage = hintLevel(value.stage);
    const support = Math.max(hint, stage, hintLevel(value.support));
    if (guess || support) return { guess, hint, stage, support };
  });
  const saved = printing ? undefined : draft.read();
  let answers = false,
    easy = false,
    stage = saved?.stage ?? 0,
    hint = saved?.hint ?? 0,
    guess = saved?.guess ?? '',
    support = saved?.support ?? 0,
    solved = false,
    feedback = '';
  const emit = (kind: string, detail: { correct?: boolean; level?: number; value?: string } = {}) => {
    root.dispatchEvent(
      new CustomEvent('geometry-step', { bubbles: true, detail: { kind, ...detail } })
    );
  };
  const focus = (s: string) => root.querySelector<HTMLElement>(s)?.focus({ preventScroll: true });
  const button = (action: string, label: string, primary = false) =>
    '<button type="button" class="button' +
    (primary ? ' button-primary' : '') +
    '" data-jr="' +
    action +
    '">' +
    label +
    '</button>';
  const action = (s: string) => root.querySelector<HTMLElement>('[data-jr="' + s + '"]');
  function saveDraft() {
    if (printing || solved) return;
    if (guess || support) draft.save({ guess, hint, stage, support });
    else draft.clear();
  }
  function status() {
    const live = root.querySelector<HTMLElement>('.jr-feedback');
    if (live) live.textContent = feedback;
  }
  function render() {
    if (printing) {
      root.innerHTML =
        '<section class="jr-page jr-print-view"><div class="jr-noprint"><a class="button" href="' +
        href +
        '">問題へもどる</a>' +
        button('paper-side', answers ? '問題用紙を見る' : '解答を見る') +
        button('print', '印刷する', true) +
        '</div>' +
        juniorPaper(t, seed, answers) +
        '</section>';
      return;
    }
    const next = seed % 2 === 0 ? seed + 1 : seed - 1;
    const words = (s: string) => esc(easy ? juniorWording(s) : s);
    const assist =
      stage > 0
        ? '<p class="jr-reason" aria-live="polite">' +
          words(stage === 1 ? p.hint : p.reasoning) +
          '</p>'
        : '';
    const supportLink = COMPASS_IDS.has(id)
      ? '<a class="button" href="#compass/' + id + '?seed='+seed+'">作図工房で作図する</a>'
      : PROOF_IDS.has(id)
        ? '<a class="button" href="#proof/' + id + '?seed='+seed+'">証明を組み立てる</a>'
        : '';
    const spaceLink = [
      'jr-space-distance',
      'jr-line-plane',
      'jr-projection',
      'jr-revolution',
    ].includes(id)
      ? '<a class="button" href="#space-lab">立体をまわして調べる</a>'
      : '';
    const controls = solved
      ? '<a class="button button-primary" data-journey-next href="' + juniorHref(id, next) + '">ちがう図でもう一度</a>'
      : '<form class="jr-answer">' +
        (p.choices
          ? '<fieldset><legend>答えをえらぶ</legend>' +
            p.choices
              .map(
                (s, i) =>
                  '<label class="jr-option"><input type="radio" name="jr-answer" value="' +
                  i +
                  '" ' +
                  (guess === s ? 'checked' : '') +
                  '><span>' +
                  esc(s) +
                  '</span></label>'
              )
              .join('') +
            '</fieldset>'
          : '<label>答え<input class="jr-number" type="text" inputmode="decimal" maxlength="40" autocomplete="off" name="jr-answer" value="' +
            esc(guess) +
            '"></label><span>' +
            esc(p.unit) +
            '</span>') +
        '<button type="submit" class="button button-primary">たしかめる</button></form>';
    root.innerHTML =
      '<article class="jr-page"><div class="jr-top"><p>' +
      esc(t.grade + ' ・ ' + DIFFICULTIES[tier]) +
      '</p>' +
      button('words', easy ? '数学のことばへ' : 'やさしいことばへ') +
      '</div><h1>' +
      esc(t.title) +
      '</h1>' +
      (easy ? '<p class="jr-easy">' + esc(easyWords[id.slice(3)]) + '</p>' : '') +
      '<p class="jr-given">' +
      words(p.given) +
      '</p><h2>' +
      words(p.ask) +
      '</h2>' +
      '<div class="jr-work"><div class="jr-board"><div class="jr-canvas">' +
      drawFigure(p.figure, stage) +
      '</div>' +
      button('zoom', '図を大きく') +
      '<details><summary>図をことばで読む</summary><p>' +
      esc(p.figure.description) +
      '</p></details></div>' +
      '<aside class="jr-tools">' +
      controls +
      (!solved ? button('hint', 'ヒント') : '') +
      '</aside></div><p class="jr-feedback" aria-live="polite">' +
      esc(feedback) +
      '</p>' +
      (hint && !solved
        ? '<p class="jr-hint">' + words(hint === 1 ? p.principle : p.hint) + '</p>'
        : '') +
      '<section class="jr-demo"><h2>動く解説</h2><p>' +
      words(p.principle) +
      '</p><div class="jr-actions">' +
      (stage > 0 ? button('back', 'ひとつ前へ') : '') +
      (stage < 2 ? button('step', stage === 0 ? '図にしるしをつける' : '根拠をたしかめる') : '') +
      '</div>' +
      assist +
      '</section>' +
      '<nav class="jr-routes">' +
      supportLink +
      spaceLink +
      '<a class="button" href="' +
      href +
      '&amp;print=1">プリント</a></nav>' +
      '<details class="jr-levels"><summary>問題の段階をえらぶ</summary>' +
      DIFFICULTIES.map(
        (name, i) => '<a class="button" href="' + juniorHref(id, 2 * i) + '">' + name + '</a>'
      ).join('') +
      '</details>' +
      '<dialog class="jr-zoom">' +
      drawFigure(p.figure, stage) +
      button('close', 'とじる') +
      '</dialog></article>';
  }
  function submit() {
    if (solved) return;
    if (!guess.trim()) {
      feedback = '先に答えを入れてね。';
      status();
      focus('.jr-answer input');
      return;
    }
    solved = matches(p, guess);
    emit('answer', { correct: solved, value: guess });
    if (solved) {
      draft.clear();
      stage = 2;
      feedback = 'できた！　答えは ' + p.answer + (p.unit ? ' ' + p.unit : '') + '。';
      render();
      focus('.jr-tools a');
    } else {
      feedback = 'もういちど、条件と聞かれたことを見てみよう。';
      status();
    }
  }
  root.addEventListener(
    'submit',
    (e) => {
      if ((e.target as HTMLElement).matches('.jr-answer')) {
        e.preventDefault();
        submit();
      }
    },
    { signal: abort.signal }
  );
  root.addEventListener(
    'input',
    (e) => {
      const el = e.target as HTMLInputElement;
      if (el.name !== 'jr-answer') return;
      guess = p.choices ? (p.choices[Number(el.value)] ?? '') : el.value;
      saveDraft();
      feedback = '';
      status();
    },
    { signal: abort.signal }
  );
  root.addEventListener(
    'click',
    (e) => {
      const el = (e.target as Element).closest<HTMLElement>('[data-jr]');
      if (!el) return;
      switch (el.dataset.jr) {
        case 'words':
          easy = !easy;
          render();
          focus('[data-jr="words"]');
          break;
        case 'hint':
          hint = Math.min(hint + 1, 2);
          support = Math.max(hint, support);
          emit('hint', { level: hint });
          saveDraft();
          render();
          focus('[data-jr="hint"]');
          break;
        case 'step':
          stage = Math.min(stage + 1, 2);
          if (!solved) {
            support = Math.max(stage, support);
            emit(stage === 2 ? 'example' : 'hint', { level: stage });
            saveDraft();
          }
          render();
          (action('step') ?? action('back'))?.focus({ preventScroll: true });
          break;
        case 'back':
          stage = Math.max(stage - 1, 0);
          saveDraft();
          render();
          (action('back') ?? action('step'))?.focus({ preventScroll: true });
          break;
        case 'zoom':
          root.querySelector<HTMLDialogElement>('dialog')?.showModal();
          break;
        case 'close':
          root.querySelector<HTMLDialogElement>('dialog')?.close();
          break;
        case 'paper-side':
          answers = !answers;
          if (answers) emit('example', { level: 2 });
          render();
          focus('[data-jr="paper-side"]');
          break;
        case 'print':
          window.print();
          break;
      }
    },
    { signal: abort.signal }
  );
  // Printed prompts reveal both variants. The portal can retain their exposure separately.
  if (printing) {
    emit('example', { value: String(seed), level: 1 });
    emit('example', { value: String(seed % 2 ? seed - 1 : seed + 1), level: 1 });
  }
  if (support) emit('hint', { level: support });
  render();
  return () => abort.abort();
}
