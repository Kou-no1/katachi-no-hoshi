import type {
  Diagram,
  DiagramAngle,
  DiagramEdge,
  DiagramPoint,
  DiagramRegion,
} from '../geometry/diagram';

export type XY = { x: number; y: number };
export const EPS = 1e-7;
export const distance = (p: XY, q: XY) => Math.hypot(q.x - p.x, q.y - p.y);
export const sub = (p: XY, q: XY): XY => ({ x: p.x - q.x, y: p.y - q.y });
export const cross = (u: XY, v: XY) => u.x * v.y - u.y * v.x;
export const dot = (u: XY, v: XY) => u.x * v.x + u.y * v.y;
export const coord = (n: number) => String(Math.round(n * 1e6) / 1e6);
export const locationKey = (p: XY) => coord(p.x) + ',' + coord(p.y);
const pair = (a: string, b: string) => [a, b].sort().join('|');
export function position(a: XY, b: XY, p: XY) {
  const d = sub(b, a);
  return dot(sub(p, a), d) / dot(d, d);
}
export function onLine(a: XY, b: XY, p: XY) {
  return (
    distance(a, b) > EPS && Math.abs(cross(sub(b, a), sub(p, a))) <= EPS * Math.max(1, distance(a, b))
  );
}
export function onSegment(a: XY, b: XY, p: XY) {
  return onLine(a, b, p) && position(a, b, p) >= -EPS && position(a, b, p) <= 1 + EPS;
}
export function atFraction(a: XY, b: XY, t: number): XY {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
function crossing(a: XY, b: XY, c: XY, d: XY): XY[] {
  const u = sub(b, a),
    v = sub(d, c),
    det = cross(u, v);
  if (Math.abs(det) <= EPS * Math.max(1, distance(a, b) * distance(c, d))) return [];
  const t = cross(sub(c, a), v) / det,
    s = cross(sub(c, a), u) / det;
  return t >= -EPS && t <= 1 + EPS && s >= -EPS && s <= 1 + EPS ? [atFraction(a, b, t)] : [];
}
function circleHits(a: XY, b: XY, o: XY, radius: number) {
  const v = sub(b, a),
    rel = sub(a, o),
    mag = dot(v, v),
    proj = -dot(rel, v) / mag;
  const foot = atFraction(a, b, proj),
    remainder = radius ** 2 - distance(o, foot) ** 2;
  if (remainder < -EPS) return [];
  const offset = Math.sqrt(Math.max(0, remainder) / mag);
  return [proj - offset, proj + offset]
    .filter((t) => t >= -EPS && t <= 1 + EPS)
    .map((t) => atFraction(a, b, t));
}

/** Remove straight and out-and-back walks when tracing a bounded face. */
function corners(loop: string[], map: Map<string, DiagramPoint>) {
  const ids = [...loop];
  let changed = true;
  while (changed && ids.length > 2) {
    changed = false;
    for (let i = 0; i < ids.length; i++) {
      const a = map.get(ids[(i + ids.length - 1) % ids.length])!,
        b = map.get(ids[i])!,
        c = map.get(ids[(i + 1) % ids.length])!;
      if (a.id === b.id || a.id === c.id || onSegment(a, c, b)) {
        ids.splice(i, 1);
        changed = true;
        break;
      }
    }
  }
  return ids;
}
export function polygonArea(vertices: readonly XY[]) {
  return vertices.reduce((s, p, i) => s + cross(p, vertices[(i + 1) % vertices.length]), 0) / 2;
}
function canonicalCycle(ids: string[]) {
  const frames = ids.map((_, i) => [...ids.slice(i), ...ids.slice(0, i)].join('|'));
  return frames.sort()[0];
}
type Circle = NonNullable<Diagram['circles']>[number];

function circleCrossings(o: XY, r: number, p: XY, s: number): XY[] {
  const d = distance(o, p);
  if (d < EPS || d > r + s + EPS || d < Math.abs(r - s) - EPS) return [];
  const u = { x: (p.x - o.x) / d, y: (p.y - o.y) / d },
    along = (r * r - s * s + d * d) / (2 * d);
  const height = Math.sqrt(Math.max(0, r * r - along * along));
  return [-height, height].map((h) => ({
    x: o.x + along * u.x - h * u.y,
    y: o.y + along * u.y + h * u.x,
  }));
}

type ArcPiece = NonNullable<DiagramRegion['boundary']>[number];
interface HalfEdge extends ArcPiece {
  key: string;
  inverse: string;
  direction: number;
  signedArea2: number;
}
/** Curved faces use the same half-edge rule as straight ones. Distinct arcs sharing endpoints remain distinct. */
function facesWithArcs(
  circles: Circle[],
  lookup: Map<string, DiagramPoint>,
  points: DiagramPoint[],
  pieces: DiagramEdge[]
) {
  const outgoing = new Map<string, HalfEdge[]>();
  function insert(h: HalfEdge) {
    if (!outgoing.has(h.from)) outgoing.set(h.from, []);
    outgoing.get(h.from)!.push(h);
  }
  for (const e of pieces)
    for (const [a, b, sign] of [
      [e.a, e.b, '+'],
      [e.b, e.a, '-'],
    ]) {
      const p = lookup.get(a)!,
        q = lookup.get(b)!;
      insert({
        from: a,
        to: b,
        key: e.id + sign,
        inverse: e.id + (sign === '+' ? '-' : '+'),
        direction: Math.atan2(q.y - p.y, q.x - p.x),
        signedArea2: cross(p, q),
      });
    }
  let hasArcs = false;
  for (const c of circles) {
    const o = lookup.get(c.center)!;
    const theta = (p: XY) => Math.atan2(p.y - o.y, p.x - o.x);
    const stops = points
      .filter((p) => Math.abs(distance(o, p) - c.radius) < 1e-5)
      .sort((p, q) => theta(p) - theta(q));
    if (stops.length < 2) continue;
    hasArcs = true;
    for (let i = 0; i < stops.length; i++) {
      const a = stops[i],
        b = stops[(i + 1) % stops.length];
      const start = theta(a),
        end = theta(b),
        sweep = (end - start + 2 * Math.PI) % (2 * Math.PI);
      const key = 'arc:' + c.center + '@' + coord(c.radius) + '/' + a.id + '>' + b.id;
      const integral = c.radius * c.radius * sweep + o.x * (b.y - a.y) - o.y * (b.x - a.x);
      for (const forward of [true, false]) {
        const p = forward ? a : b,
          q = forward ? b : a,
          sign = forward ? 1 : -1;
        // A tiny secant disambiguates a circular arc and a straight tangent at a point of tangency.
        const direction = theta(p) + sign * (Math.PI / 2 + Math.min(sweep / 4, 1e-6));
        insert({
          from: p.id,
          to: q.id,
          key: key + (forward ? '+' : '-'),
          inverse: key + (forward ? '-' : '+'),
          direction: Math.atan2(Math.sin(direction), Math.cos(direction)),
          signedArea2: sign * integral,
          arc: { radius: c.radius, large: sweep > Math.PI, clockwise: forward },
        });
      }
    }
  }
  if (!hasArcs) return null;
  for (const edges of outgoing.values())
    edges.sort((a, b) => a.direction - b.direction || a.key.localeCompare(b.key));
  const seen = new Set<string>(),
    faces: DiagramRegion[] = [];
  for (const edges of outgoing.values())
    for (const start of edges) {
      if (seen.has(start.key)) continue;
      const loop: HalfEdge[] = [];
      let h = start;
      while (!seen.has(h.key)) {
        seen.add(h.key);
        loop.push(h);
        const options = outgoing.get(h.to)!;
        const back = options.findIndex((other) => other.key === h.inverse);
        h = options[(back + options.length - 1) % options.length];
      }
      if (loop.reduce((sum, p) => sum + p.signedArea2, 0) <= EPS) continue;
      const curved = loop.some((p) => p.arc);
      const ring = curved
        ? [...new Set(loop.map((h) => h.from))]
        : corners(
            loop.map((h) => h.from),
            lookup
          );
      if (!curved && ring.length < 3) continue;
      faces.push({
        id: 'face:' + canonicalCycle(curved ? loop.map((h) => h.key) : ring),
        points: ring,
        ...(curved ? { boundary: loop.map(({ from, to, arc }) => ({ from, to, arc })) } : {}),
        fill: 'blank',
        outline: false,
      });
    }
  return faces;
}

export interface Arrangement {
  points: DiagramPoint[];
  pieces: DiagramEdge[];
  angles: DiagramAngle[];
  faces: DiagramRegion[];
  sources: DiagramEdge[];
  lookup: Map<string, DiagramPoint>;
}
/** Node segments and trace bounded faces using cyclically ordered half-edges. The model is immutable. */
export function arrange(
  base: Diagram,
  addedPoints: DiagramPoint[],
  addedSegments: DiagramEdge[]
): Arrangement {
  const byId = new Map<string, DiagramPoint>(),
    positions = new Map<string, DiagramPoint>();
  function register(p: DiagramPoint) {
    const key = locationKey(p),
      found = positions.get(key) ?? p;
    positions.set(key, found);
    byId.set(p.id, found);
    return found;
  }
  [...base.points, ...addedPoints].forEach(register);
  const sources = [...base.edges, ...addedSegments];
  const lines = sources.map((e) => [byId.get(e.a)!, byId.get(e.b)!] as const);
  function hit(p: XY) {
    if (!positions.has(locationKey(p))) register({ ...p, id: 'i:' + locationKey(p), dot: true });
  }
  for (let i = 0; i < lines.length; i++) {
    const [a, b] = lines[i];
    for (let j = 0; j < i; j++) {
      const [c, d] = lines[j];
      crossing(a, b, c, d).forEach(hit);
    }
    for (const c of base.circles ?? []) circleHits(a, b, byId.get(c.center)!, c.radius).forEach(hit);
  }
  const circles = base.circles ?? [];
  for (let i = 0; i < circles.length; i++)
    for (let j = 0; j < i; j++) {
      const a = circles[i],
        b = circles[j];
      circleCrossings(byId.get(a.center)!, a.radius, byId.get(b.center)!, b.radius).forEach(hit);
    }
  const points = [...positions.values()];
  const pieces = new Map<string, DiagramEdge>();
  for (const [a, b] of lines) {
    const cut = points
      .filter((p) => onSegment(a, b, p))
      .sort((p, q) => position(a, b, p) - position(a, b, q));
    for (let i = 1; i < cut.length; i++) {
      const start = cut[i - 1],
        end = cut[i];
      const id = 'part:' + pair(start.id, end.id);
      pieces.set(id, { id, a: start.id, b: end.id });
    }
  }
  const neighbors = new Map<string, string[]>();
  for (const e of pieces.values()) {
    for (const [a, b] of [
      [e.a, e.b],
      [e.b, e.a],
    ]) {
      if (!neighbors.has(a)) neighbors.set(a, []);
      neighbors.get(a)!.push(b);
    }
  }
  const angles: DiagramAngle[] = [];
  for (const [id, around] of neighbors) {
    const p = byId.get(id)!;
    const bearing = (key: string) => Math.atan2(byId.get(key)!.y - p.y, byId.get(key)!.x - p.x);
    around.sort((a, b) => bearing(a) - bearing(b));
    for (let j = 0; j < around.length; j++)
      for (let i = 0; i < j; i++) {
        const from = around[i],
          to = around[j];
        if (onLine(p, byId.get(from)!, byId.get(to)!)) continue;
        angles.push({
          id: 'angle:' + id + ';' + pair(coord(bearing(from)), coord(bearing(to))),
          from,
          at: id,
          to,
          arcs: 0,
        });
      }
  }
  const visited = new Set<string>(),
    faces: DiagramRegion[] = [];
  for (const e of pieces.values())
    for (const [u, v] of [
      [e.a, e.b],
      [e.b, e.a],
    ]) {
      if (visited.has(u + '>' + v)) continue;
      let a = u,
        b = v;
      const boundary: string[] = [];
      while (!visited.has(a + '>' + b)) {
        visited.add(a + '>' + b);
        boundary.push(a);
        const around = neighbors.get(b)!;
        const next = around[(around.indexOf(a) + around.length - 1) % around.length];
        a = b;
        b = next;
      }
      const ring = corners(boundary, byId);
      if (ring.length >= 3 && polygonArea(ring.map((k) => byId.get(k)!)) > EPS) {
        faces.push({ id: 'face:' + canonicalCycle(ring), points: ring, fill: 'blank', outline: false });
      }
    }
  const segments = [...pieces.values()];
  return {
    points,
    pieces: segments,
    angles,
    faces: circles.length ? (facesWithArcs(circles, byId, points, segments) ?? faces) : faces,
    lookup: byId,
    sources,
  };
}

/** True when the entire requested segment is covered, even by consecutive pieces or a longer line. */
export function covers(a: XY, b: XY, segments: DiagramEdge[], nodes: Map<string, DiagramPoint>) {
  if (distance(a, b) < EPS) return false;
  const spans: [number, number][] = [];
  for (const e of segments) {
    const p = nodes.get(e.a),
      q = nodes.get(e.b);
    if (!p || !q || !onLine(a, b, p) || !onLine(a, b, q)) continue;
    const x = position(a, b, p),
      y = position(a, b, q);
    spans.push([Math.min(x, y), Math.max(x, y)]);
  }
  spans.sort((s, t) => s[0] - t[0]);
  let reach = 0;
  for (const [lo, hi] of spans) {
    if (lo > reach + EPS) break;
    reach = Math.max(reach, hi);
    if (reach >= 1 - EPS) return true;
  }
  return false;
}
