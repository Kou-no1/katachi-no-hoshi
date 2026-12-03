import { describe, expect, it } from 'vitest';
import type { Diagram } from '../geometry/diagram';
import { AUX_TASKS, makeAuxProblem } from './catalog';

function geometry(d: Diagram) {
  const points = new Map(d.points.map((p) => [p.id, p]));
  const vector = (a: string, b: string) => {
    const u = points.get(a)!,
      v = points.get(b)!;
    return [v.x - u.x, v.y - u.y];
  };
  function angle(a: string, b: string, c: string) {
    const [x, y] = vector(b, a),
      [u, v] = vector(b, c);
    return (Math.atan2(Math.abs(x * v - y * u), x * u + y * v) * 180) / Math.PI;
  }
  function length(a: string, b: string) {
    return Math.hypot(...vector(a, b));
  }
  function area(a: string, b: string, c: string) {
    const [x, y] = vector(a, b),
      [u, v] = vector(a, c);
    return Math.abs(x * v - y * u) / 2;
  }
  return { angle, length, area };
}
describe('geometry agrees with the conditions used in the auxiliary explanations', () => {
  it('labels every vertex referenced by name, including the crossing in the hourglass', () => {
    for (const task of AUX_TASKS) {
      const problem = makeAuxProblem(task.id, 0),
        labels = problem.diagram.points.map((p) => p.id);
      const text = [...problem.givens, problem.prompt, problem.explanation]
        .join(' ')
        .replaceAll('L字', '');
      for (const name of text.match(/[A-Z]/g) ?? []) {
        expect(labels, task.id + ' mentions ' + name).toContain(name);
      }
    }
  });
  for (let seed = 0; seed < 8; seed++) {
    it('preserves the named angles and corresponding sides after orientation ' + seed, () => {
      for (const [key, a, b, c] of [
        ['aux-04-06', 'A', 'C', 'H'],
        ['aux-05-01', 'F', 'E', 'P'],
        ['aux-09-01', 'T', 'A', 'B'],
        ['aux-09-04', 'A', 'D', 'C'],
        ['aux-09-06', 'A', 'P', 'B'],
      ]) {
        const problem = makeAuxProblem(key, seed);
        expect(geometry(problem.diagram).angle(a, b, c), key).toBeCloseTo(Number(problem.answer), 8);
      }
      const overlapping = geometry(makeAuxProblem('aux-06-03', seed).diagram);
      expect(overlapping.length('A', 'F')).toBeCloseTo(overlapping.length('B', 'E'), 8);
      expect(overlapping.angle('A', 'B', 'F')).toBeCloseTo(overlapping.angle('B', 'A', 'E'), 8);
      const crossing = makeAuxProblem('aux-07-06', seed),
        trap = geometry(crossing.diagram);
      expect(trap.angle('A', 'O', 'C')).toBeCloseTo(180, 8);
      expect(trap.length('A', 'O') / trap.length('O', 'C')).toBeCloseTo(Number(crossing.answer), 8);
      const bow = makeAuxProblem('aux-07-03', seed),
        g = geometry(bow.diagram);
      const given = Number(bow.givens[0].match(/面積は([\d.]+)/)![1]);
      expect((given * g.area('C', 'O', 'D')) / g.area('A', 'O', 'B')).toBeCloseTo(Number(bow.answer), 8);
    });
  }
});
