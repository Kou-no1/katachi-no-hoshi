import { diagramSvg, svgEscape } from '../geometry/diagram';
import { answerDraft } from '../shared/answer-draft';
import { canonicalSeed, elementaryHref, elementaryTask } from './catalog';
import { answerText, makeProblem, matchesAnswer, type Problem } from './model';
import './player.css';

interface ElementaryContext {
  seed?: string;
  daily?: boolean;
  startAtTest?: boolean;
  onOpen: (id: string, seed: string) => void;
  onResult: (
    id: string,
    correct: boolean,
    supported: boolean,
    answer: string,
    hintLevel?: number
  ) => void;
  onSupport?: (id: string, hintLevel: number) => void;
  onRead?: (text: string) => void;
  onExample?: (id: string) => void;
}
interface ElementaryDraft {
  answer: string | string[];
  hints: 0 | 1;
}

const numericAnswerLength = 30;

function decodeDraft(problem: Problem, value: unknown): ElementaryDraft | undefined {
  if (!value || typeof value !== 'object') return;
  const { answer, hints } = value as Partial<ElementaryDraft>;
  if (hints !== 0 && hints !== 1) return;
  if (problem.kind === 'number') {
    if (typeof answer === 'string' && answer.length <= numericAnswerLength) return { answer, hints };
    return;
  }
  if (!Array.isArray(answer) || answer.length > (problem.kind === 'multi' ? problem.options.length : 1)) return;
  const choices = new Set(problem.options.map(option => option.id));
  if (answer.every(option => choices.has(option)) && new Set(answer).size === answer.length)
    return { answer, hints };
}
function drawing(
  problem: Problem,
  selected: readonly string[],
  reveal = false,
  canChoose = false,
  grid = false
) {
  return diagramSvg(problem.diagram, {
    selected,
    highlighted: reveal ? problem.highlight : [],
    extraSegments: reveal ? problem.guide : [],
    selectable: canChoose ? problem.options.map((o) => o.id) : [],
    grid,
  });
}
function printHref(id: string, seed: string, daily = false) {
  return '#print/' + encodeURIComponent(id) + '?seed=' + encodeURIComponent(seed) + (daily ? '&daily=1' : '');
}
export function mountElementary(host: HTMLElement, id: string, ctx: ElementaryContext): () => void {
  const task = elementaryTask(id),
    seed = canonicalSeed(id, ctx.seed ?? 0);
  const problem = makeProblem(id, seed),
    example = makeProblem(id, 'example');
  const draft = answerDraft({ id, seed, version: task.version, daily: ctx.daily }, value => decodeDraft(problem, value));
  const abort = new AbortController();
  let mode: 'example' | 'check' = 'check';
  let chosen: string[] = [],
    number = '',
    hints: 0 | 1 = 0,
    solved = false,
    wrong = false,
    opened = false;
  const q = <T extends HTMLElement>(sel: string) => host.querySelector<T>(sel)!;
  const next = Number(seed) + 1;
  const current = () => (mode === 'example' ? example : problem);
  const status = () =>
    solved ? 'できた！　' + problem.explanation : wrong ? 'もういちど 図と くらべてみよう。' : '';
  function saveAnswer() {
    const answer = problem.kind === 'number' ? number : chosen;
    if (answer.length || hints) draft.save({ answer, hints });
    else draft.clear();
  }
  function choiceButtons() {
    return problem.options
      .map(
        (o) =>
          '<button type="button" class="button" data-choice="' +
          o.id +
          '" aria-pressed="' +
          chosen.includes(o.id) +
          '">' +
          svgEscape(o.text) +
          '</button>'
      )
      .join('');
  }
  function updateInstructions() {
    const action = host.querySelector<HTMLElement>('[data-answer-guide]');
    if (!action) return;
    const isNumber = problem.kind === 'number';
    const ready = isNumber ? number.trim().length > 0 : chosen.length > 0;
    const diagramChoice = !!q('.el-board').querySelector('[data-choice]');
    let text: string;
    if (ready) {
      text = problem.kind === 'multi'
        ? chosen.length + 'こ えらんだよ。ぜんぶ えらんだら「こたえあわせ」を おそう。'
        : '「こたえあわせ」を おそう。';
    } else if (isNumber) {
      text = '図を 見て、答えの わくに 数を 入れよう。';
    } else {
      const pointsOnly = problem.options.every(option => problem.diagram.points.some(p => p.id === option.id));
      const where = diagramChoice ? (pointsOnly ? '図の点か、答えのボタンで' : '図の中か、答えのボタンで') : '答えのボタンで';
      text = where + (problem.kind === 'multi' ? ' あてはまるものを ぜんぶ えらぼう。' : ' ひとつ えらぼう。');
    }
    if (action.dataset.message !== text) {
      action.textContent = text;
      action.dataset.message = text;
    }
    q<HTMLButtonElement>('[data-act=submit]').disabled = !ready;
    const zoomGuide = q<HTMLElement>('[data-zoom-guide]');
    zoomGuide.textContent = diagramChoice && !ready ? '図から 答えを えらべるよ。' :
      '「とじる」を おして、もとの 問題に もどろう。';
  }
  function render() {
    const p = current(),
      isExample = mode === 'example';
    let controls: string;
    if (isExample) {
      controls =
        '<button class="button button-primary" data-act="check-mode">べつの 図で ためす</button>';
    } else if (solved) {
      controls =
        '<a class="button button-primary" data-journey-next href="' +
        elementaryHref(id, next) +
        '">つぎの 図へ</a><button class="button" data-act="retry">同じ 図を もういちど</button>';
    } else {
      controls =
        (p.kind === 'number'
          ? '<label>答え<input data-number inputmode="decimal" autocomplete="off" maxlength="' +
            numericAnswerLength +
            '" aria-label="答え ' +
            svgEscape(p.unit) +
            '"></label><span>' +
            svgEscape(p.unit) +
            '</span>'
          : choiceButtons()) +
        '<button class="button button-primary" data-act="submit">こたえあわせ</button><button class="button" data-act="hint">ヒント</button>';
    }
    host.innerHTML =
      '<article class="el-page"><p class="el-grade">' +
      task.grade +
      ' ・ ' +
      (isExample ? 'れいだい' : 'たしかめ問題') +
      '</p><h1>' +
      svgEscape(task.title) +
      '</h1>' +
      '<p class="el-prompt">' +
      svgEscape(p.prompt) +
      '</p>' +
      (!isExample && !solved ? '<p class="el-answer-guide" data-answer-guide aria-live="polite"></p>' : '') +
      '<div class="el-play"><div><div class="el-board">' +
      drawing(p, isExample ? [] : chosen, isExample || solved, !isExample && !solved) +
      '</div><button class="button" data-act="zoom">図を 大きく</button></div><aside class="el-controls">' +
      controls +
      '</aside></div>' +
      (isExample
        ? '<p class="el-explain">' + svgEscape(example.explanation) + '</p>'
        : '<p class="el-hint" ' +
          (hints ? '' : 'hidden') +
          '>' +
          svgEscape(p.hint) +
          '</p><p class="el-result" aria-live="polite">' +
          svgEscape(status()) +
          '</p>') +
      '<div class="el-links">' +
      (!isExample ? '<button class="button" data-act="example">べつの れいだいを 見る</button>' : '') +
      '<button class="button" data-act="read">よんで</button><a class="button" href="' +
      printHref(id, seed, ctx.daily) +
      '">プリント</a></div>' +
      '<details><summary>図を ことばで よむ</summary><p>' +
      svgEscape(p.diagram.description) +
      '</p></details>' +
      '<dialog class="el-zoom" aria-label="大きい図"><div data-large></div><p data-zoom-guide></p><button class="button" data-act="close">とじる</button></dialog></article>';
    if (!isExample && !solved && p.kind === 'number')
      q<HTMLInputElement>('[data-number]').value = number;
    updateInstructions();
  }
  function enterCheck(recentExample: boolean) {
    const saved = draft.read();
    mode = 'check';
    solved = wrong = false;
    chosen = Array.isArray(saved?.answer) ? saved.answer : [];
    number = typeof saved?.answer === 'string' ? saved.answer : '';
    const exampleUsed = recentExample && (opened || !!saved);
    hints = exampleUsed ? 1 : saved?.hints ?? 0;
    ctx.onOpen(id, seed);
    opened = true;
    if (hints) ctx.onSupport?.(id, hints);
    if (exampleUsed && !saved?.hints) saveAnswer();
    render();
  }
  function choose(choice: string) {
    if (mode !== 'check' || solved || !problem.options.some((o) => o.id === choice)) return;
    chosen =
      problem.kind === 'multi'
        ? chosen.includes(choice)
          ? chosen.filter((k) => k !== choice)
          : [...chosen, choice]
        : [choice];
    saveAnswer();
    wrong = false;
    q('.el-result').textContent = '';
    q('.el-board').innerHTML = drawing(problem, chosen, false, true);
    host
      .querySelectorAll<HTMLButtonElement>('.el-controls [data-choice]')
      .forEach((el) => el.setAttribute('aria-pressed', String(chosen.includes(el.dataset.choice!))));
    if (q<HTMLDialogElement>('dialog').open)
      q('[data-large]').innerHTML = drawing(problem, chosen, false, true);
    updateInstructions();
  }
  function submit() {
    if (mode !== 'check' || solved) return;
    if (problem.kind === 'number' ? !number.trim() : !chosen.length) {
      q('.el-result').textContent = '先に 答えを 入れてね。';
      return;
    }
    const answer = problem.kind === 'number' ? number : chosen;
    solved = matchesAnswer(problem, answer);
    wrong = !solved;
    if (solved) draft.clear();
    ctx.onResult(
      id,
      solved,
      hints > 0,
      typeof answer === 'string' ? answer : JSON.stringify([...answer].sort()),
      hints
    );
    if (solved) {
      render();
      q<HTMLAnchorElement>('.el-controls a').focus({ preventScroll: true });
    } else q('.el-result').textContent = status();
  }
  host.addEventListener(
    'input',
    (e) => {
      const el = e.target as HTMLInputElement;
      if (el.matches('[data-number]')) {
        number = el.value.slice(0, numericAnswerLength);
        saveAnswer();
        if (wrong) {
          wrong = false;
          q('.el-result').textContent = '';
        }
        updateInstructions();
      }
    },
    { signal: abort.signal }
  );
  host.addEventListener(
    'keydown',
    (e) => {
      const el = e.target as Element;
      if (e.key === 'Enter' && el.matches('[data-number]')) {
        e.preventDefault();
        submit();
      }
      const target = el.closest<SVGElement>('svg [data-choice]');
      if (target && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const choice = target.dataset.choice!;
        const large = Boolean(target.closest('dialog'));
        choose(choice);
        host
          .querySelector<SVGElement>(
            (large ? '[data-large]' : '.el-board') + ' [data-choice="' + choice + '"]'
          )
          ?.focus({ preventScroll: true });
      }
    },
    { signal: abort.signal }
  );
  host.addEventListener(
    'click',
    (e) => {
      const el = (e.target as Element).closest<HTMLElement>('[data-choice],[data-act]');
      if (!el) return;
      if (el.dataset.choice) {
        choose(el.dataset.choice);
        return;
      }
      switch (el.dataset.act) {
        case 'submit':
          submit();
          break;
        case 'example':
          if (!solved) {
            hints = 1;
            saveAnswer();
          }
          mode = 'example';
          ctx.onExample?.(id);
          render();
          q<HTMLElement>('[data-act=check-mode]').focus({ preventScroll: true });
          break;
        case 'check-mode':
          enterCheck(true);
          break;
        case 'retry':
          draft.clear();
          enterCheck(false);
          break;
        case 'hint':
          hints = 1;
          ctx.onSupport?.(id, 1);
          saveAnswer();
          q('.el-hint').hidden = false;
          break;
        case 'read':
          ctx.onRead?.(
            [
              current().prompt,
              host.querySelector<HTMLElement>('[data-answer-guide]')?.dataset.message ?? '',
              current().diagram.description,
              mode === 'example' ? example.explanation : hints ? problem.hint : '',
            ].join(' ')
          );
          break;
        case 'zoom':
          q('[data-large]').innerHTML = drawing(
            current(),
            mode === 'example' ? [] : chosen,
            mode === 'example' || solved,
            mode === 'check' && !solved
          );
          q<HTMLDialogElement>('dialog').showModal();
          break;
        case 'close':
          q<HTMLDialogElement>('dialog').close();
          break;
      }
    },
    { signal: abort.signal }
  );
  if (ctx.startAtTest === false && !ctx.seed) {
    mode = 'example';
    ctx.onExample?.(id);
    render();
  } else enterCheck(false);
  return () => {
    abort.abort();
    host.querySelector('dialog')?.close();
    host.replaceChildren();
  };
}

