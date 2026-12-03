import { describe, expect, it } from 'vitest';
import { AUX_TASKS, makeAuxProblem } from './catalog';
import { blankDiagram, diagramSvg, type Diagram } from '../geometry/diagram';
import { arrange, covers, polygonArea } from './arrangement';
import { DrawingSession, type Construction } from './engine';

function square(): Diagram {
  const diagram = blankDiagram('四角形ABCD'),
    xy = [
      [20, 20],
      [220, 20],
      [220, 180],
      [20, 180],
      [120, 100],
    ];
  diagram.viewport = [0, 0, 250, 210];
  diagram.points = xy.map(([x, y], i) => ({ id: 'ABCDO'[i], label: 'ABCDO'[i], x, y }));
  diagram.edges = ['AB', 'BC', 'CD', 'DA'].map((id) => ({ id, a: id[0], b: id[1] }));
  diagram.regions = [{ id: 'ABCD', points: ['A', 'B', 'C', 'D'] }];
  return diagram;
}
const join = (a: string, b: string): Construction => ({ tool: 'join', refs: [a, b] });
describe('planar auxiliary constructions', () => {
  it('recognizes full trapezoid heights away from the named feet, in all orientations', () => {
    for (let seed=0; seed<8; seed++) {
      const p = makeAuxProblem('aux-04-02', seed), session = new DrawingSession(p.diagram);
      const bottom = session.execute({tool:'midpoint',refs:['AB']});
      const top = session.execute({tool:'midpoint',refs:['CD']});
      session.execute(join('A',top));
      expect(session.solutions(p.solutions)).toHaveLength(0);
      session.execute(join(bottom,top));
      expect(session.solutions(p.solutions)).toHaveLength(1);
    }
  });
  it('accepts the parallel through E drawn on either side, including after reflection', () => {
    for (let seed=0; seed<8; seed++) {
      const p = makeAuxProblem('aux-05-01',seed);
      for (const end of ['F','G']) {
        const session = new DrawingSession(p.diagram);
        session.execute(join('E',end));
        expect(session.solutions(p.solutions)).toHaveLength(1);
      }
    }
  });
  it('can physically construct and recognize every published solution in every generated figure', () => {
    const failures: string[] = [];
    for (const task of AUX_TASKS)
      for (let seed = 0; seed < task.variantCount; seed++) {
        const p = makeAuxProblem(task.id, seed);
        for (const solution of p.solutions) {
          try {
            const session = new DrawingSession(p.diagram);
            for (const [a, b] of solution.segments) session.execute(join(a, b));
            if (!session.solutions(p.solutions).includes(solution)) throw Error('unrecognized');
          } catch (e) {
            failures.push(
              task.id + ' / ' + seed + ' ' + solution.segments.join(' ') + ': ' + (e as Error).message
            );
          }
        }
      }
    expect(failures).toEqual([]);
  });
  it('nodes two diagonals and returns four named bounded triangles, with stable IDs in reverse input order', () => {
    const model = square();
    model.points.pop();
    const a = new DrawingSession(model),
      b = new DrawingSession(model);
    for (const c of [join('A', 'C'), join('B', 'D')]) a.execute(c);
    for (const c of [join('D', 'B'), join('C', 'A')]) b.execute(c);
    const hit = a.graph.points.find((p) => p.id.startsWith('i:'))!;
    expect(hit).toMatchObject({ x: 120, y: 100 });
    expect(a.graph.faces).toHaveLength(4);
    expect(a.graph.pieces).toHaveLength(8);
    expect(a.graph.angles.filter((v) => v.at === hit.id)).toHaveLength(4);
    for (const key of ['pieces', 'angles', 'faces'] as const)
      expect(a.graph[key].map((v) => v.id).sort()).toEqual(b.graph[key].map((v) => v.id).sort());
    expect(
      a.graph.faces.reduce(
        (sum, f) => sum + polygonArea(f.points.map((id) => a.graph.lookup.get(id)!)),
        0
      )
    ).toBe(32000);
  });
  it('recognizes an equivalent auxiliary line assembled in pieces, without grading supported numerical coincidences', () => {
    const session = new DrawingSession(square());
    const solutions = [
      { segments: [['A', 'C']] as [string, string][], reason: '対角線 AC' },
      { segments: [['B', 'D']] as [string, string][], reason: '対角線 BD' },
    ];
    session.execute(join('A', 'O'));
    expect(session.solutions(solutions)).toEqual([]);
    session.execute(join('O', 'C'));
    expect(session.solutions(solutions)).toEqual([solutions[0]]);
    session.execute(join('D', 'B'));
    expect(session.solutions(solutions)).toHaveLength(2);
    expect(() => session.execute(join('A', 'C'))).toThrow(/すでに/);
    expect(session.graph.angles.some((v) => v.right)).toBe(false);
  });
  it('makes a midpoint, a fractional point, parallel and perpendicular lines in model coordinates', () => {
    const session = new DrawingSession(square());
    const m = session.execute({ tool: 'midpoint', refs: ['AB'] });
    expect(session.graph.lookup.get(m)).toMatchObject({ x: 120, y: 20 });
    const p = session.execute({ tool: 'point', refs: ['BC'], fraction: 0.2 });
    expect(session.graph.lookup.get(p)).toMatchObject({ x: 220, y: 52 });
    session.execute({ tool: 'parallel', refs: ['AB', p] });
    const foot = session.execute({ tool: 'perpendicular', refs: ['AB', 'O'] });
    expect(session.graph.points.some((p) => p.x === 120 && p.y === 52)).toBe(true);
    expect(session.extras.find((e) => e.id === foot)).toBeDefined();
    const before = session.count;
    for (const bad of [
      { tool: 'point', refs: ['AB'], fraction: 0 },
      { tool: 'join', refs: ['A', 'A'] },
      { tool: 'parallel', refs: ['AB', 'B'] },
      { tool: 'diagonal', refs: ['A', 'B'] },
      { tool: 'bisect', refs: ['A', 'O', 'C'] },
    ] as Construction[])
      expect(() => session.execute(bad)).toThrow();
    expect(session.count).toBe(before);
  });
  it('constructs a genuine internal angle bisector and extends the selected end', () => {
    const s = new DrawingSession(square());
    const id = s.execute({ tool: 'bisect', refs: ['D', 'A', 'B'] });
    const e = s.extras.find((e) => e.id === id)!;
    const q = s.graph.lookup.get(e.b)!;
    expect(q.x - 20).toBeCloseTo(q.y - 20);
    expect(q.y).toBeGreaterThan(20);
    const more = s.execute({ tool: 'extend', refs: ['AB', 'B'] });
    expect(s.graph.lookup.get(s.extras.find((e) => e.id === more)!.b)!.x).toBe(250);
    expect(() => s.execute({ tool: 'extend', refs: ['BC', 'A'] })).toThrow();
  });
  it('retains circular arcs when selecting the two semicircles cut by a diameter', () => {
    const d = blankDiagram('円を直径で分ける');
    d.points = [
      { id: 'O', x: 100, y: 100 },
      { id: 'A', x: 50, y: 100 },
      { id: 'B', x: 150, y: 100 },
    ];
    d.circles = [{ center: 'O', radius: 50 }];
    const s = new DrawingSession(d);
    s.execute(join('A', 'B'));
    expect(s.graph.faces).toHaveLength(2);
    expect(new Set(s.graph.faces.map((f) => f.id)).size).toBe(2);
    const svg = diagramSvg(
      { ...d, regions: s.graph.faces },
      { selectable: s.graph.faces.map((f) => f.id) }
    );
    expect(svg).toContain(' A50 50');
    expect(s.graph.faces.every((f) => f.boundary?.some((p) => p.arc))).toBe(true);
  });
  it('checks radii against circle geometry and nodes a secant at both circle intersections', () => {
    const d = square();
    d.circles = [{ center: 'O', radius: 50 }];
    d.points.push({ id: 'R', x: 170, y: 100 });
    const s = new DrawingSession(d);
    s.execute({ tool: 'radius', refs: ['O', 'R'] });
    expect(() => s.execute({ tool: 'radius', refs: ['O', 'A'] })).toThrow();
    s.execute({ tool: 'parallel', refs: ['AB', 'O'] });
    expect(s.graph.points.some((p) => Math.hypot(p.x - 70, p.y - 100) < 1e-6)).toBe(true);
  });
  it('replays dependencies on deletion, keeps unrelated lines, and restores undo/redo', () => {
    const d = square();
    d.points.pop();
    const s = new DrawingSession(d);
    const ac = s.execute(join('A', 'C'));
    s.execute(join('B', 'D'));
    const intersect = s.graph.points.find((p) => p.id.startsWith('i:'))!.id;
    s.execute({ tool: 'parallel', refs: ['AB', intersect] });
    expect(s.count).toBe(3);
    expect(s.remove(ac)).toBe(true);
    expect(s.count).toBe(1);
    s.undo();
    expect(s.count).toBe(3);
    s.redo();
    expect(s.count).toBe(1);
    s.clear();
    expect(s.count).toBe(0);
    s.undo();
    expect(s.count).toBe(1);
    s.execute(join('A', 'C'));
    expect(s.canRedo).toBe(false);
  });
  it('supports selected derived regions and invisible edge hit targets without duplicating the model', () => {
    const d = square(),
      s = new DrawingSession(d);
    s.execute({ tool: 'diagonal', refs: ['A', 'C'] });
    const [face] = s.graph.faces,
      [part] = s.graph.pieces;
    const svg = diagramSvg(
      { ...d, points: s.graph.points, regions: [...d.regions, face] },
      {
        selected: [face.id],
        selectable: [face.id, part.id],
        interactionSegments: [part],
        entityLabels: { [part.id]: '辺の一部' },
      }
    );
    expect(svg).toContain('pointer-events="all"');
    expect(svg).toContain('辺の一部');
    expect(svg).toContain('aria-pressed="true"');
    expect(d.points).toHaveLength(5);
  });
  it('rejects incomplete coverage, including gaps and unrelated parallel lines', () => {
    const d = square(),
      graph = arrange(d, [], []);
    expect(covers(graph.lookup.get('A')!, graph.lookup.get('C')!, graph.sources, graph.lookup)).toBe(
      false
    );
    expect(covers(graph.lookup.get('A')!, graph.lookup.get('B')!, graph.sources, graph.lookup)).toBe(
      true
    );
  });
});
