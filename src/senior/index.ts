import { drawFigure } from '../junior/figures';
import { svgEscape as esc } from '../geometry/diagram';
import { TASK_BY_ID, taskHref } from '../portal/catalog';
import { MOVIES } from '../movies/catalog';
import { seniorById } from './catalog';
import { showSheet, withAnswer } from './sheet';
import { mountSeniorLab } from './labs';
import '../junior/style.css';
import './style.css';

export function mountSenior(host: HTMLElement, id: string, seed: number, _check: boolean, daily = false): () => void {
  const family = seniorById.get(id)!;
  const p = family.make(seed);
  const href = (key: string) =>
    '<a class="button" href="' + taskHref(key) + '">' + esc(TASK_BY_ID.get(key)!.title) + '</a>';
  const films = MOVIES.filter((m) => m.taskId === id);
  host.innerHTML =
    '<article class="portal-page hs-page"><header><a href="#unit/' +
    family.unit +
    '">' +
    family.grade +
    '</a> ／ ' +
    esc(family.topic) +
    '<h1>' +
    esc(family.title) +
    '</h1></header><section data-sheet></section><details class="portal-list" data-lab><summary>図と数式を動かして調べる</summary><div data-lab-host></div></details><div class="hs-links" data-next hidden><a class="button" data-journey-next href="' +
    taskHref(id) +
    '?seed=' +
    ((seed + 1) % 8) +
    '">別の条件で解く</a></div><details class="portal-list"><summary>関連する教材</summary><h3>前提を確かめる</h3>' +
    family.prerequisites.map(href).join('') +
    (family.workshop ? '<a class="button" href="' + family.workshop + '">研究室で確かめる</a>' : '') +
    films
      .map((m) => '<a class="button" href="#movie/' + m.id + '">動画　' + esc(m.title) + '</a>')
      .join('') +
    '</details></article>';
  const stop = showSheet(
    host.querySelector('[data-sheet]')!,
    { ...p, diagram: drawFigure(p.figure), ...withAnswer(p.answer, seed) },
    (ok) => {
      if (ok || p.answer.kind === 'proof')
        host.querySelector<HTMLElement>('[data-next]')!.hidden = false;
    },
    { id, seed: String(seed), version: family.version, daily }
  );
  const lab = host.querySelector<HTMLDetailsElement>('[data-lab]')!;
  let close: (() => void) | undefined;
  lab.ontoggle = () => {
    if (lab.open && !close) {
      host.dispatchEvent(
        new CustomEvent('geometry-step', {
          bubbles: true,
          detail: { kind: 'hint', value: '図と数式の実験' },
        })
      );
      close = mountSeniorLab(lab.querySelector('[data-lab-host]')!, family.lab);
    }
  };
  return () => {
    lab.ontoggle = null;
    close?.();
    stop();
  };
}
