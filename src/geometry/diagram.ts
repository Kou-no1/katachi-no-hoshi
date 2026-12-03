import { drawingPaint } from './paints';
import type { Point } from './puzzle';

/** Coordinates are SVG units, with x rightwards and y downwards. Entities refer to stable IDs. */
export interface DiagramPoint extends Point {
  id: string;
  label?: string;
  labelOffset?: [number, number];
  dot?: boolean;
}
export interface DiagramEdge {
  id: string;
  a: string;
  b: string;
  dashed?: boolean;
  ticks?: 1 | 2 | 3;
  label?: string;
  labelOffset?: [number, number];
}
export interface DiagramAngle {
  id: string;
  from: string;
  at: string;
  to: string;
  /** Zero leaves the angle unmarked until it is selected or revealed. */
  arcs?: 0 | 1 | 2;
  right?: boolean;
}
export interface DiagramRegion {
  id: string;
  points: string[];
  /** Curvilinear faces retain their circular arcs instead of being approximated with chords. */
  boundary?: { from: string; to: string; arc?: { radius: number; large: boolean; clockwise: boolean } }[];
  fill?: 'paper' | 'figure' | 'green' | 'gold' | 'blank';
  outline?: boolean;
}
export interface Diagram {
  description: string;
  viewport?: [number, number, number, number];
  points: DiagramPoint[];
  edges: DiagramEdge[];
  angles: DiagramAngle[];
  regions: DiagramRegion[];
  circles?: { center: string; radius: number }[];
  labels?: { x: number; y: number; text: string }[];
}
export interface DrawOptions {
  selected?: readonly string[];
  highlighted?: readonly string[];
  selectable?: readonly string[];
  extraSegments?: readonly DiagramEdge[];
  /** Select a noded part of an edge without painting a second copy of the parent line. */
  interactionSegments?: readonly DiagramEdge[];
  /** Entity IDs stay stable while labels can use geometric names in the current language. */
  entityLabels?: Readonly<Record<string, string>>;
  grid?: boolean;
}
export const blankDiagram = (description: string): Diagram => ({
  description,
  points: [],
  edges: [],
  angles: [],
  regions: [],
  labels: [],
});
export const svgEscape = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!
  );
