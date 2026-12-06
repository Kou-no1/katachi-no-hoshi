import { svgEscape as esc } from '../geometry/diagram';
import { answerDraft } from '../shared/answer-draft';
import { displayAnswer, mathMarkup, matchesSenior } from './answers';
import type { Answer } from './types';
import { typeset } from './notation';

export interface Sheet {
  given: string;
  ask: string;
  diagram: string;
  hint: string;
  reason: string;
  unit?: string;
  choices?: { value: string; label: string }[];
  multi?: boolean;
  reference: string;
  notation?: string;
  proof?: boolean;
  inputHelp?: string;
  accepts: (input: string[]) => boolean;
}
export function withAnswer(
  a: Answer,
  seed: number
): Pick<Sheet, 'choices' | 'accepts' | 'proof' | 'reference' | 'notation' | 'inputHelp'> {
  const choices = a.kind === 'choice' ? a.choices.map((v) => ({ value: v, label: v })) : undefined;
  if (choices) {
    const cut = (seed + 1) % choices.length;
    choices.push(...choices.splice(0, cut));
  }
  const help =
    a.kind === 'tuple'
      ? '成分を順に、コンマで区切る。'
      : a.kind === 'set'
        ? 'すべての解をコンマで区切る。順番は自由。'
        : a.kind === 'approx'
          ? '近似値の許容誤差は ±' + a.tolerance + '。'
          : a.kind === 'scalar'
            ? '分数は 1/2、平方根は √2 または sqrt(2)、円周率は π または pi。'
            : '';
  return {
    choices,
    accepts: (input) => matchesSenior(a, input[0] ?? ''),
    reference: displayAnswer(a),
    proof: a.kind === 'proof',
    notation: a.kind === 'scalar' ? mathMarkup(a.value) : undefined,
    inputHelp: help,
  };
}
export function showSheet(
  root: HTMLElement,
  p: Sheet,
  done: (correct: boolean) => void = () => {},
  draftKey?: Parameters<typeof answerDraft>[0]
) {
  const abort = new AbortController();
  const draft = draftKey && answerDraft(draftKey, (stored) => {
    if (!stored || typeof stored !== 'object') return;
    const { values, hinted } = stored as { values?: unknown; hinted?: unknown };
    if (!Array.isArray(values) || typeof hinted !== 'boolean' ||
      !values.every((value): value is string => typeof value === 'string')) return;
    const choices = p.choices;
    if (values.length > (p.multi && choices ? choices.length : 1)) return;
    if (choices && (new Set(values).size !== values.length ||
        !values.every(value => choices.some((_, i) => String(i) === value)))) return;
    if (!choices && !p.proof && values.some(value => value.length > 300)) return;
    return { values, hinted };
  });
  const saved = draft?.read();
  let hinted = saved?.hinted ?? false;
  const report = (kind: string, correct?: boolean, value?: string) =>
    root.dispatchEvent(
      new CustomEvent('geometry-step', { bubbles: true, detail: { kind, correct, value } })
    );
  root.innerHTML =
    '<div class="hs-sheet"><div class="hs-givens"><p>' +
    typeset(p.given) +
    '</p><strong>' +
    typeset(p.ask) +
    '</strong></div><div class="hs-diagram">' +
    p.diagram +
    '</div><form><fieldset><legend>' +
    (p.proof ? '自分の説明' : '解答') +
    '</legend>' +
    (p.choices
      ? p.choices
          .map(
            (v, i) =>
              '<label class="hs-option"><input name="response" type="' +
              (p.multi ? 'checkbox' : 'radio') +
              '" value="' +
              i +
              '">' +
              esc(v.label) +
              '</label>'
          )
          .join('')
      : p.proof
        ? '<textarea name="response" rows="4" aria-label="自分の説明"></textarea>'
        : '<input aria-label="解答" name="response" type="text" autocomplete="off" maxlength="300" spellcheck="false">') +
    (p.unit ? ' <span>' + esc(p.unit) + '</span>' : '') +
    (p.inputHelp ? '<small>' + esc(p.inputHelp) + '</small>' : '') +
    '</fieldset><button class="button button-primary" type="submit">' +
    (p.proof ? '参考解答と見比べる' : 'こたえあわせ') +
    '</button> <button type="button" class="button" data-hint>ヒントを見る</button></form><p data-guidance></p><div role="status" data-feedback></div></div>';
  const form = root.querySelector('form')!,
    feedback = root.querySelector<HTMLElement>('[data-feedback]')!;
  const hintButton = root.querySelector<HTMLButtonElement>('[data-hint]')!;
  const entries = () => new FormData(form).getAll('response').map(String);
  function saveDraft() {
    if (!draft) return;
    const values = entries();
    if (hinted || values.some(Boolean)) draft.save({ values, hinted });
    else draft.clear();
  }
  function showHint() {
    hintButton.disabled = true;
    report('hint', undefined, '手がかり');
    root.querySelector('[data-guidance]')!.textContent = p.hint;
  }
  if (saved) {
    if (p.choices) {
      for (const option of form.querySelectorAll<HTMLInputElement>('input[name="response"]'))
        option.checked = saved.values.includes(option.value);
    } else {
      form.querySelector<HTMLInputElement | HTMLTextAreaElement>('[name="response"]')!.value = saved.values[0] ?? '';
    }
    if (hinted) showHint();
  }
  hintButton.onclick = () => {
    hinted = true;
    showHint();
    saveDraft();
  };
  if (draft) form.addEventListener('input', saveDraft, { signal: abort.signal });
  form.addEventListener(
    'submit',
    (ev) => {
      ev.preventDefault();
      const raw = entries();
      const input = p.choices ? raw.map((x) => p.choices![Number(x)].value) : raw.map((v) => v.trim());
      if (!input.length || !input[0]) {
        feedback.textContent = p.proof ? '自分の説明を書いてから見比べよう。' : '答えを入れてください。';
        return;
      }
      const ok = p.proof ? false : p.accepts(input);
      if (p.proof) report('example', undefined, '参考解答を表示');
      else report('answer', ok, input.join(', ').slice(0, 150));
      if (ok || p.proof) {
        draft?.clear();
        form
          .querySelectorAll('input,textarea,button')
          .forEach((e) => ((e as HTMLInputElement).disabled = true));
        feedback.innerHTML =
          '<h3>' +
          (p.proof ? '自己確認' : '正解') +
          '</h3><p>' +
          (p.notation || typeset(p.reference)) +
          '</p><p>' +
          typeset(p.reason) +
          '</p>';
      } else feedback.textContent = 'もう一度、図と条件を確かめよう。';
      if (p.proof) {
        const confirm = document.createElement('button');
        confirm.className = 'button';
        confirm.textContent = '自分の説明と見比べた';
        confirm.onclick = () => {
          report('self', undefined, '参考解答と比較');
          confirm.disabled = true;
          done(false);
        };
        feedback.append(confirm);
      } else done(ok);
    },
    { signal: abort.signal }
  );
  return () => abort.abort();
}
