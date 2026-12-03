import { describe, expect, it } from 'vitest';
import { MOVIES } from './catalog';
import { SENIOR_IDS, SENIOR } from './senior';
import { leftSquareSum, rotatingChord, seniorDrawing } from './senior-frames';
import { chapterAt, chaptersFor } from './timeline';
import { movieDiagram } from './frames';

type Point = [number, number];
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function points(svg: string): Point[] {
  return [...svg.matchAll(/<circle cx="([\d.-]+)" cy="([\d.-]+)" r="3.2"/g)].map((m) => [+m[1], +m[2]]);
}
describe('高校の動画図鑑', () => {
  it('preserves 50 earlier lessons, connects 25 authored predictions to distinct checks and exports 10 narrations', () => {
    expect(MOVIES).toHaveLength(75);
    expect(new Set(SENIOR_IDS.map((id) => MOVIES.find((m) => m.id === id)!.taskId)).size).toBe(25);
    expect(SENIOR_IDS.filter((id) => SENIOR[id].narrated)).toHaveLength(10);
    for (const id of SENIOR_IDS) {
      const film = SENIOR[id],
        ch = chaptersFor(film.duration);
      expect(film.script[2]).toMatch(/[？。]$/);
      expect(film.script[6]).toMatch(/[？。]$/);
      for (const [i, c] of ch.entries()) {
        expect(chapterAt(c.time, ch)).toBe(i);
        expect(movieDiagram(id, c.time)).not.toMatch(/NaN|Infinity|undefined/);
      }
      expect(seniorDrawing(id, 0, 3)).not.toBe(seniorDrawing(id, 1, 3));
    }
  });
  it('matches all distributed Japanese sidecars to seven timed, authored learning cues', async () => {
    const { SCRIPTS } = await import('./timeline');
    const captions = import.meta.glob<string>('../../media/movies/*.{vtt,srt}', {
      query: '?raw',
      import: 'default',
      eager: true,
    });
    const media = import.meta.glob('../../media/movies/*.{mp4,png}', { query: '?url' });
    const files = MOVIES.filter((m) => m.mp4);
    expect(files.length).toBe(18);
    for (const m of files) {
      expect(m.narrated).toBe(true);
      const file = (ext: string) => '../../media/movies/' + m.id + '.' + ext;
      expect(file('mp4') in media && file('png') in media).toBe(true);
      const vtt = captions[file('vtt')].replace(/\r/g, '');
      const srt = captions[file('srt')].replace(/\r/g, '');
      expect(vtt.startsWith('WEBVTT\n\n')).toBe(true);
      expect(srt.replace(/(\d\d:\d\d:\d\d),(\d{3})/g, '$1.$2')).toBe(vtt.slice(8));
      const blocks = vtt.slice(8).trim().split(/\n\n+/);
      const ch = chaptersFor(m.duration);
      const time = (n: number) => new Date(n * 1000).toISOString().slice(11, 23);
      for (const [i, block] of blocks.entries()) {
        expect(block.split('\n')).toEqual([
          String(i + 1),
          time(ch[i].time) + ' --> ' + time(ch[i + 1]?.time ?? m.duration),
          SCRIPTS[m.id][i],
        ]);
      }
      expect(blocks.length).toBe(7);
    }
  });
  it('checks circle equations, ratios, loci, conics, and rotations against plotted coordinates', () => {
    for (const t of [0, 0.125, 0.5, 0.875, 1]) {
      const { a, b, near, far } = rotatingChord(t);
      expect(Math.hypot(...a)).toBeCloseTo(3, 9);
      expect(Math.hypot(...b)).toBeCloseTo(3, 9);
      expect(near * far).toBeCloseTo(8, 9);
      const [center, edge] = points(seniorDrawing('hs2-circle', t, 3));
      expect(distance(center, edge) / 26).toBeCloseTo(2, 4);
      const [A, B, P] = points(seniorDrawing('hs2-locus', t, 3));
      expect(distance(A, P)).toBeCloseTo(distance(B, P), 5);
      const [f1, f2, e] = points(seniorDrawing('hsc-ellipse', t, 3));
      expect((distance(f1, e) + distance(f2, e)) / 30).toBeCloseTo(6, 4);
      const [h1, h2, q, mirror] = points(seniorDrawing('hsc-hyperbola', t, 3));
      for (const v of [q, mirror]) expect(Math.abs(distance(h1, v) - distance(h2, v)) / 24).toBeCloseTo(2, 4);
      const [focus, parabola, foot] = points(seniorDrawing('hsc-parabola', t, 3));
      expect(distance(focus, parabola)).toBeCloseTo(distance(parabola, foot), 4);
      const [z] = points(seniorDrawing('hsc-complex-product', t, 3));
      expect(distance(z, [140, 115]) / 32).toBeCloseTo(Math.sqrt(5), 4);
    }
  });
  it('pairs tangent-chord angles, median concurrence and an external Menelaus intersection with their markings', () => {
    const [a, b, c] = points(seniorDrawing('hsa-tangent-chord', 0.3, 3));
    const circum = Math.acos(
      ((a[0] - c[0]) * (b[0] - c[0]) + (a[1] - c[1]) * (b[1] - c[1])) / (distance(a, c) * distance(b, c)),
    );
    expect((circum * 180) / Math.PI).toBeCloseTo(30, 3);
    expect(Math.atan2(a[1] - b[1], b[0] - a[0])).toBeCloseTo(circum, 4);
    const [A, B, C, D, G, E, F] = points(seniorDrawing('hsa-ceva', 1, 3));
    expect(distance(A, G) / distance(G, D)).toBeCloseTo(2, 3);
    expect(
      ((((distance(B, D) / distance(D, C)) * distance(C, E)) / distance(E, A)) * distance(A, F)) /
        distance(F, B),
    ).toBeCloseTo(1, 3);
    const [a1, b1, c1, d, e, f] = points(seniorDrawing('hsa-menelaus', 1, 3));
    expect(distance(e, d)).toBeCloseTo(distance(e, f) + distance(f, d), 4);
    expect(
      ((((distance(b1, d) / distance(d, c1)) * distance(c1, e)) / distance(e, a1)) * distance(a1, f)) /
        distance(f, b1),
    ).toBeCloseTo(1, 4);
  });
  it('distinguishes a finite left sum from its limiting integral', () => {
    for (const n of [2, 4, 8, 16, 32]) {
      const independent = Array.from({ length: n }, (_, i) => (i / n) ** 2 / n).reduce((a, b) => a + b);
      expect(leftSquareSum(n)).toBeCloseTo(independent, 10);
      expect(leftSquareSum(n)).toBeLessThan(leftSquareSum(2 * n));
      expect(leftSquareSum(n)).toBeLessThan(1 / 3);
    }
  });
  it('constructs each of the five named triangle centers from its defining metric', () => {
    const lineDistance = (q: Point, a: Point, b: Point) =>
      Math.abs((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) / distance(a, b);
    for (const k of [0, 1, 2, 3, 4]) {
      const [a, b, c, q] = points(seniorDrawing('hsa-centroid', (k + 0.1) / 5, 3));
      if (k === 0) {
        expect(q[0]).toBeCloseTo((a[0] + b[0] + c[0]) / 3, 3);
        expect(q[1]).toBeCloseTo((a[1] + b[1] + c[1]) / 3, 3);
      } else if (k === 1 || k === 4) {
        expect(lineDistance(q, a, b)).toBeCloseTo(lineDistance(q, b, c), 3);
        expect(lineDistance(q, a, c)).toBeCloseTo(lineDistance(q, b, c), 3);
        expect(q[1] > b[1]).toBe(k === 4);
      } else if (k === 2) {
        expect(distance(a, q)).toBeCloseTo(distance(b, q), 3);
        expect(distance(c, q)).toBeCloseTo(distance(b, q), 3);
      } else {
        const dot = (p: Point, q: Point, u: Point, v: Point) =>
          (q[0] - p[0]) * (v[0] - u[0]) + (q[1] - p[1]) * (v[1] - u[1]);
        expect(dot(a, q, b, c)).toBeCloseTo(0, 3);
        expect(dot(b, q, a, c)).toBeCloseTo(0, 3);
      }
    }
  });
});
