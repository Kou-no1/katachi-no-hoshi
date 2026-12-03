import { describe, expect, it } from 'vitest';
import { AUX_TASKS, makeAuxProblem } from './catalog';
describe('authored auxiliary problems', () => {
  it('contains six distinct mathematical inquiries at each of the ten levels', () => {
    expect(new Set(AUX_TASKS.map((t) => t.id)).size).toBe(60);
    for (let n = 1; n <= 10; n++) expect(AUX_TASKS.filter((t) => t.level === n)).toHaveLength(6);
    expect(new Set(AUX_TASKS.map((t) => makeAuxProblem(t.id, 0).prompt)).size).toBe(60);
  });
  it('resolves every generated endpoint, alternative and answer for all seeds', () => {
    for (const task of AUX_TASKS)
      for (let seed = 0; seed < task.variantCount; seed++) {
        const p = makeAuxProblem(task.id, seed),
          points = new Map(p.diagram.points.map((v) => [v.id, v]));
        expect(p.answer).not.toMatch(/NaN|undefined|\{/);
        expect(p.givens.join('')).not.toContain('{');
        expect(p.discoveryOptions[p.discoveryIndex]).toBeTruthy();
        expect(p.predictionOptions[p.predictionIndex]).toBeTruthy();
        for (const v of points.values()) expect(Number.isFinite(v.x) && Number.isFinite(v.y)).toBe(true);
        for (const s of p.solutions)
          for (const [a, b] of s.segments) {
            expect(points.has(a) && points.has(b) && a !== b, task.id).toBe(true);
            expect(
              p.diagram.edges.some((e) => [e.a, e.b].sort().join() === [a, b].sort().join()),
              task.id
            ).toBe(false);
          }
        expect(makeAuxProblem(task.id, seed + 8)).toEqual(p);
      }
  });
});
