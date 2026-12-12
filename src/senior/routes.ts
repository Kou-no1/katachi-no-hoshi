import { svgEscape as esc, diagramSvg } from '../geometry/diagram';
import { TASK_BY_ID, taskHref } from '../portal/catalog';
import { curriculumScope } from '../portal/r01-curriculum-review';
import { recordGeometry } from '../portal/geometry-records';
import { stampLevel } from '../progress/evidence';
import { portalProgress } from '../progress';
import { rememberActivity } from '../portal/resume';
import { ELEMENTARY_TASKS, canonicalSeed } from '../elementary/catalog';
import { makeProblem, matchesAnswer, answerText } from '../elementary/model';
import { JUNIOR_TASKS } from '../junior/catalog';
import { juniorQuestion } from '../junior/model';
import { matches } from '../junior/types';
import { drawFigure } from '../junior/figures';
import { AUX_TASKS, makeAuxProblem } from '../auxiliary/catalog';
import { SENIOR_TASKS, seniorById, seniorCourses } from './catalog';
import { showSheet, withAnswer, type Sheet } from './sheet';
import { matchesSenior } from './answers';
import '../junior/style.css';
import './style.css';

export const pathways = [
  {
    name: '回転と移動',
    foundation: {topic:'rotate', label:'中心・向き・角度から ためす'},
    chain: [
      'lesson-P08-03',
      'el-symmetry',
      'jr-move',
      'jr-congruence',
      'hs2-distance',
      'hsc-components',
      'hsc-add',
      'hsc-complex-plane',
      'hsc-argument',
      'hsc-complex-product',
    ],
  },
  {
    name: '相似から三角関数へ',
    foundation: {topic:'compose', label:'形を あわせて くらべる'},
    chain: ['el-corresponding-vertex','el-scale-area','jr-similar','jr-similarity-criteria','jr-pythagoras','hs1-ratio','hs2-unit-circle','hs2-graph'],
  },
  {
    name: '広さを測る',
    foundation: {topic:'compose', label:'小さな 形を あわせる'},
    chain: [
      'el-missing-tiles',
      'el-rectangle-area',
      'el-split-floor',
      'el-triangle-area',
      'el-circle-area',
      'jr-sector-area',
      'hs2-integral',
      'hs3-sums',
      'hs3-integral',
    ],
  },
  {
    name: '空間と体積',
    foundation: {topic:'blocks', label:'つみきの かずと 見え方から'},
    chain: [
      'el-cuboid-volume',
      'el-prism-volume',
      'jr-prism',
      'jr-space-distance',
      'jr-revolution',
      'hsc-space',
      'hs3-sections',
      'hs3-revolution',
    ],
  },
  {
    name: '補助線から証明へ',
    foundation: {topic:'lines', label:'点と点を つなぐところから'},
    chain: [
      'el-hidden-triangles',
      'jr-correspondence',
      'jr-congruence',
      'jr-proof',
      'aux-07-02',
      'jr-similarity-criteria',
      'jr-cyclic',
      'hsa-cyclic',
      'hsc-proof',
    ],
  },
];
const gradedSenior = (units: string[]) =>
  SENIOR_TASKS.filter((t) => units.includes(t.unit) && t.assessment !== 'self').map((t) => t.id);