type PaperLevel = 'basic' | 'standard' | 'extra';
export function sheetSeeds(id: string, seed: string, count: number, level: PaperLevel): number[] {
  const size = elementaryTask(id).variantCount;
  // Family presets are ordered by geometric complexity or number size.
  const start =
    (Number(canonicalSeed(id, seed)) +
      (level === 'extra' ? Math.ceil(size * 0.65) : level === 'standard' ? Math.floor(size / 3) : 0)) %
    size;
  return Array.from({ length: Math.min(Math.max(1, count), size) }, (_, i) => (start + i) % size);
}
export function mountWorksheet(
  host: HTMLElement,
  id: string,
  rawSeed: string = '0',
  onExposure?: (id: string, seed: string) => void,
  daily = false
): () => void {
  const task = elementaryTask(id),
    seed = canonicalSeed(id, rawSeed),
    abort = new AbortController();
  host.innerHTML =
    '<section class="el-paper"><div class="el-paper-controls"><h1>図形の プリント</h1><p>' +
    svgEscape(task.title) +
    '</p>' +
    '<label>問題の 数 <select data-count>' +
    [1, 2, 4, 6]
      .filter((n) => n <= task.variantCount)
      .map((n) => '<option ' + (n === 2 ? 'selected' : '') + '>' + n + '</option>')
      .join('') +
    '</select></label>' +
    '<label>むずかしさ <select data-level><option value="basic">きほん</option><option value="standard">ひょうじゅん</option><option value="extra">ちょうせん</option></select></label>' +
    '<label><input type="checkbox" data-grid> ほうがんを つける</label><label><input type="checkbox" data-solutions checked> 答えと 考え方を つける</label>' +
    '<button class="button button-primary" data-print>いんさつする</button><a class="button" href="' +
    elementaryHref(id, seed, daily) +
    '">問題へ</a></div><div class="el-sheets"></div></section>';
  const query = <T extends HTMLElement>(s: string) => host.querySelector<T>(s)!;
  const exposed = new Set<number>();
  function draw() {
    const count = Number(query<HTMLSelectElement>('[data-count]').value),
      level = query<HTMLSelectElement>('[data-level]').value as PaperLevel;
    const grid = query<HTMLInputElement>('[data-grid]').checked,
      answers = query<HTMLInputElement>('[data-solutions]').checked;
    const seeds = sheetSeeds(id, seed, count, level);
    for (const shown of seeds) {
      if (!exposed.has(shown)) {
        exposed.add(shown);
        onExposure?.(id, String(shown));
      }
    }
    const section = (key: boolean) =>
      seeds
        .map((s, index) => {
          const p = makeProblem(id, s);
          const choices = p.options.map((o) => svgEscape(o.text)).join('　');
          const scaffold =
            level === 'basic'
              ? '<p>てがかり　' + svgEscape(p.hint) + '</p>'
              : level === 'extra'
                ? '<p>考え方も かこう。図に しるしを つけて、どうして そうなるか せつめいしよう。</p>'
                : '';
          return (
            '<section class="el-paper-question"><h3>' +
            (index + 1) +
            '．' +
            svgEscape(p.prompt) +
            '</h3>' +
            drawing(p, [], key, false, grid) +
            (key
              ? '<p><b>' + svgEscape(answerText(p)) + '</b>　' + svgEscape(p.explanation) + '</p>'
              : scaffold +
                '<p>' +
                choices +
                '</p><div class="el-writing ' +
                (grid ? 'el-grid' : '') +
                '">答え　' +
                (p.unit ? '（' + svgEscape(p.unit) + '）' : '') +
                '</div>') +
            '</section>'
          );
        })
        .join('');
    query('.el-sheets').innerHTML =
      '<div class="el-paper-group"><h2>' +
      svgEscape(task.title) +
      '</h2><p>' +
      task.grade +
      '　・　なまえ　　　　　　　　　　　　</p>' +
      section(false) +
      '</div>' +
      (answers
        ? '<div class="el-paper-group el-paper-key"><h2>答えと 考え方</h2>' + section(true) + '</div>'
        : '');
  }
  draw();
  host.addEventListener('change', draw, { signal: abort.signal });
  query('[data-print]').addEventListener('click', () => window.print(), { signal: abort.signal });
  return () => {
    abort.abort();
    host.replaceChildren();
  };
}