const colors = { paper: drawingPaint.paper, figure: drawingPaint.blueWash, green: '#c4dfcc', gold: drawingPaint.ochreWash, blank: 'none' };
const round = (value: number) => Number(value.toFixed(3));
export function diagramSvg(model: Diagram, options: DrawOptions = {}): string {
  const points = new Map(model.points.map((p) => [p.id, p]));
  const point = (id: string) => {
    const p = points.get(id);
    if (!p) throw Error('Unknown diagram point ' + id);
    return p;
  };
  const selected = new Set(options.selected),
    highlight = new Set(options.highlighted),
    allowed = new Set(options.selectable);
  const active = (id: string) => selected.has(id) || highlight.has(id);
  const ink = (id: string) => (active(id) ? drawingPaint.annotation : drawingPaint.ink);
  const group = (id: string, geometry: string, accessibleLabel?: string) => {
    const selectedAttrs = allowed.has(id)
      ? ' role="button" tabindex="0" aria-label="' +
        svgEscape(options.entityLabels?.[id] ?? accessibleLabel ?? id) +
        '" aria-pressed="' +
        selected.has(id) +
        '" data-choice="' +
        svgEscape(id) +
        '"'
      : ' pointer-events="none"';
    return '<g data-entity="' + svgEscape(id) + '"' + selectedAttrs + '>' + geometry + '</g>';
  };
  const label = (x: number, y: number, s: string) =>
    '<text x="' +
    round(x) +
    '" y="' +
    round(y) +
    '" text-anchor="middle" dominant-baseline="middle" fill="#20314e" stroke="#fffdf8" stroke-width="4" paint-order="stroke" font-family="sans-serif" font-size="16" font-weight="600">' +
    svgEscape(s) +
    '</text>';
  const line = (p: Point, q: Point, attrs: string) =>
    '<line x1="' +
    round(p.x) +
    '" y1="' +
    round(p.y) +
    '" x2="' +
    round(q.x) +
    '" y2="' +
    round(q.y) +
    '" ' +
    attrs +
    '/>';
  const shape: string[] = [];
  if (options.grid) {
    const gridStroke = `stroke="${drawingPaint.rule}" stroke-width="0.8"`;
    for (let x = 10; x < 420; x += 20)
      shape.push(line({ x, y: 0 }, { x, y: 270 }, gridStroke));
    for (let y = 15; y < 270; y += 20)
      shape.push(line({ x: 0, y }, { x: 420, y }, gridStroke));
  }
  for (const r of model.regions) {
    const coords = r.points
      .map((p) => point(p))
      .map((p) => round(p.x) + ',' + round(p.y))
      .join(' ');
    const stroke = r.outline === false ? 'none' : ink(r.id);
    const boundary = r.boundary;
    const outline = boundary?.length
      ? '<path d="M' + point(boundary[0].from).x + ' ' + point(boundary[0].from).y +
        boundary.map(piece => {
          const q = point(piece.to), arc = piece.arc;
          return (arc ? ' A' + round(arc.radius) + ' ' + round(arc.radius) + ' 0 ' +
            Number(arc.large) + ' ' + Number(arc.clockwise) : ' L') + ' ' + round(q.x) + ' ' + round(q.y);
        }).join('') + ' Z"'
      : '<polygon points="' + coords + '"';
    shape.push(
      group(
        r.id,
        outline +
          ' fill="' +
          (active(r.id) ? drawingPaint.orange : colors[r.fill ?? 'paper']) +
          '" stroke="' +
          stroke +
          '" stroke-width="' +
          (active(r.id) ? 5 : 2.4) +
          '"' + (allowed.has(r.id) ? ' pointer-events="all"' : '') + '/>'
      )
    );
  }
  for (const circle of model.circles ?? []) {
    const p = point(circle.center);
    shape.push(
      '<circle cx="' +
        round(p.x) +
        '" cy="' +
        round(p.y) +
        '" r="' +
        round(circle.radius) +
        '" fill="none" stroke="#20314e" stroke-width="2.8"/>'
    );
  }
  for (const e of [...model.edges, ...(options.extraSegments ?? [])]) {
    const p = point(e.a),
      q = point(e.b),
      length = Math.hypot(q.x - p.x, q.y - p.y);
    if (length < 1e-9) throw Error('A segment needs two distinct points');
    const x = (p.x + q.x) / 2,
      y = (p.y + q.y) / 2,
      dx = (q.x - p.x) / length,
      dy = (q.y - p.y) / length;
    const width = active(e.id) ? 5 : 2.5;
    let marks = line(
      p,
      q,
      'stroke="' +
        ink(e.id) +
        '" stroke-width="' +
        width +
        '"' +
        (e.dashed ? ' stroke-dasharray="7 5"' : '')
    );
    if (e.ticks)
      for (let n = 0; n < e.ticks; n++) {
        const t = 5 * (n - (e.ticks - 1) / 2),
          cx = x + t * dx,
          cy = y + t * dy;
        marks += line(
          { x: cx - 5 * dy, y: cy + 5 * dx },
          { x: cx + 5 * dy, y: cy - 5 * dx },
          'stroke="' + ink(e.id) + '" stroke-width="2.2"'
        );
      }
    if (e.label) marks += label(x + (e.labelOffset?.[0] ?? 0), y + (e.labelOffset?.[1] ?? -15), e.label);
    if (allowed.has(e.id)) marks += line(p, q, 'stroke="transparent" stroke-width="18"');
    shape.push(group(e.id, marks, e.id));
  }
  for (const e of options.interactionSegments ?? []) {
    if (!allowed.has(e.id)) continue;
    const a = point(e.a), b = point(e.b);
    const geometry = (active(e.id) ? line(a,b,'stroke="' + ink(e.id) + '" stroke-width="5"') : '') +
      line(a,b,'stroke="transparent" stroke-width="18"');
    shape.push(group(e.id,geometry));
  }
  for (const a of model.angles) {
    const o = point(a.at),
      p = point(a.from),
      q = point(a.to);
    const start = Math.atan2(p.y - o.y, p.x - o.x),
      end = Math.atan2(q.y - o.y, q.x - o.x);
    const delta = Math.atan2(Math.sin(end - start), Math.cos(end - start));
    const at = (angle: number, r: number) => ({
      x: o.x + r * Math.cos(angle),
      y: o.y + r * Math.sin(angle),
    });
    let marks = '';
    if (a.right) {
      const u = at(start, 11),
        v = at(end, 11),
        w = { x: u.x + v.x - o.x, y: u.y + v.y - o.y };
      marks =
        line(u, w, 'stroke="' + ink(a.id) + '" stroke-width="2"') +
        line(w, v, 'stroke="' + ink(a.id) + '" stroke-width="2"');
    } else {
      const arcCount = active(a.id) && a.arcs === 0 ? 1 : (a.arcs ?? 1);
      for (let i = 0; i < arcCount; i++) {
        const radius = 18 + 5 * i,
          u = at(start, radius),
          v = at(start + delta, radius);
        marks +=
          '<path d="M' +
          round(u.x) +
          ' ' +
          round(u.y) +
          ' A' +
          radius +
          ' ' +
          radius +
          ' 0 0 ' +
          (delta > 0 ? '1' : '0') +
          ' ' +
          round(v.x) +
          ' ' +
          round(v.y) +
          '" fill="none" stroke="' +
          ink(a.id) +
          '" stroke-width="' +
          (active(a.id) ? 4 : 2) +
          '"/>';
      }
    }
    if (allowed.has(a.id))
      marks += '<circle cx="' + round(o.x) + '" cy="' + round(o.y) + '" r="24" fill="transparent"/>';
    shape.push(group(a.id, marks, '角 ' + a.at));
  }
  for (const p of model.points) {
    if (!p.dot && !p.label && !allowed.has(p.id)) continue;
    const attrs = 'cx="' + round(p.x) + '" cy="' + round(p.y) + '"';
    let marks = allowed.has(p.id) ? '<circle ' + attrs + ' r="16" fill="transparent"/>' : '';
    if (active(p.id))
      marks += '<circle ' + attrs + ' r="9" fill="none" stroke="#a54d25" stroke-width="2"/>';
    if (p.dot !== false) marks += '<circle ' + attrs + ' r="3.7" fill="' + ink(p.id) + '"/>';
    if (p.label)
      marks += label(p.x + (p.labelOffset?.[0] ?? 0), p.y + (p.labelOffset?.[1] ?? -15), p.label);
    shape.push(group(p.id, marks, p.label));
  }
  for (const text of model.labels ?? []) shape.push(label(text.x, text.y, text.text));
  const view = (model.viewport ?? [0, 0, 420, 270]).map(round).join(' ');
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" class="el-diagram" viewBox="' +
    view +
    '" role="' +
    (allowed.size ? 'group' : 'img') +
    '" aria-label="' +
    svgEscape(model.description) +
    '">' +
    shape.join('') +
    '</svg>'
  );
}
