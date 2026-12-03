import { describe, expect, it } from 'vitest';
import { complexProduct, lineCircle, quadrature, seniorExperiments, vectorMeasures } from './labs';
import type { LabKind } from './types';
import type { XY } from '../junior/figures';

const state = (kind: LabKind) =>
  Object.fromEntries(seniorExperiments[kind].controls.map((c) => [c.key, c.initial]));
const length = (p: XY, q: XY) => Math.hypot(p[0] - q[0], p[1] - q[1]);

describe('動かせる図形実験', () => {
  for (const [kind, lab] of Object.entries(seniorExperiments)) {
    it(kind + ' の全入力範囲の端と初期値に有限な図がある', () => {
      const defaults = state(kind as LabKind);
      for (const control of lab.controls)
        for (const value of [control.min, control.initial, control.max]) {
          const frame = lab.scene({ ...defaults, [control.key]: value });
          expect(frame.extent).toBeGreaterThan(0);
          expect(frame.results.join(' ')).not.toMatch(/NaN|Infinity/);
          expect(frame.paths.flatMap((p) => p.points.flat()).every(Number.isFinite)).toBe(true);
          expect(frame.marks.flatMap((p) => p.at).every(Number.isFinite)).toBe(true);
        }
    });
  }
  it('単位円上の座標と tan の未定義点を表示する', () => {
    for (const angle of [90, -90])
      expect(seniorExperiments.trig.scene({ angle }).results.join()).toContain('未定義');
    for (const angle of [-180, -135, -45, 0, 45, 135, 180]) {
      const s = seniorExperiments.trig.scene({ angle }),
        p = s.marks.find((m) => m.name === 'P')!.at;
      expect(Math.hypot(...p)).toBeCloseTo(1);
      expect(s.results.join()).not.toContain('未定義');
      const v = { angle: 0 };
      seniorExperiments.trig.move!(v, 'P', p);
      expect(Math.abs(v.angle - angle) % 360).toBe(0);
    }
  });
  it('三辺が退化するとき外接円の半径を算出しない', () => {
    for (const [key, value] of [
      ['base', 0],
      ['side', 0],
      ['angle', 0],
      ['angle', 180],
    ] as const)
      expect(
        seniorExperiments.triangle.scene({ ...state('triangle'), [key]: value }).results.join()
      ).toContain('退化');
  });
  it('内積・角度には零ベクトルを含む定義域の区別がある', () => {
    expect(vectorMeasures([0, 0], [1, 2]).angle).toBeUndefined();
    expect(vectorMeasures([2, 3], [-3, 2])).toMatchObject({ inner: 0, angle: 90 });
    expect(vectorMeasures([2, 3], [-2, -3]).angle).toBe(180);
    expect(vectorMeasures([1, 0], [1, 1]).angle).toBeCloseTo(45);
  });
  it('鉛直線との交点を重複なく返し、退化した方程式を判別する', () => {
    const o: XY = [2, 3];
    for (const [x, n] of [
      [2, 2],
      [4, 1],
      [5, 0],
    ]) {
      const out = lineCircle(1, 0, x, o, 2)!;
      expect(out.intersections).toHaveLength(n);
      for (const p of out.intersections) {
        expect(p[0]).toBeCloseTo(x);
        expect(length(p, o)).toBeCloseTo(2);
      }
    }
    expect(lineCircle(0, 0, 1, o, 2)).toBeUndefined();
    expect(lineCircle(1, 0, 2, o, -1)).toBeUndefined();
    expect(lineCircle(1, 0, 2, o, 0)?.intersections).toEqual([o]);
    expect(lineCircle(1, 0, 3, o, 0)?.intersections).toEqual([]);
    expect(lineCircle(1, 0, 2.00000001, o, 0)?.intersections).toEqual([]);
    expect(
      seniorExperiments.line.scene({ ...state('line'), a: 0, b: 0, c: 0 }).results.join()
    ).toContain('平面全体');
    expect(
      seniorExperiments.line.scene({ ...state('line'), a: 0, b: 0, c: 2 }).results.join()
    ).toContain('満たす点はありません');
    expect(
      seniorExperiments.line.scene({ ...state('line'), a: 1, b: 0, c: 2 }).results.join()
    ).toContain('鉛直線');
  });
  it('端点を動かすと固定点を保ち、係数から描き直すと両端が式を満たす', () => {
    const s = state('line'),
      lab = seniorExperiments.line;
    const fixed = lab.scene(s).marks.find((p) => p.handle === 'M')!.at;
    [s.fixedX, s.fixedY] = fixed;
    const next: XY = [fixed[0], fixed[1] - 2];
    lab.move!(s, 'L', next);
    expect(s.b).toBeCloseTo(0);
    const frame = lab.scene(s);
    expect(frame.marks.find((m) => m.handle === 'L')!.at).toEqual(next);
    expect(frame.marks.find((m) => m.handle === 'M')!.at).toEqual(fixed);
    for (const p of [next, fixed]) expect(s.a * p[0] + s.b * p[1]).toBeCloseTo(s.c);
    lab.move!(s, 'O', [1, -2]);
    lab.move!(s, 'R', [1, 1]);
    expect(s).toMatchObject({ h: 1, k: -2, r: 3 });
  });
  it('楕円・放物線・双曲線を焦点との距離で評価する', () => {
    const lab = seniorExperiments.conic;
    for (const mode of [0, 1, 2])
      for (const a of [0.5, 2, 3])
        for (const b of [0.5, 1, 3])
          for (const t of [0, 61, 180, 319, 360]) {
            const m = lab.scene({ a, b, mode, t }).marks,
              at = (name: string) => m.find((q) => q.name === name)!.at;
            const P = at('P');
            if (mode === 1) {
              expect(length(P, at('F'))).toBeCloseTo(length(P, at('H')));
              continue;
            }
            if (!mode && a === b) {
              expect(Math.hypot(...P)).toBeCloseTo(a);
              continue;
            }
            const r = length(P, at('F')),
              u = length(P, at('G'));
            if (mode === 0) expect(r + u).toBeCloseTo(2 * Math.max(a, b));
            else expect(Math.abs(r - u)).toBeCloseTo(2 * a);
          }
  });
  it('有限分割の和が面積・体積それぞれの極限を挟む', () => {
    for (const volume of [false, true])
      for (const b of [0, 0.5, 1, 1.5, 2]) {
        const target = volume ? (Math.PI * b ** 5) / 5 : b ** 3 / 3;
        let gap = Infinity;
        for (const n of [1, 2, 4, 8, 16, 32, 48]) {
          const { left, right, limit } = quadrature(b, n, volume);
          expect(limit).toBeCloseTo(target, 13);
          expect(left).toBeLessThanOrEqual(limit + 1e-12);
          expect(right).toBeGreaterThanOrEqual(limit - 1e-12);
          expect(right - left).toBeLessThanOrEqual(gap);
          gap = right - left;
        }
      }
    expect(() => quadrature(1, 0, false)).toThrow();
    expect(() => quadrature(-1, 3, true)).toThrow();
  });
  it('有限な割線の傾きと、軸をまたぐ符号付き面積を照合する', () => {
    const b = 2,
      n = 24,
      lab = seniorExperiments.integral;
    const graph = lab.scene({ end: b, n, mode: 2 });
    const [P, Q] = graph.marks.map((m) => m.at);
    expect((Q[1] - P[1]) / (Q[0] - P[0])).toBeCloseTo(2 * b + 1 / n);
    expect(lab.scene({ end: 2, n, mode: 3 }).results.join()).toMatch(/dx＝0.*＝ 1/);
  });
  it('回転倍率と偏角の和が直交座標の複素積に一致する', () => {
    for (const z of [
      [0, 0],
      [-3, 4],
      [1, -2],
    ] as XY[])
      for (const k of [0, 0.5, 1, 2])
        for (const theta of [-180, -90, 0, 45, 90]) {
          const r = (theta * Math.PI) / 180,
            wr = k * Math.cos(r),
            wi = k * Math.sin(r),
            p = complexProduct(z, k, theta);
          expect(p[0]).toBeCloseTo(z[0] * wr - z[1] * wi);
          expect(p[1]).toBeCloseTo(z[0] * wi + z[1] * wr);
          expect(length(complexProduct(z, k, theta, 0), z)).toBeCloseTo(0);
        }
  });
});
