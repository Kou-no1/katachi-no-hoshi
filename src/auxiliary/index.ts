import { diagramSvg, svgEscape as esc, type Diagram } from '../geometry/diagram';
import { readingSegments } from '../shared/furigana';
import { answerDraft } from '../shared/answer-draft';
import { AUX_TASKS, makeAuxProblem } from './catalog';
import { position } from './arrangement';
import { DrawingSession, TOOLS, type Tool } from './engine';
import { restoreAuxiliaryDraft } from './draft';
import type { AuxProblem } from './types';
import './style.css';

const pronunciation = (text: string) =>
  readingSegments(text)
    .map((s) => s.reading ?? s.text)
    .join('');
const shortWords: Record<string, string> = {
  垂直二等分線: 'まんなかを直角に通る線',
  角の二等分線: '角を半分にわける線',
  補助線: '考えるために足す線',
  垂線: '直角に交わる線',
  対角線: 'となり合わない頂点をむすぶ線',
  合同: 'ぴったり重なる形',
  相似: '同じ形で大きさを変えたもの',
  平行線: 'のばしても交わらない二本の直線',
  中点: 'まんなかの点',
  半径: '円の中心から円周までの長さ',
  錯角: '平行線の間で反対側にある角',
  底辺: '底にすると決めた辺',
};
function canonicalAnswer(s: string) {
  return s.normalize('NFKC').trim().replace(/\s+/g, '').replace(/−/g, '-');
}
export function answerMatches(actual: string, expected: string) {
  const a = canonicalAnswer(actual),
    b = canonicalAnswer(expected);
  if (!a || !b) return false;
  if (a === b) return true;
  const plain = /^-?(?:\d+(?:\.\d+)?|\.\d+)$/;
  return plain.test(a) && plain.test(b) && Math.abs(Number(a) - Number(b)) < 1e-9;
}
const btn = (act: string, text: string, attrs = '') =>
  '<button type="button" class="button" data-act="' +
  act +
  '" ' +
  attrs +
  '><span>' +
  esc(text) +
  '</span></button>';
function reference(p: AuxProblem, at: number) {
  const solution = p.solutions[at];
  return diagramSvg(p.diagram, {
    extraSegments: solution.segments.map(([a, b], i) => ({ id: 'guide-' + i, a, b, dashed: true })),
    highlighted: solution.segments.map((_, i) => 'guide-' + i),
  });
}
function printSheets(title: string, p: AuxProblem) {
  return (
    '<section class="aux-paper"><h1>' +
    esc(title) +
    '</h1><p>名前 __________________　日付 __________________</p><p>' +
    esc(p.prompt) +
    '</p><p>' +
    p.givens.map(esc).join('　') +
    '</p>' +
    diagramSvg(p.diagram) +
    '<p>考えるために線を引き、わかったことを書きましょう。</p><div class="aux-writing"></div><p>答え __________________　理由 _________________________</p></section>' +
    '<section class="aux-paper aux-answer-sheet"><h1>答えと考え方</h1><p>' +
    esc(p.answer + (p.unit ?? '')) +
    '　' +
    esc(p.explanation) +
    '</p>' +
    p.solutions
      .map(
        (s, i) => '<h2>解き方 ' + (i + 1) + '</h2>' + reference(p, i) + '<p>' + esc(s.reason) + '</p>'
      )
      .join('') +
    '</section>'
  );
}

