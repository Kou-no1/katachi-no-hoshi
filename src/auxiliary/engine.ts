import type { Diagram, DiagramEdge, DiagramPoint } from '../geometry/diagram';
import {
  arrange,
  atFraction,
  covers,
  coord,
  distance,
  dot,
  EPS,
  locationKey,
  onSegment,
  sub,
  type XY,
} from './arrangement';
import type { AuxSolution } from './types';

export type Tool =
  | 'join'
  | 'point'
  | 'midpoint'
  | 'extend'
  | 'parallel'
  | 'perpendicular'
  | 'bisect'
  | 'diagonal'
  | 'radius';
export interface Construction {
  tool: Tool;
  refs: string[];
  fraction?: number;
}
export const TOOLS: Record<
  Tool,
  { label: string; needs: readonly ('point' | 'edge')[]; instruction: string }
> = {
  join: {
    label: '点を結ぶ',
    needs: ['point', 'point'],
    instruction: 'はじめの点、終わりの点の順にえらびます。',
  },
  point: {
    label: '辺に点を置く',
    needs: ['edge'],
    instruction: '辺の好きな場所を押します。下の一覧から辺と割合を指定しても置けます。',
  },
  midpoint: { label: '中点を作る', needs: ['edge'], instruction: '半分に分けたい辺をえらびます。' },
  extend: {
    label: '辺を延長',
    needs: ['edge', 'point'],
    instruction: '辺と、延長する側の端の点をえらびます。',
  },
  parallel: {
    label: '平行線',
    needs: ['edge', 'point'],
    instruction: '基準にする辺、つぎに線を通す点をえらびます。',
  },
  perpendicular: {
    label: '垂線',
    needs: ['edge', 'point'],
    instruction: '基準にする辺、つぎに垂線を通す点をえらびます。',
  },
  bisect: {
    label: '角を半分に',
    needs: ['point', 'point', 'point'],
    instruction: '角をつくる三つの点を、頂点が二番目になるようにえらびます。',
  },
  diagonal: {
    label: '対角線',
    needs: ['point', 'point'],
    instruction: '同じ多角形の、となり合わない二つの頂点をえらびます。',
  },
  radius: {
    label: '半径',
    needs: ['point', 'point'],
    instruction: '円の中心、つぎに円周上の点をえらびます。',
  },
};
interface Layer {
  points: DiagramPoint[];
  segments: DiagramEdge[];
}
function blank(): Layer {
  return { points: [], segments: [] };
}
function clip(o: XY, dir: XY, box: [number, number, number, number]) {
  let min = -Infinity,
    max = Infinity;
  const [x, y, w, h] = box;
  for (const [value, delta, lo, hi] of [
    [o.x, dir.x, x, x + w],
    [o.y, dir.y, y, y + h],
  ]) {
    if (Math.abs(delta) < EPS) {
      if (value < lo - EPS || value > hi + EPS) return null;
      continue;
    }
    const a = (lo - value) / delta,
      b = (hi - value) / delta;
    min = Math.max(min, Math.min(a, b));
    max = Math.min(max, Math.max(a, b));
  }
  if (max - min < EPS || !Number.isFinite(max - min)) return null;
  return [min, max].map((t) => ({ x: o.x + t * dir.x, y: o.y + t * dir.y }));
}

