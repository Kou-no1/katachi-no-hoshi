import { describe, it, expect } from 'vitest';
import { seniorCourses, SENIOR_TASKS, seniorById } from './catalog';
import { TASKS, TASK_BY_ID } from '../portal/catalog';
import { displayAnswer, matchesSenior, mathMarkup } from './answers';
import { drawFigure } from '../junior/figures';
import { typeset } from './notation';
import { pathways, mixedSets, mixedSheet } from './routes';
import { stepHref, makePlan, reconcile } from '../daily/planner';
import { PortalProgress } from '../progress';
import { parseBackup, stampLevel } from '../progress/evidence';

describe('高校教材と既存カタログ', () => {
  it('境界の開閉と矢印を形で識別し、数式をMathMLで読む', () => {
    const svg = (id: string, seed: number) => drawFigure(seniorById.get(id)!.make(seed).figure);
    expect(svg('hs2-region', 0)).toContain('hs-region closed');
    expect(svg('hs2-region', 1)).toContain('hs-region open');
    expect(svg('hsc-subtract', 1)).toContain('hs-arrow');
    expect(svg('hs2-line', 1)).toContain('hs-ticks');
    const math = typeset('sin A = √2/2、y=x²、∫₀ᵃ x² dx、x < 3');
    for (const tag of ['<mfrac>', '<msqrt>', '<msup>', '<msubsup>', '&lt;']) expect(math).toContain(tag);
  });
  it('既存326課題に異なる90系統を加える', () => {
    expect(seniorCourses.map((t) => t.families.length)).toEqual([14, 18, 20, 12, 26]);
    expect(TASKS).toHaveLength(416);
    expect(TASK_BY_ID.size).toBe(TASKS.length);
  });
  for (const course of seniorCourses)
    it(course.name + ' のすべての図・解答・前提教材が使える', () => {
      for (const t of course.families) {
        for (const id of t.prerequisites) expect(TASK_BY_ID.has(id), t.id + ' → ' + id).toBe(true);
        for (let s = 0; s < 8; s++) {
          const p = t.make(s);
          expect(p.given && p.ask && p.reason && p.hint).toBeTruthy();
          expect(drawFigure(p.figure)).not.toMatch(/NaN|Infinity|undefined/);
          if (p.answer.kind === 'proof') {
            expect(matchesSenior(p.answer, p.answer.reference)).toBe(false);
            continue;
          }
          expect(
            matchesSenior(p.answer, displayAnswer(p.answer)),
            t.id + ' / ' + s + ' ' + displayAnswer(p.answer)
          ).toBe(true);
        }
      }
    });
  it('学習星図・総合問題の全リンクが開き、各問題で正答が一意に判定できる', () => {
    for (const path of pathways) for (const id of path.chain) expect(TASK_BY_ID.has(id), id).toBe(true);
    expect(mixedSets).toHaveLength(6);
    for (const group of mixedSets)
      for (const id of group.ids) {
        const p = mixedSheet(id, 1);
        expect(p.diagram).toContain('svg');
        expect(p.reference).toBeTruthy();
        expect(p.accepts(['入力なし'])).toBe(false);
      }
  });
  it('学習星図の全5ルートが基礎ガイドにつながり、重複のない実在課題で構成される', () => {
    expect(pathways).toHaveLength(5);
    for(const route of pathways){
      expect(['rotate','compose','blocks','lines']).toContain(route.foundation.topic);
      expect(new Set(route.chain).size).toBe(route.chain.length);
      expect(route.chain.every(id=>TASK_BY_ID.has(id))).toBe(true);
      expect(route.chain.some(id=>TASK_BY_ID.get(id)?.grades.some(g=>g.startsWith('数学')))).toBe(true);
      expect(route.chain.some(id=>TASK_BY_ID.get(id)?.grades.some(g=>g.startsWith('中')))).toBe(true);
      expect(route.chain.some(id=>TASK_BY_ID.get(id)?.grades.some(g=>g.startsWith('小')||g==='基礎'))).toBe(true);
    }
    const rotation=pathways[0].chain;
    expect(rotation.indexOf('jr-move')).toBeLessThan(rotation.indexOf('jr-congruence'));
    expect(rotation.indexOf('hsc-argument')).toBeLessThan(rotation.indexOf('hsc-complex-product'));
  });
  it('誤差を指定した近似値だけ許容する', () => {
    const exact = { kind: 'scalar', value: 'sqrt(2)' } as const;
    expect(matchesSenior(exact, '1.4142135624')).toBe(false);
    expect(matchesSenior({ kind: 'approx', value: Math.sqrt(2), tolerance: 0.001 }, '1.414')).toBe(true);
    expect(matchesSenior({ kind: 'approx', value: 1, tolerance: 0.01 }, '1.011')).toBe(false);
  });
  it('同値な根号・分母・円周率と入出力の符号を保つ', () => {
    for (const [x, y] of [
      ['√８/２', 'sqrt(2)'],
      ['1/(sqrt(3)-1)', '(sqrt(3)+1)/2'],
      ['6π/4', '3*pi/2'],
      ['−2^2', '-4'],
      ['2^(-3)', '1/8'],
      ['0.25', '1/4'],
      ['sqrt(3/4)', 'sqrt(3)/2'],
      ['(2+√3)(2-√3)', '1'],
    ])
      expect(matchesSenior({ kind: 'scalar', value: y }, x), x).toBe(true);
    expect(mathMarkup('sqrt(3)/2')).toContain('<mfrac><msqrt>');
  });
  it('定義域外・式以外・過大入力を受理しない', () => {
    for (const s of [
      '0/0',
      '1/(√8-2√2)',
      'sqrt(-1)',
      '0^0',
      '1e309',
      '1;alert(1)',
      'globalThis.x=1',
      '2**90',
      '9^999',
      '1 '.repeat(200),
    ])
      expect(matchesSenior({ kind: 'scalar', value: '1' }, s), s).toBe(false);
  });
  it('座標は順序を保ち、複数解は重複と漏れを検査する', () => {
    expect(matchesSenior({ kind: 'tuple', values: ['2', '3'] }, '（4/2、3）')).toBe(true);
    expect(matchesSenior({ kind: 'tuple', values: ['2', '3'] }, '(3,2)')).toBe(false);
    expect(matchesSenior({ kind: 'set', values: ['2', '-2'] }, '{-2,√4}')).toBe(true);
    expect(matchesSenior({ kind: 'set', values: ['2', '-2'] }, '{2,2}')).toBe(false);
  });
  it('各seedで解析幾何・積分・空間ベクトルを別の計算から照合する', () => {
    const answer = (id: string, s: number) => seniorById.get(id)!.make(s).answer;
    for (let s = 0; s < 8; s++) {
      const r = (s % 3) + 2,
        k = r + (s % 3) - 1,
        disc = 4 * (r * r - k * k);
      expect(
        matchesSenior(answer('hs2-intersections', s), String(disc > 0 ? 2 : disc === 0 ? 1 : 0))
      ).toBe(true);
      const n = s + 1;
      expect(matchesSenior(answer('hs3-curves', s), String(n) + '^3/2-' + n + '^3/3')).toBe(true);
      expect(matchesSenior(answer('hs3-revolution', s), 'pi*' + n + '*' + n + '*' + n + '/3')).toBe(
        true
      );
      const midpoint = 1 / (s + 2) / 2;
      expect(
        matchesSenior(
          { kind: 'approx', value: midpoint ** 2 / (s + 2), tolerance: 1e-12 },
          displayAnswer(answer('hs3-midpoint', s))
        )
      ).toBe(true);
      expect(
        matchesSenior(
          { kind: 'approx', value: Math.hypot(2, 3, n), tolerance: 1e-12 },
          displayAnswer(answer('hsc-space', s))
        )
      ).toBe(true);
      expect(matchesSenior(answer('hsc-complex-product', s), '(-2,' + 2 * n + ')')).toBe(true);
    }
  });
  it('日課の科目・同一seed・支援履歴を保存と復習で識別する', () => {
    const now = Date.now(),
      store = new PortalProgress(
        undefined,
        () => now,
        () => []
      );
    const plan = makePlan([], [], now, { grade: '数学Ⅱ' });
    const step = plan.steps.find((s) => s.role === 'basic' && seniorById.has(s.id))!;
    expect(stepHref(step)).toContain('seed=' + step.seed);
    expect(stepHref(step)).toContain('daily=1');
    step.status = 'opened';
    step.startedAt = now;
    store.open(step.id, { seed: step.seed });
    store.support(step.id, 1);
    store.answer(step.id, true, false, '答');
    const history = store.history();
    expect(history[0].hintLevel).toBeGreaterThan(0);
    expect(reconcile(plan, history, []).steps.find((s) => s.id === step.id)?.status).toBe('done');
    expect(parseBackup(store.exportJSON()).episodes).toHaveLength(1);
    expect(stampLevel(history, step.id)).toBeLessThan(3);
    const child = makePlan([], [], now, { grade: '小1' });
    expect(child.steps.some((s) => SENIOR_TASKS.some((t) => t.id === s.id))).toBe(false);
  });
});
