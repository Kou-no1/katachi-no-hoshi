import { describe, expect, it } from 'vitest';
import { ELEMENTARY_TASKS } from '../elementary/catalog';
import { DIFFICULTIES, JUNIOR_TASKS, juniorHref, juniorSeed } from './catalog';
import { drawFigure, type Figure } from './figures';
import { easyWords } from './glossary';
import { juniorQuestion } from './model';
import { juniorPaper } from './print';
import { matches } from './types';
function length(f: Figure, a: string, b: string) {
  const [x, y] = f.points[a],
    [x2, y2] = f.points[b];
  return Math.hypot(x - x2, y - y2);
}
function angle(f: Figure, a: string, b: string, c: string) {
  const x = length(f, a, b),
    y = length(f, b, c),
    z = length(f, a, c);
  return (Math.acos(Math.min(1, Math.max(-1, (x * x + y * y - z * z) / (2 * x * y)))) * 180) / Math.PI;
}
describe('中学校の生成カリキュラム', () => {
  it('40の基準課題と既存教材への前提を一意に参照する', () => {
    const all = new Set([...ELEMENTARY_TASKS, ...JUNIOR_TASKS].map((t) => t.id));
    expect(new Set(JUNIOR_TASKS.map((t) => t.id)).size).toBe(40);
    expect(['中1', '中2', '中3'].map((g) => JUNIOR_TASKS.filter((t) => t.grade === g).length)).toEqual([
      13, 13, 14,
    ]);
    for (const t of JUNIOR_TASKS)
      for (const id of t.prerequisiteIds) expect(all.has(id), t.id + ' → ' + id).toBe(true);
    expect(juniorSeed(-1)).toBe(7);
    expect(juniorSeed(8)).toBe(0);
    expect(juniorSeed(NaN)).toBe(0);
    expect(juniorHref('jr-move', 9)).toBe('#task/jr-move?seed=1&view=check');
    expect(() => juniorQuestion('not-a-task', 0)).toThrow();
  });
  it.each(JUNIOR_TASKS)('$id の4段階・8パターンを生成し、全入力と図を検証する', (t) => {
    expect(DIFFICULTIES.length).toBe(4);
    expect(easyWords[t.id.slice(3)]).toBeTruthy();
    for (let seed = 0; seed < t.variantCount; seed++) {
      const p = juniorQuestion(t.id, seed);
      expect(juniorQuestion(t.id, seed + 8)).toEqual(p);
      for (const s of [p.given, p.ask, p.principle, p.reasoning, p.hint])
        expect(s.trim().length).toBeGreaterThan(1);
      expect(matches(p, p.answer)).toBe(true);
      expect(matches(p, '')).toBe(false);
      if (p.choices) {
        expect(new Set(p.choices).size).toBe(p.choices.length);
        expect(p.choices.filter((o) => matches(p, o))).toEqual([p.answer]);
      } else {
        expect(matches(p, String(Number(p.answer) * 2) + '/2')).toBe(true);
        expect(matches(p, '１／０')).toBe(false);
        expect(matches(p, p.answer + 'cm')).toBe(false);
        expect(matches(p, String(Number(p.answer) + 0.01))).toBe(false);
      }
      for (const path of [...p.figure.outline, ...p.figure.guides, ...p.figure.focus]) {
        for (const label of path) expect(p.figure.points[label], label + ' in ' + path).toBeDefined();
        for (let i = 1; i < path.length; i++)
          expect(length(p.figure, path[i - 1], path[i]), path).toBeGreaterThan(0.000001);
      }
      for (const coord of Object.values(p.figure.points))
        expect(coord.every(Number.isFinite)).toBe(true);
      for (const step of [0, 1, 2])
        expect(drawFigure(p.figure, step)).not.toMatch(/NaN|Infinity|undefined/);
    }
  });
  it('図中の2辺や座標から角・比・距離と解答を独立に検算する', () => {
    for (let seed = 0; seed < 8; seed++) {
      const tier = Math.floor(seed / 2),
        vertical = juniorQuestion('jr-vertical', seed);
      expect(angle(vertical.figure, 'B', 'O', 'D')).toBeCloseTo(+vertical.answer);
      const tr = juniorQuestion('jr-triangle-angles', seed);
      expect(
        [
          angle(tr.figure, 'B', 'A', 'C'),
          angle(tr.figure, 'A', 'C', 'D'),
          angle(tr.figure, 'A', 'B', 'C'),
          angle(tr.figure, 'A', 'B', 'C'),
        ][tier]
      ).toBeCloseTo(+tr.answer);
      const p = juniorQuestion('jr-parallel-ratio', seed);
      if (tier === 3) expect(length(p.figure, 'A', 'C') / length(p.figure, 'B', 'C')).toBeCloseTo(2 / 3);
      expect(length(p.figure, 'A', 'D') / length(p.figure, 'A', 'B')).toBeCloseTo(
        length(p.figure, 'D', 'E') / length(p.figure, 'B', 'C')
      );
      expect(
        [
          length(p.figure, 'A', 'E'),
          length(p.figure, 'A', 'E'),
          length(p.figure, 'B', 'C'),
          length(p.figure, 'D', 'E'),
        ][tier]
      ).toBeCloseTo(+p.answer);
      const i = juniorQuestion('jr-inscribed', seed);
      expect(
        [
          angle(i.figure, 'A', 'P', 'B'),
          angle(i.figure, 'A', 'O', 'B'),
          angle(i.figure, 'A', 'Q', 'B'),
          angle(i.figure, 'A', 'P', 'B'),
        ][tier]
      ).toBeCloseTo(+i.answer);
      const c = juniorQuestion('jr-cyclic', seed);
      expect(angle(c.figure, 'A', 'P', 'B')).toBeCloseTo(angle(c.figure, 'A', 'Q', 'B'));
      const v = juniorQuestion('jr-pythagoras-converse', seed);
      expect(Math.abs(angle(v.figure, 'A', 'B', 'C') - 90) < 1e-5).toBe(tier !== 2);
      const s = juniorQuestion('jr-synthesis', seed);
      expect(
        [
          length(s.figure, 'A', 'B'),
          length(s.figure, 'P', 'B'),
          length(s.figure, 'A', 'H'),
          length(s.figure, 'P', 'H'),
        ][tier]
      ).toBeCloseTo(+s.answer);
    }
  });
  it('問題用紙は解答と別に出力し、作図と証明の記述欄を備える', () => {
    for (const t of JUNIOR_TASKS) {
      const prompt = juniorPaper(t, 0, false),
        sol = juniorPaper(t, 0, true);
      expect(prompt).toContain('問題用紙');
      expect(sol).toContain('解答と理由');
      if (t.id === 'jr-bisector') expect(prompt).toContain('用いた円弧');
      if (t.id === 'jr-proof') expect(prompt).toContain('使った根拠と結論');
      expect(prompt).not.toContain('解答と理由');
    }
  });
});