function apply(base: Diagram, layer: Layer, command: Construction) {
  const graph = arrange(base, layer.points, layer.segments);
  const refs = command.refs,
    mode = command.tool;
  if (refs.length !== TOOLS[mode].needs.length) throw Error('必要な点や辺をえらんでください。');
  const node = (id: string) => {
    const p = graph.lookup.get(id);
    if (!p) throw Error('この点は図にありません。');
    return p;
  };
  const edge = (id: string) => {
    const e = [...graph.sources, ...graph.pieces].find((v) => v.id === id);
    if (!e) throw Error('この辺は図にありません。');
    return e;
  };
  const newPoint = (p: XY) => {
    const known =
      graph.points.find((v) => distance(v, p) < 1e-6) ?? layer.points.find((v) => distance(v, p) < 1e-6);
    const newId = known?.id ?? 'p:' + locationKey(p);
    if (!base.points.some((n) => n.id === newId) && !layer.points.some((n) => n.id === newId))
      layer.points.push({ ...(known ?? p), id: newId, dot: true });
    return newId;
  };
  const add = (a: XY, b: XY) => {
    if (distance(a, b) < EPS) throw Error('ちがう場所にある点をえらんでください。');
    if (covers(a, b, graph.sources, graph.lookup)) throw Error('ここにはすでに線があります。');
    const start = newPoint(a),
      end = newPoint(b);
    const id = 'aux:' + [locationKey(a), locationKey(b)].sort().join('|');
    layer.segments.push({ id, a: start, b: end, dashed: true });
    return id;
  };
  const bounds = base.viewport ?? [0, 0, 420, 270];
  if (mode === 'join' || mode === 'radius' || mode === 'diagonal') {
    const a = node(refs[0]),
      b = node(refs[1]);
    if (
      mode === 'radius' &&
      !(base.circles ?? []).some(
        (c) => distance(node(c.center), a) < EPS && Math.abs(distance(a, b) - c.radius) < 1e-5
      )
    )
      throw Error('円の中心と、その円のまわりの点をえらんでください。');
    if (
      mode === 'diagonal' &&
      ![...base.regions, ...graph.faces].some((r) => {
        const i = r.points.indexOf(a.id),
          j = r.points.indexOf(b.id),
          n = r.points.length;
        return i >= 0 && j >= 0 && Math.abs(i - j) > 1 && Math.abs(i - j) < n - 1;
      })
    )
      throw Error('同じ多角形のとなり合わない頂点をえらんでください。');
    return add(a, b);
  }
  if (mode === 'bisect') {
    const a = node(refs[0]),
      o = node(refs[1]),
      b = node(refs[2]);
    const u = sub(a, o),
      v = sub(b, o),
      l = distance(a, o),
      m = distance(b, o);
    if (l < EPS || m < EPS || Math.abs(u.x * v.y - u.y * v.x) < EPS * l * m)
      throw Error('角をつくる三つの点をえらんでください。');
    const dir = { x: u.x / l + v.x / m, y: u.y / l + v.y / m };
    const ends = clip(o, dir, bounds);
    if (!ends) throw Error('この角には線を引けません。');
    return add(o, ends[1]);
  }
  const e = edge(refs[0]),
    a = node(e.a),
    b = node(e.b);
  if (mode === 'point' || mode === 'midpoint') {
    const fraction = mode === 'midpoint' ? 0.5 : command.fraction;
    if (fraction == null || !Number.isFinite(fraction) || fraction <= 0 || fraction >= 1)
      throw Error('辺の端の間を指定してください。');
    const p = atFraction(a, b, fraction);
    if (graph.points.some((q) => distance(p, q) < 1e-6)) throw Error('ここにはすでに点があります。');
    return newPoint(p);
  }
  const p = node(refs[1]);
  let dir = sub(b, a);
  if (mode === 'extend') {
    if (p.id !== a.id && p.id !== b.id) throw Error('えらんだ辺の端をえらんでください。');
    dir = sub(p, p.id === a.id ? b : a);
  }
  if (mode === 'perpendicular') dir = { x: -dir.y, y: dir.x };
  if (mode === 'parallel' && onSegment(a, b, p)) throw Error('基準の辺の外にある点をえらんでください。');
  const ends = clip(p, dir, bounds);
  if (!ends) throw Error('線が図の外にあります。');
  return mode === 'extend' ? add(p, ends[1]) : add(ends[0], ends[1]);
}

