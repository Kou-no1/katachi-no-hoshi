import { diagramSvg, svgEscape as esc } from '../geometry/diagram';
import { answerDraft } from '../shared/answer-draft';
import { makeProof } from './catalog';
import { restoreProofDraft } from './draft';
import { checkProof, checkStep, ruleStep, sampleSteps, type Step } from './model';
import './style.css';

const stages = [
  '辺や角を選ぶ',
  '頂点を対応させる',
  '定理を選ぶ',
  '空欄をうめる',
  '根拠を並べる',
  '証明を組み立てる',
  '自分の言葉で書く',
];
const button = (key: string, text: string, main = false) =>
  '<button type="button" data-act="' +
  key +
  '" class="button' +
  (main ? ' button-primary' : '') +
  '">' +
  text +
  '</button>';
const option = (value: string, label: string, selected = false) =>
  '<option value="' +
  esc(value) +
  '"' +
  (selected ? ' selected' : '') +
  '>' +
  esc(label) +
  '</option>';

export function mountProof(
  root: HTMLElement,
  id: string,
  rawSeed: number,
  check: boolean,
  daily = false
): () => void {
  const seed = Number.isSafeInteger(rawSeed) ? ((rawSeed % 8) + 8) % 8 : 0;
  const task = makeProof(id, seed),
    byFact = new Map(task.facts.map((f) => [f.id, f])),
    byRule = new Map(task.rules.map((r) => [r.id, r]));
  const factText = (key: string) => byFact.get(key)!.text;
  const reference = sampleSteps(task);
  const referenceText = (s: Step) =>
    s.needs.map(factText).join('、') +
    '。' +
    byRule.get(s.rule)!.name +
    'より、' +
    factText(s.claim) +
    '。';
  const params = new URLSearchParams(location.hash.split('?')[1]);
  const href = (newSeed: number) =>
    '#proof/' + id + '?view=' + (check ? 'check' : 'practice') + '&seed=' + newSeed;
  const abort = new AbortController(),
    signal = abort.signal;
  const emit = (kind: string, correct?: boolean, value = '', level?: number) =>
    root.dispatchEvent(
      new CustomEvent('geometry-step', { bubbles: true, detail: { kind, correct, value, level } })
    );
  const renderFigure = (selected: string[] = [], interactive = true) =>
    diagramSvg(task.diagram, {
      selected,
      selectable: interactive
        ? [...task.diagram.points, ...task.diagram.edges, ...task.diagram.angles].map((e) => e.id)
        : [],
      entityLabels: Object.fromEntries([
        ...task.diagram.points.map((p) => [p.id, '頂点 ' + p.id]),
        ...task.diagram.edges.map((e) => [e.id, '辺 ' + e.id]),
        ...task.diagram.angles.map((a) => [a.id, '角 ' + a.id]),
      ]),
    });
  if (params.get('print') === '1') {
    emit('example', undefined, '証明のプリント');
    root.innerHTML =
      '<article class="proof-lab proof-print"><div class="proof-actions no-print">' +
      button('print', '印刷する') +
      '<a class="button" href="' +
      href(seed) +
      '">問題にもどる</a></div><section><h1>' +
      task.title +
      '</h1><p>' +
      task.prompt +
      '</p>' +
      renderFigure([], false) +
      '<h2>証明の穴うめ</h2><p>' +
      reference
        .map((s, i) =>
          i === 0 ? '（　　　　　）より ' + esc(factText(s.claim)) : esc(factText(s.claim))
        )
        .join('。') +
      '。</p><h2>自分の証明</h2><div class="proof-writing"></div></section><section class="proof-sheet"><h2>参考解答</h2><ol>' +
      reference.map((s) => '<li>' + esc(referenceText(s)) + '</li>').join('') +
      '</ol>' +
      alternativeText() +
      '</section></article>';
    root.querySelector('button')!.addEventListener('click', () => print(), { signal });
    return () => abort.abort();
  }
  const labels = [
    ...task.diagram.angles.map((x) => x.id),
    ...task.diagram.edges.map((x) => x.id),
    ...task.diagram.points.map((x) => x.id),
  ];
  const cloze = byRule.get(reference[0].rule)!;
  const clozeChoices = [...new Set([cloze.name, '図の長さを目で比べる', '結論を仮定として使う'])].reverse();
  const savedAnswer = answerDraft({ id, seed: 'proof:' + seed, daily },
    stored => restoreProofDraft(stored, task, labels, clozeChoices, reference.length));
  const saved = savedAnswer.read();
  let level = saved?.level ?? 1,
    simple = false,
    inspected = '',
    selection = saved?.selection ?? [],
    choice = saved?.choice ?? '',
    message = '',
    showRef = saved?.comparing ?? false,
    draft = saved?.text ?? '',
    supported = saved?.supported ?? false,
    selfChecked = false;
  const order = saved ? saved.order.map(index => reference[index]) : [...reference].reverse();
  const steps = saved?.steps ?? [];
  let done = checkProof(task, steps).valid,
    ruleChoice = saved?.ruleChoice ?? '',
    claimChoice = saved?.claimChoice ?? '',
    needs = saved?.needs ?? [],
    left = saved?.left ?? '',
    right = saved?.right ?? '';
  const passed = new Set(saved?.passed);
  if (done) passed.add(6);
  const known = () => checkProof(task, steps).known;
  function saveAnswer() {
    savedAnswer.save({
      level, selection, choice, order: order.map(step => reference.indexOf(step)), steps,
      passed: [...passed], ruleChoice, claimChoice, needs, left, right, text: draft, supported, comparing: showRef,
    });
  }
  function alternativeText() {
    const path =
      id === 'jr-congruence'
        ? ['sas', 'cor']
        : id === 'jr-right-congruence'
          ? ['pyth', 'sss', 'cor']
          : id === 'jr-similarity-criteria'
            ? ['ray', 'ratio-sas', 'cor']
            : id === 'jr-cyclic'
              ? ['angleC', 'angleD', 'thalesC', 'thalesD', 'diameter']
              : null;
    return path
      ? '<h3>別の解き方</h3><ol>' +
          path.map((x) => '<li>' + esc(referenceText(ruleStep(byRule.get(x)!))) + '</li>').join('') +
          '</ol>'
      : '<p>二組の錯角は、どちらから示してもかまいません。</p>';
  }
  function statementList() {
    return (
      '<ul>' + task.givens.map((key) => '<li>' + esc(factText(key)) + '</li>').join('') + '</ul>'
    );
  }
  function inspectText() {
    if (!inspected) return '図の辺や角を押すと、その印から確かめられることを読めます。';
    const used = task.facts.filter((f) => known().has(f.id) && f.entities.includes(inspected));
    return (
      (inspected.length === 1 ? '頂点 ' : inspected.length === 2 ? '辺 ' : '角 ') +
      inspected +
      '　' +
      (used.length
        ? used.map((f) => (task.givens.includes(f.id) ? '仮定　' : '証明済み　') + f.text).join('。')
        : 'この部分について確かめた事実は、まだありません。')
    );
  }
  function question() {
    if (level === 1) return task.focusText;
    if (level === 2) return task.vertex.ask;
    if (level === 3) return task.theorem.ask;
    if (level === 4) return '空欄に入る理由を選ぼう。';
    if (level === 5) return 'まだ示していない事実を使わないように、根拠を並べよう。';
    if (level === 6) return '結論に向かって、使う事実・定理・言えることを一段ずつつなごう。';
    return '仮定から結論まで、自分の言葉で書こう。';
  }
  const entityDeck = () =>
    '<div class="proof-tokens">' +
    labels
      .filter((k) => k.length === task.pairSelection[0].length)
      .map(
        (k) =>
          '<button type="button" data-entity-pick="' +
          k +
          '" aria-pressed="' +
          selection.includes(k) +
          '">' +
          k +
          '</button>'
      )
      .join('') +
    '</div>';
  function radio(options: string[], name: string) {
    return (
      '<fieldset><legend>' +
      name +
      '</legend>' +
      options
        .map(
          (v, i) =>
            '<label><input type="radio" name="proof-answer" data-choice-index="' +
            i +
            '" value="' +
            esc(v) +
            '"' +
            (choice === v ? ' checked' : '') +
            '> ' +
            esc(v) +
            '</label>'
        )
        .join('') +
      '</fieldset>'
    );
  }
  function compose() {
    const choices = [...new Set([...task.rules.map((r) => r.name), '見た目が同じだから'])];
    const ruleValues = choices.map((name) => ({
      name,
      key: task.rules.find((r) => r.name === name)?.id ?? 'appearance',
    }));
    const r = byRule.get(ruleChoice);
    return (
      '<fieldset><legend>使う事実</legend>' +
      task.facts
        .map(
          (f) =>
            '<label><input type="checkbox" data-premise="' +
            f.id +
            '"' +
            (needs.includes(f.id) ? ' checked' : '') +
            '> ' +
            esc(f.text) +
            '</label>'
        )
        .join('') +
      '</fieldset>' +
      '<label>定理・理由<select data-rule>' +
      option('', 'えらぶ') +
      ruleValues.map((v) => option(v.key, v.name, v.key === ruleChoice)).join('') +
      '</select></label>' +
      '<label>ここから言えること<select data-claim>' +
      option('', 'えらぶ') +
      task.facts
        .filter((f) => !task.givens.includes(f.id))
        .map((f) => option(f.id, f.text, claimChoice === f.id))
        .join('') +
      '</select></label>' +
      (r?.pair
        ? '<fieldset class="proof-pair"><legend>対応する順に三つの頂点を書く</legend><label>一方の三角形<input data-left value="' +
          esc(left) +
          '" maxlength="6" autocomplete="off"></label><label>もう一方<input data-right value="' +
          esc(right) +
          '" maxlength="6" autocomplete="off"></label></fieldset>'
        : '') +
      button('add', 'この一段をたしかめる', true)
    );
  }
  function body() {
    if (level === 1) return entityDeck() + button('test', 'たしかめる', true);
    if (level === 2 || level === 3)
      return (
        radio(
          level === 2 ? task.vertex.choices : task.theorem.choices,
          level === 2 ? '頂点' : '条件'
        ) + button('test', 'たしかめる', true)
      );
    if (level === 4)
      return (
        '<p>' +
        esc(cloze.needs.map(factText).join('、')) +
        '。したがって（　　　）より、' +
        esc(factText(cloze.yields)) +
        '。</p>' +
        radio(clozeChoices, '空欄に入る根拠') +
        button('test', 'たしかめる', true)
      );
    if (level === 5)
      return (
        '<ol class="proof-order">' +
        order
          .map(
            (s, i) =>
              '<li>' +
              esc(referenceText(s)) +
              '<div>' +
              (i ? button('up-' + i, '上へ') : '') +
              (i + 1 < order.length ? button('down-' + i, '下へ') : '') +
              '</div></li>'
          )
          .join('') +
        '</ol>' +
        button('test', 'この順でたしかめる', true)
      );
    if (level === 6)
      return (
        '<h3>いまの証明</h3>' +
        (steps.length
          ? '<ol>' + steps.map((s) => '<li>' + esc(referenceText(s)) + '</li>').join('') + '</ol>'
          : '<p>仮定を出発点にします。</p>') +
        (done ? '' : compose()) +
        (steps.length && !done ? button('undo', '一段もどす') : '')
      );
    return (
      '<label>証明文<textarea data-draft rows="5">' +
      esc(draft) +
      '</textarea></label>' +
      button('compare', '参考解答とくらべる', true) +
      (showRef
        ? '<fieldset><legend>書いた証明を見直す</legend><label><input type="checkbox" data-self' +
          (selfChecked ? ' checked' : '') +
          '> 根拠から結論まで、自分で比べた</label></fieldset>'
        : '')
    );
  }
  function render(focus?: string) {
    root.innerHTML =
      '<article class="proof-lab"><div class="proof-top"><p>証明トレーニング</p><a class="button" href="' +
      href(seed) +
      '&print=1">プリント</a></div><h1>' +
      task.title +
      '</h1><p>' +
      esc(simple ? task.plain : task.prompt) +
      '</p><button type="button" data-act="language" aria-pressed="' +
      simple +
      '">' +
      (simple ? '数学の言葉で読む' : 'やさしい言葉で読む') +
      '</button>' +
      '<div class="proof-layout"><section class="proof-figure"><div data-diagram>' +
      renderFigure(level === 1 ? selection : inspected ? [inspected] : []) +
      '</div><label>図の印を調べる<select data-inspect>' +
      option('', '点・辺・角をえらぶ') +
      labels.map((v) => option(v, v, inspected === v)).join('') +
      '</select></label><p class="proof-inspect" data-inspect-text>' +
      esc(inspectText()) +
      '</p><details><summary>仮定と結論</summary>' +
      statementList() +
      '<strong>結論　' +
      esc(factText(task.goal)) +
      '</strong></details></section>' +
      '<section class="proof-work"><label>練習の段階<select data-stage>' +
      stages
        .map((s, i) =>
          option(
            String(i + 1),
            i + 1 + '　' + s + (passed.has(i + 1) ? '（確認済み）' : ''),
            level === i + 1
          )
        )
        .join('') +
      '</select></label>' +
      '<h2 tabindex="-1" data-heading>' +
      esc(stages[level - 1]) +
      '</h2><p>' +
      esc(question()) +
      '</p>' +
      body() +
      '<p class="proof-feedback" role="status">' +
      esc(message) +
      '</p><div class="proof-actions">' +
      (passed.has(level) && level < 7 ? button('next', 'つぎの段階へ', true) : '') +
      (level < 7 ? button('hint', 'ヒント') : '') +
      '</div></section></div>' +
      (showRef
        ? '<section class="proof-reference"><h2>参考解答</h2><ol>' +
          reference.map((s) => '<li>' + esc(referenceText(s)) + '</li>').join('') +
          '</ol>' +
          alternativeText() +
          (level === 7 ? '<p>自由記述は参考解答と自分で比較した記録になります。</p>' : '') +
          '</section>'
        : '') +
      '<nav class="proof-actions" aria-label="関連する学習"><a class="button" data-journey-next href="' +
      href((seed + 1) % 8) +
      '">別の図でもういちど</a><a class="button" href="#task/' +
      id +
      '?view=check&seed=' +
      seed +
      '">単元の問題へ</a></nav></article>';
    if (focus) root.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  }
  function nextLevel(n: number) {
    level = n;
    choice = '';
    message = '';
    showRef = false;
    saveAnswer();
    render('[data-heading]');
  }
  function inspect(id: string, select: boolean) {
    inspected = id;
    if (level === 1 && select && id.length === task.pairSelection[0].length) {
      selection = selection.includes(id)
        ? selection.filter((x) => x !== id)
        : [...selection.slice(-1), id];
      message = '';
      saveAnswer();
    }
    render('[data-entity-pick="' + id + '"],[data-choice="' + id + '"]');
  }
  function test() {
    let valid = false,
      reason = '';
    if (level === 1)
      valid = selection.length === 2 && task.pairSelection.every((k) => selection.includes(k));
    if (level === 2) valid = choice === task.vertex.answer;
    if (level === 3) valid = choice === task.theorem.answer;
    if (level === 4) valid = choice === cloze.name;
    if (level === 5) {
      const result = checkProof(task, order);
      valid = result.valid;
      reason = result.error;
    }
    if (valid) {
      passed.add(level);
      message = '根拠を確かめられました。';
    } else message = reason || '仮定と図の印を見て、もう一度選ぼう。';
    saveAnswer();
    emit(level <= 2 ? 'discovery' : 'theorem', valid, stages[level - 1]);
    render('[data-act="' + (valid ? 'next' : 'test') + '"]');
  }
  root.addEventListener(
    'input',
    (ev) => {
      const e = ev.target as HTMLInputElement;
      if (e.hasAttribute('data-draft')) draft = e.value;
      else if (e.hasAttribute('data-left')) left = e.value;
      else if (e.hasAttribute('data-right')) right = e.value;
      else return;
      saveAnswer();
    },
    { signal }
  );
  root.addEventListener(
    'change',
    (ev) => {
      const e = ev.target as HTMLInputElement;
      if (e.hasAttribute('data-stage')) {
        nextLevel(Number(e.value));
        return;
      }
      if (e.hasAttribute('data-inspect')) {
        inspect(e.value, false);
        return;
      }
      if (e.hasAttribute('data-choice-index')) choice = e.value;
      else if (e.hasAttribute('data-rule')) {
        ruleChoice = e.value;
        render('[data-rule]');
      } else if (e.hasAttribute('data-claim')) claimChoice = e.value;
      else if (e.dataset.premise)
        needs = e.checked
          ? [...needs, e.dataset.premise]
          : needs.filter((n) => n !== e.dataset.premise);
      else if (e.hasAttribute('data-self')) {
        selfChecked = e.checked;
        if (selfChecked) {
          passed.add(7);
          savedAnswer.clear();
          emit('self', undefined, '自由記述を参考解答と自己比較');
        }
        message = selfChecked ? '自分で見直したことを記録しました。' : '';
        render('[data-self]');
        return;
      } else return;
      saveAnswer();
    },
    { signal }
  );
  root.addEventListener(
    'keydown',
    (ev) => {
      const node = (ev.target as Element).closest('[data-choice]');
      if (node && (ev.key === 'Enter' || ev.key === ' ')) {
        ev.preventDefault();
        inspect(node.getAttribute('data-choice')!, true);
      }
    },
    { signal }
  );
  root.addEventListener(
    'click',
    (ev) => {
      const el = (ev.target as Element).closest<HTMLElement>(
        '[data-act],[data-entity-pick],[data-choice]'
      );
      if (!el) return;
      const k = el.dataset.act,
        entity = el.dataset.entityPick || el.dataset.choice;
      if (entity) {
        inspect(entity, true);
        return;
      }
      if (k === 'test') {
        test();
        return;
      }
      if (k === 'language') {
        simple = !simple;
        render('[data-act="language"]');
        return;
      }
      if (k === 'next') {
        nextLevel(Math.min(7, level + 1));
        return;
      }
      if (k === 'hint') {
        const next = reference.find((s) => !known().has(s.claim));
        message =
          level <= 2
            ? '仮定と結論を開き、図の同じ印や、対応する辺を見よう。'
            : next
              ? '使える根拠を一つ調べよう。' + byRule.get(next.rule)!.name
              : '結論に必要な条件を確かめよう。';
        supported = true;
        saveAnswer();
        emit('hint', undefined, message, 1);
        render('[data-act="hint"]');
        return;
      }
      if (k?.startsWith('up-') || k?.startsWith('down-')) {
        const i = Number(k.split('-')[1]),
          j = i + (k.startsWith('up-') ? -1 : 1);
        [order[i], order[j]] = [order[j], order[i]];
        message = '順序を変えました。';
        saveAnswer();
        render('[data-act="' + (j ? 'up-' : 'down-') + j + '"]');
        return;
      }
      if (k === 'add') {
        const r = byRule.get(ruleChoice);
        if (
          !ruleChoice ||
          !claimChoice ||
          !needs.length ||
          (r?.pair && (!left.trim() || !right.trim()))
        ) {
          message = '使う事実、理由、言えることを入力し、三角形を比べるときは頂点の順も書こう。';
          render('[data-rule]');
          return;
        }
        const step: Step = {
          rule: ruleChoice,
          claim: claimChoice,
          needs: [...needs],
          ...(r?.pair ? { pair: [left, right] as [string, string] } : {}),
        };
        message = checkStep(task, known(), step);
        if (message) {
          emit('theorem', false, message);
          if (claimChoice === task.goal) emit('answer', false, message);
        } else {
          steps.push(step);
          needs = [];
          ruleChoice = '';
          claimChoice = '';
          left = '';
          right = '';
          done = checkProof(task, steps).valid;
          emit('theorem', true, byRule.get(step.rule)!.name);
          if (done) {
            passed.add(6);
            savedAnswer.clear();
            emit('answer', true, '根拠から結論までを構築');
            message = '根拠をつないで、結論を示せました。';
          } else message = 'この事実を、つぎの段で使えます。';
        }
        if (!done) saveAnswer();
        render(done ? '[data-act="next"]' : '[data-rule]');
        return;
      }
      if (k === 'undo') {
        steps.pop();
        message = 'ひとつ前の証明にもどしました。';
        saveAnswer();
        render('[data-rule]');
        return;
      }
      if (k === 'compare') {
        if (!draft.trim()) {
          message = '自分の考えを書いてから、参考解答を開こう。';
          render('[data-draft]');
          return;
        }
        showRef = true;
        supported = true;
        message = '仮定、定理、結論がつながっているかを比べよう。';
        saveAnswer();
        emit('example', undefined, '自由記述の参考解答');
        render('[data-self]');
      }
    },
    { signal }
  );
  render();
  if (supported) emit('hint', undefined, '下書きに引き継いだヒント', 1);
  return () => abort.abort();
}