export function mountAuxiliary(root: HTMLElement, id: string, seed: number, check: boolean, daily = false): () => void {
  const problem = makeAuxProblem(id, seed),
    task = AUX_TASKS.find((t) => t.id === id)!;
  const session = new DrawingSession(problem.diagram),
    abort = new AbortController();
  const params = new URLSearchParams(location.hash.split('?')[1]);
  type Phase = 'predict' | 'draw' | 'answer' | 'done';
  const tiers = ['基本', '標準', '応用', '初見確認'];
  const tier = Math.floor(seed / 2);
  let forecast = '',
    forecastDraft = '',
    observation = '';
  let phase: Phase = 'predict',
    tool: Tool = 'join',
    refs: string[] = [],
    mode: 'draw' | 'inspect' | 'erase' = 'draw';
  let inspect: 'face' | 'edge' | 'angle' = 'face',
    selected = '',
    hints = 0,
    message = '',
    referenceShown = false;
  let prediction = -1,
    discovery = -1,
    result = '',
    self = false,
    simple = !check && tier === 0,
    fraction = 50,
    matched = 0,
    expanded = false;
  const emit = (
    kind: 'line' | 'discovery' | 'theorem' | 'answer' | 'hint' | 'example' | 'self',
    correct?: boolean,
    value?: string,
    level?: number
  ) =>
    root.dispatchEvent(
      new CustomEvent('geometry-step', { bubbles: true, detail: { kind, correct, value, level } })
    );
  const nextHref = '#task/' + encodeURIComponent(id) + '?view=check&seed=' + ((seed + 1) % 8);
  const route =
    '#task/' + encodeURIComponent(id) + '?view=' + (check ? 'check' : 'practice') + '&seed=' + seed;
  if (params.get('print') === '1') {
    root.innerHTML =
      '<article class="aux-lab aux-print"><div class="aux-tools">' +
      btn('print', '印刷する') +
      '<a class="button" href="' +
      route +
      '">問題にもどる</a></div>' +
      printSheets(task.title, problem) +
      '</article>';
    root
      .querySelector('button')!
      .addEventListener('click', () => window.print(), { signal: abort.signal });
    return () => abort.abort();
  }
  const answer = answerDraft({ id, seed, daily, version: task.version }, stored => restoreAuxiliaryDraft(stored, problem));
  const restored = answer.read();
  if (restored) {
    session.restore(restored.commands);
    ({ phase, prediction, discovery, result, forecast, forecastDraft, observation, hints, referenceShown, self } = restored);
    if (phase === 'answer') {
      const solution = session.solutions(problem.solutions)[0];
      if (solution) matched = problem.solutions.indexOf(solution);
      else if (!self) phase = 'draw';
      if (phase === 'answer') mode = 'inspect';
    }
    if (hints) emit('hint', undefined, undefined, hints);
    if (referenceShown) emit('example');
  }
  function saveAnswer() {
    if (phase === 'done') answer.clear();
    else answer.save({
      phase, commands: session.snapshot(), prediction, discovery, result, forecast,
      forecastDraft, observation, hints, referenceShown, self,
    });
  }
  const label = (id: string) => session.pointLabel(id);
  function names() {
    const out: Record<string, string> = {};
    for (const p of session.graph.points) out[p.id] = '点 ' + label(p.id);
    for (const e of [...session.graph.sources, ...session.graph.pieces])
      out[e.id] = label(e.a) + ' と ' + label(e.b) + ' の間';
    for (const [i, r] of session.graph.faces.entries())
      out[r.id] = '図形 ' + (i + 1) + '　' + r.points.map(label).join('・');
    for (const a of session.graph.angles) out[a.id] = '角 ' + [a.from, a.at, a.to].map(label).join('・');
    return out;
  }
  function choices(): string[] {
    if (mode === 'inspect')
      return inspect === 'face'
        ? session.graph.faces.map((v) => v.id)
        : inspect === 'edge'
          ? session.graph.pieces.map((v) => v.id)
          : session.graph.angles.map((v) => v.id);
    if (mode === 'erase') return session.extras.map((v) => v.id);
    return TOOLS[tool].needs[refs.length] === 'edge'
      ? session.graph.sources.map((e) => e.id)
      : session.graph.points.map((p) => p.id);
  }
  function drawing(interactive = true) {
    const graph = session.graph,
      model: Diagram = {
        ...problem.diagram,
        points: graph.points.map((p) => ({ ...p, label: label(p.id) })),
        angles: [...problem.diagram.angles, ...graph.angles],
        regions: [...problem.diagram.regions, ...graph.faces],
      };
    return diagramSvg(model, {
      extraSegments: session.extras,
      interactionSegments: mode === 'inspect' && inspect === 'edge' ? graph.pieces : [],
      selected: [...refs, selected].filter(Boolean),
      selectable: interactive && (phase === 'draw' || phase === 'answer') ? choices() : [],
      entityLabels: names(),
    });
  }
  function drawPanel() {
    const cmd = TOOLS[tool],
      n = names(),
      allowed = choices();
    let body =
      '<label>道具<select data-tool>' +
      Object.entries(TOOLS)
        .map(
          ([key, value]) =>
            '<option value="' +
            key +
            '" ' +
            (key === tool ? 'selected' : '') +
            '>' +
            esc(pronunciation(value.label)) +
            '</option>'
        )
        .join('') +
      '</select></label><p>' +
      esc(cmd.instruction) +
      '</p>';
    if (mode === 'inspect') {
      body =
        '<label>調べるもの<select data-inspect>' +
        (
          [
            ['face', 'かこまれた形'],
            ['edge', 'わかれた辺'],
            ['angle', 'できた角'],
          ] as const
        )
          .map(
            ([key, value]) =>
              '<option value="' +
              key +
              '" ' +
              (inspect === key ? 'selected' : '') +
              '>' +
              esc(pronunciation(value)) +
              '</option>'
          )
          .join('') +
        '</select></label>';
    } else if (mode === 'erase') body = '<p>消したい補助線をえらんでください。</p>';
    if (mode === 'draw' && tool === 'point')
      body +=
        '<label>辺のはじめからの割合（%）<input type="number" min="1" max="99" step="1" data-fraction value="' +
        fraction +
        '"></label>';
    if (refs.length)
      body +=
        '<p>えらんだもの　' +
        refs.map((v) => esc(n[v] ?? v)).join('、') +
        '</p>' +
        btn('cancel', 'えらび直す');
    if (allowed.length)
      body +=
        '<label>図の中か、一覧からえらぶ<select data-pick aria-label="点や辺などの一覧"><option value="">えらんでください</option>' +
        allowed
          .map((v) => '<option value="' + esc(v) + '">' + esc(pronunciation(n[v] ?? v)) + '</option>')
          .join('') +
        '</select></label>' +
        btn('pick', '決める');
    else body += '<p>えらべるものはまだありません。</p>';
    return body;
  }
  function referencePanel() {
    if (!referenceShown) return '';
    return (
      '<section class="aux-reference"><h2>参考の解き方</h2>' +
      problem.solutions.map((s, i) => reference(problem, i) + '<p>' + esc(s.reason) + '</p>').join('') +
      '</section>'
    );
  }
  const field = (key: string, question: string, options: string[], current: number) =>
    '<fieldset><legend>' +
    esc(question) +
    '</legend>' +
    options
      .map(
        (v, i) =>
          '<label class="aux-option"><input type="radio" name="' +
          key +
          '" value="' +
          i +
          '" ' +
          (i === current ? 'checked' : '') +
          '><span>' +
          esc(v) +
          '</span></label>'
      )
      .join('') +
    '</fieldset>';
  function render() {
    const active = root.contains(document.activeElement)
      ? (document.activeElement as HTMLElement)
      : null;
    const oldAct = active?.getAttribute('data-act'),
      oldChoice = active?.getAttribute('data-choice');
    let content = '';
    if (phase === 'predict')
      content =
        field('prediction', problem.prediction, problem.predictionOptions, prediction) +
        btn('predict', '予想を決めて線を引く', 'data-primary');
    if (phase === 'draw')
      content =
        '<div class="aux-modes">' +
        btn('draw-mode', '線を引く', 'aria-pressed="' + (mode === 'draw') + '"') +
        btn('inspect-mode', '図形を調べる', 'aria-pressed="' + (mode === 'inspect') + '"') +
        btn('erase-mode', '線を消す', 'aria-pressed="' + (mode === 'erase') + '"') +
        '</div>' +
        drawPanel() +
        '<div class="aux-actions">' +
        btn('undo', '元にもどす', session.canUndo ? '' : 'disabled') +
        btn('redo', 'やり直す', session.canRedo ? '' : 'disabled') +
        btn('clear', 'すべて消す', session.count ? '' : 'disabled') +
        '</div>' +
        btn('line', '引いた線をたしかめる', 'data-primary');
    if (phase === 'answer')
      content =
        (tier === 2 && !observation
          ? '<div><p>使う辺・角・図形を一つえらぼう。</p>' +
            drawPanel() +
            btn('keep-fact', 'この印を使う') +
            '</div>'
          : '') +
        (tier === 3 && !forecast
          ? '<label>線を引いて分かったことを、数かことばで先に予想しよう。<input data-forecast maxlength="120" value="' +
            esc(forecastDraft) + '"></label>' +
            btn('forecast', '予想を残す')
          : '') +
        (tier === 3 && !forecast
          ? ''
          : field('discovery', problem.discovery, problem.discoveryOptions, discovery)) +
        (problem.choices
          ? field('answer-choice', '答え', problem.choices, problem.choices.indexOf(result))
          : '<label>答え ' +
            esc(problem.unit ?? '') +
            '<input data-answer type="text" autocomplete="off" maxlength="80" value="' +
            esc(result) +
            '"></label>') +
        btn('grade', self ? '自分の考えと比べる' : '答えをたしかめる', 'data-primary') +
        btn('back', '線を引き直す') +
        (tier === 2 && !observation
          ? ''
          : '<details ' +
            (expanded ? 'open' : '') +
            '><summary>できた図形を調べる</summary>' +
            drawPanel() +
            '</details>');
    if (phase === 'done')
      content =
        '<h2>' +
        (self ? '参考解答と見比べました' : 'できた！') +
        '</h2><p>' +
        esc(problem.explanation) +
        '</p><a class="button button-primary" data-journey-next href="' +
        nextHref +
        '">別の図でもう一度</a>' +
        btn('again', '同じ図でもう一度');
    const availability = phase === 'draw' && session.extras.length > 0 && !!message;
    root.innerHTML =
      '<article class="aux-lab"><p>補助線研究室 ・ Lv.' +
      task.level +
      ' ・ ' +
      (check ? '確認' : '練習') +
      ' ・ ' +
      tiers[tier] +
      '</p><h1>' +
      esc(task.title) +
      '</h1><details><summary>むずかしさをえらぶ</summary><nav class="aux-tools">' +
      tiers
        .map(
          (t, i) =>
            '<a class="button" href="#task/' +
            id +
            '?seed=' +
            i * 2 +
            '&view=' +
            (i === 3 ? 'check' : 'practice') +
            '">' +
            t +
            '</a>'
        )
        .join('') +
      '</nav></details><p class="aux-prompt">' +
      esc(problem.prompt) +
      '</p><ul>' +
      problem.givens.map((v) => '<li>' + esc(v) + '</li>').join('') +
      '</ul>' +
      '<div class="aux-layout" data-phase="' +
      phase +
      '"><div class="aux-view"><div data-board>' +
      drawing() +
      '</div>' +
      btn('zoom', '図を大きく見る') +
      '<p>実線はもとの辺、破線は自分で引いた線です。</p></div><aside>' +
      content +
      '</aside></div>' +
      '<p class="aux-status" role="status">' +
      esc(message) +
      '</p>' +
      (availability ? btn('compare', '参考の線と比べる') : '') +
      (phase !== 'done'
        ? '<div class="aux-tools">' +
          btn('hint', hints < 3 ? 'ヒント ' + (hints + 1) : '解説を見る') +
          btn('words', simple ? '数学のことば' : 'やさしいことば') +
          '<a class="button" href="' +
          route +
          '&print=1">プリント</a></div>'
        : '') +
      (simple
        ? '<dl>' +
          Object.entries(shortWords)
            .filter(([word]) =>
              [
                task.title,
                problem.prompt,
                ...problem.givens,
                problem.explanation,
                TOOLS[tool].instruction,
              ]
                .join('')
                .includes(word)
            )
            .map(([word, value]) => '<dt>' + word + '</dt><dd>' + value + '</dd>')
            .join('') +
          '</dl>'
        : '') +
      (hints
        ? '<ol>' +
          problem.hints
            .slice(0, hints)
            .map((v) => '<li>' + esc(v) + '</li>')
            .join('') +
          '</ol>'
        : '') +
      referencePanel() +
      '<dialog class="aux-zoom" aria-label="図の拡大"><div data-zoomed></div>' +
      btn('close', 'とじる') +
      '</dialog></article>';
    const target = oldChoice
      ? root.querySelector<SVGElement>('[data-choice="' + CSS.escape(oldChoice) + '"]')
      : oldAct
        ? root.querySelector<HTMLElement>('[data-act="' + CSS.escape(oldAct) + '"]')
        : null;
    target?.focus?.({ preventScroll: true });
  }
  function resetSelection(next: typeof mode) {
    mode = next;
    refs = [];
    selected = '';
    message = '';
  }
  function captureAnswer() {
    const value = root.querySelector<HTMLInputElement>('[name=discovery]:checked');
    discovery = value ? Number(value.value) : -1;
    if (problem.choices) {
      const selected = root.querySelector<HTMLInputElement>('[name=answer-choice]:checked');
      result = selected ? problem.choices[Number(selected.value)] : '';
    } else result = root.querySelector<HTMLInputElement>('[data-answer]')?.value ?? '';
    expanded = !!root.querySelector('aside details[open]');
  }
  function pick(id: string, click?: MouseEvent) {
    if (!choices().includes(id)) return;
    if (phase === 'answer') captureAnswer();
    if (mode === 'inspect') {
      selected = id;
      message = names()[id] + 'をえらびました。';
      render();
      return;
    }
    if (mode === 'erase') {
      session.remove(id);
      selected = '';
      message = '線を消しました。';
      render();
      return;
    }
    refs.push(id);
    selected = '';
    if (refs.length < TOOLS[tool].needs.length) {
      message =
        'つぎの' + (TOOLS[tool].needs[refs.length] === 'edge' ? '辺' : '点') + 'をえらんでください。';
      render();
      return;
    }
    let ratio = fraction / 100;
    if (tool === 'point' && click && click.detail !== 0) {
      const e = session.graph.sources.find((s) => s.id === id),
        svg = root.querySelector('svg');
      const matrix = svg?.getScreenCTM();
      if (e && matrix) {
        const p = new DOMPoint(click.clientX, click.clientY).matrixTransform(matrix.inverse());
        ratio = position(session.graph.lookup.get(e.a)!, session.graph.lookup.get(e.b)!, p);
      }
    }
    try {
      selected = session.execute({ tool, refs, fraction: ratio });
      message = check
        ? '図に書きこみました。'
        : '図に書きこみました。' + session.graph.faces.length + ' 個の囲まれた形があります。';
    } catch (error) {
      message = (error as Error).message;
    }
    refs = [];
    render();
  }
  function handle(action: string) {
    if (phase === 'answer') captureAnswer();
    if (action === 'print') {
      window.print();
      return;
    }
    if (action === 'zoom') {
      root.querySelector('[data-zoomed]')!.innerHTML = drawing(false);
      root.querySelector<HTMLDialogElement>('.aux-zoom')!.showModal();
      return;
    }
    if (action === 'close') {
      root.querySelector<HTMLDialogElement>('.aux-zoom')!.close();
      return;
    }
    if (action === 'again') {
      return void mountAgain();
    }
    if (action === 'keep-fact') {
      if (!selected) {
        message = '先に一覧か図の中で、使う辺・角・図形をえらぼう。';
      } else {
        observation = names()[selected] ?? selected;
        emit('discovery', undefined, observation);
        message = '印を残しました。' + observation;
      }
      render();
      return;
    }
    if (action === 'forecast') {
      forecast = root.querySelector<HTMLInputElement>('[data-forecast]')?.value.trim() ?? '';
      message = forecast ? '予想を残しました。根拠と答えをたしかめよう。' : '予想を数かことばで書こう。';
      if (forecast) emit('discovery', undefined, forecast);
      render();
      return;
    }
    if (action === 'grade' && ((tier === 2 && !observation) || (tier === 3 && !forecast))) {
      message = tier === 2 ? '使う辺・角・図形を選んで、印を残そう。' : '先に自分の予想を残そう。';
      render();
      return;
    }
    if (action === 'predict') {
      const picked = root.querySelector<HTMLInputElement>('[name=prediction]:checked');
      if (!picked) {
        message = '先に予想を一つえらんでください。';
      } else {
        emit(
          'theorem',
          Number(picked.value) === problem.predictionIndex,
          problem.predictionOptions[Number(picked.value)]
        );
        phase = 'draw';
        message = '予想を図でためしましょう。';
      }
    }
    if (action === 'draw-mode' || action === 'inspect-mode' || action === 'erase-mode')
      resetSelection(action === 'draw-mode' ? 'draw' : action === 'inspect-mode' ? 'inspect' : 'erase');
    if (action === 'cancel') {
      refs = [];
      message = 'はじめからえらび直せます。';
    }
    if (action === 'pick') {
      const id = root.querySelector<HTMLSelectElement>('[data-pick]')?.value;
      if (id) {
        pick(id);
        return;
      }
      message = '先に一覧からえらんでください。';
    }
    if (action === 'undo' || action === 'redo' || action === 'clear') {
      if (action === 'undo') session.undo();
      else if (action === 'redo') session.redo();
      else session.clear();
      refs = [];
      selected = '';
      message = '図を更新しました。';
    }
    if (action === 'line') {
      if (!session.extras.length) {
        message = '先に線を引いてみましょう。';
      } else {
        const matches = session.solutions(problem.solutions);
        if (matches.length) {
          matched = problem.solutions.indexOf(matches[0]);
          emit('line', true, matches[0].segments.map((s) => s.join('–')).join('、'));
          phase = 'answer';
          resetSelection('inspect');
          message = '線からわかることを考えましょう。';
        } else {
          emit('line', undefined, '参考外');
          message =
            'この線を使った解き方は、参考の線と見比べて考えられます。線を引き直すこともできます。';
        }
      }
    }
    if (action === 'compare') {
      self = true;
      referenceShown = true;
      emit('example');
      phase = 'answer';
      resetSelection('inspect');
    }
    if (action === 'back') {
      observation = '';
      forecast = '';
      forecastDraft = '';
      phase = 'draw';
      self = false;
      resetSelection('draw');
    }
    if (action === 'hint') {
      if (hints < 3) {
        hints++;
        emit('hint', undefined, undefined, hints);
      } else {
        referenceShown = true;
        emit('example');
      }
      message = '';
    }
    if (action === 'words') {
      simple = !simple;
      message = '';
    }
    if (action === 'grade') {
      if (discovery < 0 || !result.trim()) message = '見つけたことと答えを入れてください。';
      else {
        const found = discovery === problem.discoveryIndex,
          correct = answerMatches(result, problem.answer);
        emit('discovery', found, problem.discoveryOptions[discovery]);
        if (self) {
          emit('self', undefined, result);
          phase = 'done';
          message = 'ほかの図でも自分の考えをためせます。';
        } else {
          emit('answer', found && correct, result);
          if (found && correct) {
            phase = 'done';
            referenceShown = true;
            message = problem.solutions[matched].reason;
          } else
            message = found
              ? '見つけたことを使って、答えをもう一度たしかめましょう。'
              : '引いた線でできた辺・角・図形をもう一度調べましょう。';
        }
      }
    }
    render();
  }
  let currentCleanup: (() => void) | undefined;
  function mountAgain() {
    answer.clear();
    abort.abort();
    currentCleanup = mountAuxiliary(root, id, seed, check, daily);
    root.dispatchEvent(new CustomEvent('geometry-retry', { bubbles: true }));
  }
  root.addEventListener(
    'click',
    (e) => {
      const item = (e.target as Element).closest<HTMLElement>('[data-act],[data-choice]');
      if (!item) return;
      if (item.hasAttribute('data-choice')) pick(item.getAttribute('data-choice')!, e);
      else handle(item.dataset.act!);
      if (!abort.signal.aborted && item.dataset.act !== 'print') saveAnswer();
    },
    { signal: abort.signal }
  );
  root.addEventListener(
    'change',
    (e) => {
      const el = e.target as HTMLInputElement;
      if (el.name === 'prediction') {
        prediction = Number(el.value);
        saveAnswer();
      } else if (el.name === 'discovery' || el.name === 'answer-choice') {
        captureAnswer();
        saveAnswer();
      }
      if (el.hasAttribute('data-tool')) {
        tool = el.value as Tool;
        resetSelection('draw');
        render();
      }
      if (el.hasAttribute('data-inspect')) {
        if (phase === 'answer') captureAnswer();
        inspect = el.value as typeof inspect;
        selected = '';
        render();
      }
      if (el.hasAttribute('data-fraction')) fraction = Number(el.value);
    },
    { signal: abort.signal }
  );
  root.addEventListener('input', (e) => {
    const input = e.target as HTMLInputElement;
    if (input.hasAttribute('data-answer')) captureAnswer();
    else if (input.hasAttribute('data-forecast')) forecastDraft = input.value;
    else return;
    saveAnswer();
  }, { signal: abort.signal });
  root.addEventListener(
    'keydown',
    (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && (e.target as Element).matches('g[data-choice]')) {
        e.preventDefault();
        pick((e.target as Element).getAttribute('data-choice')!);
        saveAnswer();
      }
    },
    { signal: abort.signal }
  );
  render();
  return () => {
    abort.abort();
    currentCleanup?.();
  };
}
