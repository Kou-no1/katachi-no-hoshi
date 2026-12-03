import { describe, expect, it } from 'vitest';
import { drawFigure, type Figure, type XY } from '../junior/figures';
import { one } from './one';
import { geometryA } from './a';
import { displayAnswer, matchesSenior } from './answers';
import type { SeniorQuestion } from './types';

type P = Record<string, XY>;
const sub = (a: XY, b: XY): XY => [a[0] - b[0], a[1] - b[1]];
const norm = (a: XY) => Math.hypot(...a);
const dot = (a: XY, b: XY) => a[0] * b[0] + a[1] * b[1];
const cross = (a: XY, b: XY) => a[0] * b[1] - a[1] * b[0];
const dist = (p: P, a: string, b: string) => norm(sub(p[a], p[b]));
const lineDistance = (p: P, a: string, b: string, c: string) =>
  Math.abs(cross(sub(p[b], p[a]), sub(p[c], p[a]))) / dist(p, a, b);
const angle = (p: P, a: string, b: string, c: string) => {
  const u = sub(p[a], p[b]),
    v = sub(p[c], p[b]);
  return (Math.atan2(Math.abs(cross(u, v)), dot(u, v)) * 180) / Math.PI;
};
const area = (p: P) => Math.abs(cross(sub(p.B, p.A), sub(p.C, p.A))) / 2;
function verifyNumber(expression: string, measured: number) {
  expect(
    matchesSenior({ kind: 'approx', value: measured, tolerance: 0.0000001 }, expression),
    `「${expression}」 と図から測った ${measured}`
  ).toBe(true);
}
function geometryTrig(q: SeniorQuestion) {
  const p = q.figure.points;
  const degrees = p.P ? (Math.atan2(p.P[1], p.P[0]) * 180) / Math.PI : angle(p, 'B', 'A', 'C');
  const r = (degrees * Math.PI) / 180;
  if (q.ask.includes('sin')) return Math.sin(r);
  if (q.ask.includes('cos')) return Math.cos(r);
  return Math.tan(r);
}
function eulerCount(f: Figure) {
  const edges = new Set<string>();
  for (const path of f.outline)
    for (let i = 1; i < path.length; i++) edges.add([path[i - 1], path[i]].sort().join(''));
  return edges.size;
}
type Measure = (p: P, q: SeniorQuestion) => number | number[] | string;
const measurements: Record<string, Measure> = {
  'hs1-ratio': (p) => {
    expect(dist(p, 'A', 'B') / dist(p, 'A', 'D')).toBeCloseTo(dist(p, 'A', 'C') / dist(p, 'A', 'E'));
    return dist(p, 'B', 'C') / dist(p, 'A', 'C');
  },
  'hs1-sine': (p) => dist(p, 'B', 'C'),
  'hs1-cosine': (p) => dist(p, 'A', 'B'),
  'hs1-tangent': (p) => dist(p, 'A', 'B'),
  'hs1-special-angle': (_p, q) => geometryTrig(q),
  'hs1-obtuse': (_p, q) => geometryTrig(q),
  'hs1-identity': (p) => p.P[0] / norm(p.P),
  'hs1-complement': (p, q) => {
    const r = (angle(p, 'A', 'C', 'B') * Math.PI) / 180;
    return q.ask.includes('sin') ? Math.sin(r) : Math.cos(r);
  },
  'hs1-sine-rule': (p) => dist(p, 'C', 'A'),
  'hs1-circumradius': (p, q) => {
    const [d] = q.given
      .match(/∠A＝(\d+)/)!
      .slice(1)
      .map(Number);
    expect(angle(p, 'B', 'A', 'C')).toBeCloseTo(d);
    expect(dist(p, 'O', 'B')).toBeCloseTo(dist(p, 'O', 'A'));
    return dist(p, 'O', 'C');
  },
  'hs1-cosine-rule': (p) => dist(p, 'B', 'C'),
  'hs1-area': area,
  'hs1-measurement': area,
  'hs1-survey': (p) => {
    expect(cross(sub(p.O, p.A), sub(p.B, p.A))).toBeCloseTo(0);
    expect(dist(p, 'A', 'B') + dist(p, 'B', 'O')).toBeCloseTo(dist(p, 'A', 'O'));
    return dist(p, 'O', 'T');
  },
  'hsa-centroid': (p) => {
    expect(lineDistance(p, 'B', 'N', 'G')).toBeCloseTo(0);
    expect(dist(p, 'B', 'M')).toBeCloseTo(dist(p, 'C', 'M'));
    return dist(p, 'A', 'G');
  },
  'hsa-incenter': (p) => {
    const r = lineDistance(p, 'B', 'C', 'I');
    expect(lineDistance(p, 'A', 'B', 'I')).toBeCloseTo(r);
    expect(lineDistance(p, 'A', 'C', 'I')).toBeCloseTo(r);
    return r;
  },
  'hsa-circumcenter': (p) => {
    expect(dist(p, 'A', 'O')).toBeCloseTo(dist(p, 'B', 'O'));
    expect(dist(p, 'B', 'O')).toBeCloseTo(dist(p, 'C', 'O'));
    return p.O;
  },
  'hsa-orthocenter': (p) => {
    expect(dot(sub(p.H, p.B), sub(p.C, p.A))).toBeCloseTo(0);
    expect(dot(sub(p.H, p.A), sub(p.C, p.B))).toBeCloseTo(0);
    expect(dot(sub(p.H, p.C), sub(p.B, p.A))).toBeCloseTo(0);
    return p.H;
  },
  'hsa-excenter': (p) => {
    const r = lineDistance(p, 'B', 'C', 'J');
    expect(lineDistance(p, 'A', 'B', 'J')).toBeCloseTo(r);
    expect(lineDistance(p, 'A', 'C', 'J')).toBeCloseTo(r);
    expect(p.J[0]).toBeGreaterThan(p.B[0]);
    expect(p.J[1]).toBeGreaterThan(p.C[1]);
    return r;
  },
  'hsa-bisector-ratio': (p) => {
    expect(angle(p, 'B', 'A', 'D')).toBeCloseTo(angle(p, 'D', 'A', 'C'));
    return dist(p, 'B', 'D');
  },
  'hsa-external-bisector': (p) => {
    expect(angle(p, 'C', 'A', 'D')).toBeCloseTo(180 - angle(p, 'D', 'A', 'B'));
    expect(dist(p, 'B', 'C') + dist(p, 'C', 'D')).toBeCloseTo(dist(p, 'B', 'D'));
    return dist(p, 'C', 'D');
  },
  'hsa-ceva': (p) => {
    const ad = sub(p.D, p.A),
      be = sub(p.E, p.B),
      t = cross(sub(p.B, p.A), be) / cross(ad, be);
    const O: XY = [p.A[0] + t * ad[0], p.A[1] + t * ad[1]];
    expect(lineDistance({ ...p, O }, 'C', 'F', 'O')).toBeCloseTo(0);
    return dist(p, 'F', 'B');
  },
  'hsa-menelaus': (p) => {
    expect(lineDistance(p, 'E', 'D', 'F')).toBeCloseTo(0);
    expect(dist(p, 'A', 'B') + dist(p, 'B', 'F')).toBeCloseTo(dist(p, 'A', 'F'));
    return dist(p, 'B', 'F');
  },
  'hsa-cyclic': (p) => angle(p, 'B', 'C', 'D'),
  'hsa-tangent-chord': (p) => {
    expect(dot(sub(p.T, p.A), sub(p.O, p.A))).toBeCloseTo(0);
    return angle(p, 'A', 'C', 'B');
  },
  'hsa-power-chords': (p) => {
    expect(dist(p, 'P', 'A') * dist(p, 'P', 'B')).toBeCloseTo(dist(p, 'P', 'C') * dist(p, 'P', 'D'));
    return dist(p, 'P', 'D');
  },
  'hsa-power-secant': (p) => {
    expect(lineDistance(p, 'P', 'A', 'B')).toBeCloseTo(0);
    expect(lineDistance(p, 'P', 'C', 'D')).toBeCloseTo(0);
    expect(dist(p, 'P', 'A') * dist(p, 'P', 'B')).toBeCloseTo(dist(p, 'P', 'C') * dist(p, 'P', 'D'));
    return dist(p, 'C', 'D');
  },
  'hsa-power-tangent': (p) => {
    expect(dist(p, 'O', 'T')).toBeCloseTo(dist(p, 'O', 'B'));
    expect(dot(sub(p.T, p.O), sub(p.T, p.P))).toBeCloseTo(0);
    return dist(p, 'P', 'T');
  },
  'hsa-circle-position': (p, q) => {
    const r = norm(sub(q.figure.curves[0].points[0], p.O)),
      t = norm(sub(q.figure.curves[1].points[0], p.P));
    const d = dist(p, 'O', 'P'),
      clearance = d - r - t,
      penetration = d - Math.abs(r - t);
    if (clearance > 0) return '外部で離れる';
    if (clearance === 0) return '外接する';
    if (penetration > 0) return '2点で交わる';
    return penetration === 0 ? '内接する' : '一方が他方の内部にある';
  },
  'hsa-common-chord': (p) => {
    expect(dist(p, 'A', 'O')).toBeCloseTo(dist(p, 'B', 'O'));
    expect(dist(p, 'A', 'P')).toBeCloseTo(dist(p, 'B', 'P'));
    expect(dot(sub(p.A, p.B), sub(p.O, p.P))).toBeCloseTo(0);
    return dist(p, 'A', 'B');
  },
  'hsa-euler-polyhedron': (_p, q) => eulerCount(q.figure),
  'hsa-oblique-volume': (p, q) => {
    const w = Number(q.given.match(/BC＝(\d+)/)![1]);
    return (dist(p, 'A', 'B') * dist(p, 'P', 'H') * w) / 3;
  },
};