export class DrawingSession {
  private commands: Construction[] = [];
  private previous: Construction[][] = [];
  private next: Construction[][] = [];
  private layer: Layer = blank();
  private marks: string[] = [];
  graph: ReturnType<typeof arrange>;
  constructor(readonly diagram: Diagram) {
    this.graph = arrange(diagram, [], []);
  }
  get extras() {
    return this.layer.segments;
  }
  get canUndo() {
    return this.previous.length > 0;
  }
  get canRedo() {
    return this.next.length > 0;
  }
  get count() {
    return this.commands.length;
  }
  snapshot(): Construction[] {
    return this.commands.map(command => ({ ...command, refs: [...command.refs] }));
  }
  restore(commands: Construction[]) {
    this.replay(commands);
  }
  /** Replaying constructions also drops children of a removed intersection or line. */
  private replay(commands: Construction[]) {
    const layer = blank(),
      kept: Construction[] = [],
      marks: string[] = [];
    for (const cmd of commands) {
      try {
        marks.push(apply(this.diagram, layer, cmd));
        kept.push(cmd);
      } catch {
        /* The required construction was removed. */
      }
    }
    this.layer = layer;
    this.commands = kept;
    this.marks = marks;
    this.graph = arrange(this.diagram, layer.points, layer.segments);
  }
  execute(command: Construction) {
    if (this.commands.length >= 64) throw Error('線が多くなりました。使わない線を消してみましょう。');
    const nextLayer = { points: [...this.layer.points], segments: [...this.layer.segments] };
    const mark = apply(this.diagram, nextLayer, command);
    this.previous.push(this.commands);
    this.next = [];
    this.layer = nextLayer;
    this.commands = [...this.commands, { ...command, refs: [...command.refs] }];
    this.marks = [...this.marks, mark];
    this.graph = arrange(this.diagram, this.layer.points, this.layer.segments);
    return mark;
  }
  remove(id: string) {
    const i = this.marks.indexOf(id);
    if (i < 0) return false;
    this.previous.push(this.commands);
    this.next = [];
    this.replay(this.commands.filter((_, j) => i !== j));
    return true;
  }
  clear() {
    if (!this.count) return;
    this.previous.push(this.commands);
    this.next = [];
    this.replay([]);
  }
  undo() {
    const prev = this.previous.pop();
    if (prev) {
      this.next.push(this.commands);
      this.replay(prev);
    }
  }
  redo() {
    const next = this.next.pop();
    if (next) {
      this.previous.push(this.commands);
      this.replay(next);
    }
  }
  solutions(options: AuxSolution[]) {
    const named = options.filter(
      (solution) =>
        solution.segments.length &&
        solution.segments.every(([a, b]) => {
          const p = this.graph.lookup.get(a),
            q = this.graph.lookup.get(b);
          return !!p && !!q && covers(p, q, this.extras, this.graph.lookup);
        })
    );
    if (named.length) return named;
    return options.filter(({ heightBetween }) => {
      if (!heightBetween) return false;
      const [[a, b], [c, d]] = heightBetween.map((pair) => pair.map((id) => this.graph.lookup.get(id)!));
      const base = sub(b, a);
      const lower = this.graph.points.filter((p) => onSegment(a, b, p));
      const upper = this.graph.points.filter((p) => onSegment(c, d, p));
      return lower.some((p) =>
        upper.some((q) => {
          const perpendicular = Math.abs(dot(base, sub(q, p))) <= EPS * distance(a, b) * distance(p, q);
          return perpendicular && covers(p, q, this.extras, this.graph.lookup);
        })
      );
    });
  }
  /** Human-facing names never serve as proof premises. New IDs remain coordinate-derived. */
  pointLabel(id: string) {
    const p = this.graph.lookup.get(id);
    if (!p) return id;
    if (p.label) return p.label;
    if (this.diagram.points.some((v) => v.id === id) && /^[A-Za-z][A-Za-z0-9]{0,4}$/.test(id)) return id;
    const extra = this.graph.points
      .filter((q) => !this.diagram.points.some((n) => n.id === q.id))
      .sort((a, b) => a.x - b.x || a.y - b.y);
    const index = extra.findIndex((q) => q.id === id);
    return index >= 0 ? 'P' + String(index + 1) : '(' + coord(p.x) + ',' + coord(p.y) + ')';
  }
}