export const mixedSets = [
  { id: 'elementary', title: '小学校図形総復習', ids: ELEMENTARY_TASKS.map((t) => t.id) },
  { id: 'junior', title: '中学校図形総復習', ids: JUNIOR_TASKS.map((t) => t.id) },
  {
    id: 'entrance',
    title: '高校入試対策',
    ids: [
      'jr-synthesis',
      'jr-area-ratio',
      'jr-volume-ratio',
      'jr-inscribed',
      'jr-space-distance',
      'jr-parallel-ratio',
      'aux-09-01',
      'aux-10-02',
      'jr-midsegment',
    ],
  },
  { id: 'ia', title: '高校数学Ⅰ・Aの図形', ids: gradedSenior(['hs1', 'hsa']) },
  { id: 'iic', title: '高校数学Ⅱ・Cの図形', ids: gradedSenior(['hs2', 'hsc']) },
  { id: 'aux', title: '補助線総合問題', ids: AUX_TASKS.map((t) => t.id) },
];
export function mixedSheet(id: string, seed: number): Sheet {
  const t = TASK_BY_ID.get(id)!;
  if (t.lab === 'elementary') {
    const p = makeProblem(id, seed);
    return {
      given: '',
      ask: p.prompt,
      diagram: diagramSvg(p.diagram),
      hint: p.hint,
      reason: p.explanation,
      unit: p.unit,
      choices: p.options.length ? p.options.map((v) => ({ value: v.id, label: v.text })) : undefined,
      multi: p.kind === 'multi',
      reference: answerText(p),
      accepts: (v) => matchesAnswer(p, p.kind === 'number' ? v[0] : v),
    };
  }
  if (t.lab === 'junior') {
    const p = juniorQuestion(id, seed);
    return {
      ...p,
      diagram: drawFigure(p.figure),
      choices: p.choices?.map((value) => ({ value, label: value })),
      reason: p.reasoning,
      reference: p.answer,
      accepts: (v) => matches(p, v[0]),
    };
  }
  if (t.lab === 'auxiliary') {
    const p = makeAuxProblem(id, seed);
    return {
      given: p.givens.join(' '),
      ask: p.prompt,
      diagram: diagramSvg(p.diagram),
      hint: p.hints[0],
      reason: p.explanation,
      unit: p.unit,
      reference: p.answer,
      choices: p.choices?.map((value) => ({ value, label: value })),
      accepts: (v) => p.answer === v[0] || matchesSenior({ kind: 'scalar', value: p.answer }, v[0]),
    };
  }
  const p = seniorById.get(id)!.make(seed);
  return { ...p, diagram: drawFigure(p.figure), ...withAnswer(p.answer, seed) };
}
const routeMark = [
  '<circle cx="10" cy="11" r="3" fill="var(--atlas-paper)"/>',
  '<circle cx="10" cy="11" r="3" fill="currentColor"/>',
  '<path d="M4 15 16 6"/><circle cx="4" cy="15" r="2"/><circle cx="16" cy="6" r="2"/>',
  '<path d="M3 16 9 3 18 14Z"/><circle cx="3" cy="16" r="1.5"/><circle cx="9" cy="3" r="1.5"/><circle cx="18" cy="14" r="1.5"/>',
];
function mapPage() {
  const history = portalProgress.history();
  return (
    '<h1>図形の学習星図</h1><p>基礎から高校まで、考え方がつながる教材を並べました。順番は一例です。どこからでも始められ、学年やスタンプで制限しません。</p>' +
    curriculumScope() +
    pathways
      .map(
        (r) =>
          '<section class="hs-route" data-curriculum-route><h2>' +
          r.name +
          '</h2><a class="hs-foundation-link" data-route-foundation href="#check/'+r.foundation.topic+'">きほんから：'+esc(r.foundation.label)+' →</a><ol>' +
          r.chain
            .map((id) => {
              const t = TASK_BY_ID.get(id)!;
              const n = stampLevel(history, id);
              return (
                '<li><a class="hs-star" href="' +
                taskHref(id) +
                '">' +
                '<svg aria-hidden="true" viewBox="0 0 22 22" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6">' +
                routeMark[n] +
                '</svg><span>' +
                esc(t.title) +
                '<small class="hs-route-grade">'+esc(t.grades.join('・'))+'</small></span>' +
                (n ? '<small>' + ['', '点', '線', '三角形'][n] + '</small>' : '') +
                ' ' +
                '</a></li>'
              );
            })
            .join('') +
          '</ol></section>'
      )
      .join('') +
    '<h2>高校数学を科目から選ぶ</h2>' +
    seniorCourses
      .map(
        (c) =>
          '<a class="portal-item" href="#unit/' +
          c.unit +
          '">' +
          c.name +
          '　' +
          c.families.length +
          '系統 →</a>'
      )
      .join('') +
    '<a class="portal-item" href="#mixed">総合問題・実力チェック →</a>'
  );
}
function drawDeck(ids: string[]) {
  const pool = ids.slice();
  const used = new Set<string>();
  const result: string[] = [];
  function topic(id: string) {
    return seniorById.get(id)?.topic ?? TASK_BY_ID.get(id)!.unitTitle;
  }
  while (result.length < 5 && pool.length) {
    const fresh = pool.filter((id) => !used.has(topic(id)));
    const pick = fresh.length ? fresh : pool;
    const id = pick[Math.floor(Math.random() * pick.length)];
    pool.splice(pool.indexOf(id), 1);
    result.push(id);
    used.add(topic(id));
  }
  return result;
}
export function mountAtlas(host: HTMLElement, key: string, value: string): () => void {
  const root = document.createElement('article');
  root.className = 'portal-page hs-page';
  host.replaceChildren(root);
  if (key === 'routes') {
    root.innerHTML = mapPage();
    return () => {};
  }
  const group = mixedSets.find((s) => s.id === value);
  if (!group) {
    root.innerHTML =
      '<h1>総合問題・実力チェック</h1><p>5問の図を読み、自分で解き方を選びます。</p>' +
      mixedSets
        .map((g) => '<a class="portal-item" href="#mixed/' + g.id + '">' + g.title + ' →</a>')
        .join('');
    return () => {};
  }
  let stop = () => {},
    first = true,
    correctCount = 0,
    index = 0;
  const deck = drawDeck(group.ids);
  let blind = true;
  const heading = '<h1>' + group.title + '</h1>';
  function show() {
    stop();
    first = true;
    if (index === deck.length) {
      root.innerHTML =
        heading +
        '<p>5問を終えました。最初の解答が正解だった問題は ' +
        correctCount +
        ' 問です。</p><a class="button" href="#mixed">別のセットを選ぶ</a> <a class="button" href="#records">学習記録を見る</a>';
      return;
    }
    const id = deck[index],
      t = TASK_BY_ID.get(id)!;
    let seed = Math.floor(Math.random() * 8);
    if (t.lab === 'elementary') seed = Number(canonicalSeed(id, seed));
    const p = mixedSheet(id, seed);
    root.innerHTML =
      heading +
      '<p>第 ' +
      (index + 1) +
      ' 問 ／ ' +
      deck.length +
      '</p>' +
      (!blind ? '<h2>' + esc(t.title) + '</h2>' : '') +
      '<section data-sheet></section><div data-review></div><button class="button" data-pass>解説を見て進む</button>';
    const section = root.querySelector<HTMLElement>('[data-sheet]')!;
    section.dataset.mixedTask = id;
    rememberActivity(id, String(seed));
    const endRecord = recordGeometry(section, id, String(seed), false);
    function next(solved: boolean) {
      const btn = root.querySelector<HTMLButtonElement>('[data-pass]')!;
      if (!solved) {
        section.dispatchEvent(
          new CustomEvent('geometry-step', {
            bubbles: true,
            detail: { kind: 'example', value: '解説を表示' },
          })
        );
        section
          .querySelectorAll<HTMLInputElement>('input,button,textarea')
          .forEach((e) => (e.disabled = true));
      }
      root.querySelector('[data-review]')!.innerHTML =
        '<h3>' +
        esc(t.title) +
        '</h3>' +
        (!solved ? '<p>' + esc(p.reference) + '　' + esc(p.reason) + '</p>' : '') +
        '<a class="button" href="' +
        taskHref(id) +
        '?seed=' +
        seed +
        '">この問題を教材で調べる</a>';
      btn.textContent = index === deck.length - 1 ? '結果を見る' : '次の問題';
      btn.onclick = () => {
        index++;
        show();
      };
    }
    const close = showSheet(section, p, (ok) => {
      if (first && ok) correctCount++;
      first = false;
      if (ok) next(true);
    });
    root.querySelector<HTMLButtonElement>('[data-pass]')!.onclick = () => next(false);
    stop = () => {
      close();
      endRecord();
    };
  }
  root.innerHTML =
    heading +
    '<p>毎回、異なる問題を5問選びます。</p><label class="hs-option"><input type="checkbox" checked data-blind>解答するまで単元名を隠す</label><button class="button button-primary" data-start>5問を解く</button>';
  root.querySelector<HTMLButtonElement>('[data-start]')!.onclick = () => {
    blind = root.querySelector<HTMLInputElement>('[data-blind]')!.checked;
    show();
  };
  return () => stop();
}