describe('数学Ⅰ・数学Aの図と数値の照合', () => {
  it('すべての基準課題を検証対象に含む', () => {
    expect(one).toHaveLength(14);
    expect(geometryA).toHaveLength(18);
    expect([...one, ...geometryA].map((f) => f.id).sort()).toEqual(Object.keys(measurements).sort());
  });
  for (const family of [...one, ...geometryA]) {
    it(family.id + ' は全8変種で作図、採点、解説がそろう', () => {
      const prompts = new Set<string>();
      for (let seed = 0; seed < 8; seed++) {
        const q = family.make(seed);
        prompts.add(q.given + q.ask);
        expect(q.hint.trim().length).toBeGreaterThan(9);
        expect(q.reason.trim().length).toBeGreaterThan(15);
        expect(matchesSenior(q.answer, displayAnswer(q.answer))).toBe(true);
        expect(drawFigure(q.figure, 2)).not.toMatch(/NaN|Infinity|undefined/);
        const measured = measurements[family.id](q.figure.points, q);
        if (q.answer.kind === 'scalar' && typeof measured === 'number')
          verifyNumber(q.answer.value, measured);
        else if (q.answer.kind === 'tuple' && Array.isArray(measured)) {
          expect(q.answer.values).toHaveLength(measured.length);
          q.answer.values.forEach((value, i) => verifyNumber(value, measured[i]));
        } else if (q.answer.kind === 'choice') {
          expect(q.answer.value).toBe(measured);
          expect(q.answer.choices.filter((c) => c === measured)).toHaveLength(1);
        } else throw Error('unexpected answer type');
      }
      expect(prompts.size).toBe(8);
      expect(family.make(-1)).toEqual(family.make(7));
      expect(family.make(8)).toEqual(family.make(0));
    });
  }
});
