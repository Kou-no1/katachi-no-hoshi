import { describe, it, expect } from 'vitest';
import { ELEMENTARY_TASKS, canonicalSeed, elementaryHref } from './catalog';
import { answerText, makeProblem, matchesAnswer } from './model';
import { diagramSvg, type Diagram } from '../geometry/diagram';
import { sheetSeeds } from './player';

const xy = (diagram: Diagram, id: string) => diagram.points.find((p) => p.id === id)!;
const dist = (diagram: Diagram, a: string, b: string) =>
  Math.hypot(xy(diagram, a).x - xy(diagram, b).x, xy(diagram, a).y - xy(diagram, b).y);
describe('elementary families', () => {
  it('covers every primary grade with actual tasks and has an acyclic prerequisite graph', () => {
    expect(new Set(ELEMENTARY_TASKS.map((t) => t.id)).size).toBe(ELEMENTARY_TASKS.length);
    function visit(id: string, seen: string[]) {
      expect(seen).not.toContain(id);
      const t = ELEMENTARY_TASKS.find((t) => t.id === id);
      expect(t).toBeDefined();
      for (const key of t!.prerequisiteIds) visit(key, [...seen, id]);
    }
    for (const task of ELEMENTARY_TASKS) visit(task.id, []);
    for (let n = 1; n <= 6; n++)
      expect(ELEMENTARY_TASKS.filter((t) => t.grade === '小' + n).length).toBeGreaterThanOrEqual(2);
  });
  it('maps aliases to the same versioned figure and never serves the worked example as a check', () => {
    for (const t of ELEMENTARY_TASKS) {
      const figures = new Set<string>();
      for (let i = 0; i < t.variantCount; i++) {
        const p = makeProblem(t.id, i);
        expect(makeProblem(t.id, i + 13 * t.variantCount)).toEqual(p);
        expect(canonicalSeed(t.id, '000' + i)).toBe(String(i));
        expect(elementaryHref(t.id, i)).toContain('seed=' + i + '&view=check');
        figures.add(JSON.stringify([p.diagram, p.prompt]));
        expect(sheetSeeds(t.id, String(i), 99, 'standard')).toHaveLength(t.variantCount);
      }
      expect(figures.size, t.id).toBe(t.variantCount);
      const e = makeProblem(t.id, 'example');
      expect(figures.has(JSON.stringify([e.diagram, e.prompt])), t.id).toBe(false);
    }
  });
  it('draws each selectable point, segment, angle and region and accepts exactly the model answer', () => {
    for (const t of ELEMENTARY_TASKS)
      for (let i = 0; i <= t.variantCount; i++) {
        const p = makeProblem(t.id, i === t.variantCount ? 'example' : i);
        const entities = [
          ...p.diagram.points,
          ...p.diagram.edges,
          ...p.diagram.angles,
          ...p.diagram.regions,
        ].map((e) => e.id);
        expect(new Set(entities).size, t.id).toBe(entities.length);
        const svg = diagramSvg(p.diagram, {
          extraSegments: p.guide,
          highlighted: p.highlight,
          selectable: p.options.map((o) => o.id),
        });
        expect(svg).not.toMatch(/NaN|Infinity|undefined/);
        expect(p.diagram.points.every((v) => v.x >= 0 && v.x <= 420 && v.y >= 0 && v.y <= 270)).toBe(
          true
        );
        expect(answerText(p)).not.toMatch(/undefined|NaN/);
        if (typeof p.answer === 'number') {
          expect(p.answer).toBeGreaterThan(0);
          expect(matchesAnswer(p, String(p.answer))).toBe(true);
          for (const input of ['', String(p.answer + 1), '0x20', '1e2', '12 cm'])
            expect(matchesAnswer(p, input)).toBe(false);
        } else {
          for (const option of p.options) expect(svg).toContain('data-choice="' + option.id + '"');
          const expected = new Set(p.answer);
          for (let mask = 0; mask < 2 ** p.options.length; mask++) {
            const selection = p.options.filter((_, k) => (mask & (1 << k)) !== 0).map((o) => o.id);
            expect(matchesAnswer(p, selection)).toBe(
              selection.length === expected.size && selection.every((v) => expected.has(v))
            );
          }
          expect(matchesAnswer(p, [...p.answer, p.answer[0]])).toBe(false);
        }
      }
  }, 30_000);
  it('checks measurable polygon lengths and dot products against area formulas', () => {
    const sample = ['parallelogram', 'triangle', 'trapezoid', 'rhombus'];
    for (const kind of sample)
      for (let i = 0; i < 8; i++) {
        const p = makeProblem('el-' + kind + '-area', i),
          d = p.diagram;
        if (kind === 'rhombus') {
          const [width, height] = p.prompt.match(/\d+/g)!.map(Number);
          expect(p.answer).toBe((width * height) / 2);
          expect(dist(d, 'D', 'B') / dist(d, 'A', 'C')).toBeCloseTo(width / height);
          expect(dist(d, 'A', 'B')).toBeCloseTo(dist(d, 'B', 'C'));
        } else {
          const [base, second, third] = p.prompt.match(/\d+(?= cm)/g)!.map(Number);
          const h = kind === 'trapezoid' ? third : second;
          const foot = xy(d, 'H'),
            top = xy(d, kind === 'triangle' ? 'C' : 'D');
          expect(top.x).toBeCloseTo(foot.x);
          expect(foot.y).toBeCloseTo(xy(d, 'A').y);
          expect(dist(d, 'A', 'B') / dist(d, 'H', top.id)).toBeCloseTo(base / h);
          expect(p.answer).toBe(
            kind === 'trapezoid' ? ((base + second) * h) / 2 : (base * h) / (kind === 'triangle' ? 2 : 1)
          );
        }
      }
  });
  it('classifies actual equal lengths and angles including all three equilateral sides', () => {
    for (let i = 0; i <= 6; i++) {
      const p = makeProblem('el-equal-sides', i === 6 ? 'example' : i),
        d = p.diagram;
      const correct = p.answer as string[],
        length = dist(d, correct[0][0], correct[0][1]);
      for (const { id } of p.options)
        expect(Math.abs(dist(d, id[0], id[1]) - length) < 1e-6).toBe(correct.includes(id));
      const a = makeProblem('el-equal-angles', i === 6 ? 'example' : i);
      const ref = a.prompt.match(/角 ([ABC])/)![1];
      expect(a.diagram.angles.filter((mark) => mark.arcs !== 0).map((mark) => mark.at)).toEqual([ref]);
      const opposite = (v: string) => {
        const [l, r] = ['A', 'B', 'C'].filter((k) => k !== v);
        return dist(d, l, r);
      };
      for (const option of a.options)
        expect(Math.abs(opposite(option.id.slice(-1)) - opposite(ref)) < 1e-6).toBe(
          (a.answer as string[]).includes(option.id)
        );
    }
  });
  it('matches vertices by the unordered lengths of both incident edges after a rigid motion', () => {
    for (let i = 0; i < 6; i++) {
      const p = makeProblem('el-corresponding-vertex', i),
        d = p.diagram;
      const src = p.prompt.match(/頂点 ([ABC])/)![1],
        dest = (p.answer as string[])[0];
      const lengths = (v: string, ids: string[]) =>
        ids
          .filter((c) => c !== v)
          .map((c) => dist(d, v, c))
          .sort((a, b) => a - b);
      const first = lengths(src, ['A', 'B', 'C']),
        next = lengths(dest, ['P', 'Q', 'R']);
      first.forEach((x, j) => expect(next[j]).toBeCloseTo(x));
    }
  });
  it('counts all hidden triangles by distinct pairs of base endpoints and empty unit squares individually', () => {
    for (let i = 0; i < 3; i++) {
      const p = makeProblem('el-hidden-triangles', i);
      const ends = p.diagram.edges.filter((e) => e.a === 'top').map((e) => e.b);
      const pairs = ends.flatMap((e, j) => ends.slice(j + 1).map((f) => [e, f]));
      expect(p.answer).toBe(pairs.length);
    }
    for (let i = 0; i < 6; i++) {
      const p = makeProblem('el-missing-tiles', i);
      expect(p.answer).toBe(p.diagram.regions.filter((r) => r.fill === 'paper').length);
    }
    expect(matchesAnswer(makeProblem('el-circle-area', 0), '１２．５６')).toBe(true);
  });
});
