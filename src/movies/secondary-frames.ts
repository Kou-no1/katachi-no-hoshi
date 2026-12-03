import { drawingPaint } from '../geometry/paints';
import type { SecondaryId } from './secondary';

/** Points use SVG coordinates. Angles of the constructed figures follow the coordinates
 * themselves; labels and intersection marks always follow the same point. */
type P = [number, number];
const ink = drawingPaint.ink,
  accent = drawingPaint.annotation,
  wash = drawingPaint.blueWash,
  paper = drawingPaint.paper;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const phase = (t: number, start: number, end: number) => clamp((t - start) / (end - start));
const rad = (a: number) => (a * Math.PI) / 180;
const round = (x: number) => Number(x.toFixed(3));
const xy = (a: P) => a.map(round).join(',');
const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const polar = (a: P, r: number, deg: number): P => [
  a[0] + r * Math.cos(rad(deg)),
  a[1] + r * Math.sin(rad(deg)),
];
const line = (a: P, b: P, color = ink, width = 2, dash = '') =>
  '<path d="M' +
  xy(a) +
  ' L' +
  xy(b) +
  '" fill="none" stroke="' +
  color +
  '" stroke-width="' +
  width +
  '"' +
  (dash ? ' stroke-dasharray="' + dash + '"' : '') +
  '/>';
const draw = (a: P, b: P, t: number) => (t > 0 ? line(a, lerp(a, b, t), accent, 3) : '');
const poly = (points: P[], fill = 'none', stroke = ink) =>
  '<polygon points="' +
  points.map(xy).join(' ') +
  '" fill="' +
  fill +
  '" stroke="' +
  stroke +
  '" stroke-width="2" stroke-linejoin="round"/>';
const label = (p: P, text: string, delta: P = [0, 0], size = 13) =>
  '<text x="' +
  round(p[0] + delta[0]) +
  '" y="' +
  round(p[1] + delta[1]) +
  '" font-family="sans-serif" font-weight="600" font-size="' +
  size +
  '" text-anchor="middle" dominant-baseline="middle" fill="' +
  ink +
  '" stroke="' +
  paper +
  '" stroke-width="2.5" paint-order="stroke">' +
  text +
  '</text>';
const point = (p: P, text: string, delta: P = [0, -11]) =>
  '<circle cx="' +
  round(p[0]) +
  '" cy="' +
  round(p[1]) +
  '" r="2.7" fill="' +
  ink +
  '"/>' +
  label(p, text, delta, 12);
const arc = (o: P, r: number, a: number, b: number, color = accent, width = 2) => {
  const diff = b - a;
  if (Math.abs(diff) < 0.001) return '';
  return (
    '<path d="M' +
    xy(polar(o, r, a)) +
    ' A' +
    r +
    ',' +
    r +
    ' 0 ' +
    (Math.abs(diff) > 180 ? 1 : 0) +
    ' ' +
    (diff > 0 ? 1 : 0) +
    ' ' +
    xy(polar(o, r, b)) +
    '" stroke="' +
    color +
    '" fill="none" stroke-width="' +
    width +
    '"/>'
  );
};
const circle = (o: P, r: number) =>
  '<circle cx="' +
  o[0] +
  '" cy="' +
  o[1] +
  '" r="' +
  r +
  '" fill="none" stroke="' +
  ink +
  '" stroke-width="2"/>';
function ticks(a: P, b: P, n: number) {
  const m = lerp(a, b, 0.5),
    l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    x = (b[0] - a[0]) / l,
    y = (b[1] - a[1]) / l;
  return Array.from({ length: n }, (_, i) => {
    const t = (i - (n - 1) / 2) * 4;
    return line([m[0] + x * t - y * 4, m[1] + y * t + x * 4], [m[0] + x * t + y * 4, m[1] + y * t - x * 4]);
  }).join('');
}
const right = (p: P, dx: number, dy: number) =>
  line([p[0] + dx, p[1]], [p[0] + dx, p[1] + dy]) + line([p[0] + dx, p[1] + dy], [p[0], p[1] + dy]);
const result = (t: number, s: string) => (t > 0.9 ? label([150, 207], s, [0, 0], 15) : '');
function parallel(t: number) {
  const a: P = [170, 62],
    b: P = [170 - 78 / Math.sqrt(3), 140],
    o = lerp(a, b, t);
  return (
    line([30, 62], [268, 62]) +
    line([30, 140], [268, 140]) +
    line(lerp(a, b, -0.36), lerp(a, b, 1.58)) +
    arc(a, 20, -60, 0) +
    label(a, '60°', [28, -13]) +
    arc(o, 16, -60, 0) +
    (t > 0.8 ? arc(a, 16, 120, 180) : '')
  );
}
function exterior(t: number) {
  const a: P = [42, 156],
    b: P = [194, 156],
    h = 152 / (1 + 1 / Math.sqrt(3)),
    c: P = [42 + h, 156 - h];
  return (
    poly([a, b, c]) +
    line(b, [276, 156]) +
    arc(a, 17, -45, 0) +
    arc(c, 17, 60, 135) +
    label(a, '45°', [32, -11]) +
    label(c, '75°', [-2, 29]) +
    draw(b, polar(b, 81, -45), t) +
    (t > 0.7 ? arc(b, 20, -45, 0) + arc(b, 28, -120, -45) : '') +
    result(t, '45° + 75° = 120°')
  );
}
function perpendicularBisector(t: number) {
  const a: P = [80, 108],
    b: P = [220, 108],
    r = 86,
    off = Math.sqrt(r * r - 70 * 70),
    hi: P = [150, 108 - off],
    lo: P = [150, 108 + off];
  const q = phase(t, 0, 0.4),
    s = phase(t, 0.22, 0.66);
  return (
    line(a, b) +
    arc(a, r, -50, -50 + 100 * q, ink) +
    arc(b, r, 130, 130 + 100 * s, ink) +
    draw([150, 32], [150, 180], phase(t, 0.62, 1)) +
    point(a, 'A', [-12, 10]) +
    point(b, 'B', [12, 10]) +
    (t > 0.6 ? point(hi, 'P', [12, -8]) + point(lo, 'Q', [12, 7]) : '') +
    (t > 0.95 ? right([150, 108], 8, -8) + ticks(a, [150, 108], 1) + ticks([150, 108], b, 1) : '')
  );
}
function angleBisector(t: number) {
  const o: P = [62, 164],
    a = polar(o, 92, 0),
    b = polar(o, 92, -60),
    half = 46,
    r = 65;
  const foot = lerp(a, b, 0.5),
    p = polar(foot, Math.sqrt(r * r - half * half), -30);
  return (
    line(o, polar(o, 184, 0)) +
    line(o, polar(o, 164, -60)) +
    arc(o, 92, -65, -65 + 70 * phase(t, 0, 0.26), ink) +
    arc(a, r, -112, -112 + 105 * phase(t, 0.22, 0.52), ink) +
    arc(b, r, -60, -60 + 98 * phase(t, 0.4, 0.72), ink) +
    draw(o, polar(o, 167, -30), phase(t, 0.7, 1)) +
    point(o, 'O', [-12, 6]) +
    point(a, 'A', [0, 12]) +
    point(b, 'B', [-13, -5]) +
    (t > 0.68 ? point(p, 'P', [13, -7]) : '') +
    (t > 0.95 ? arc(o, 21, -60, -30) + arc(o, 27, -30, 0) : '')
  );
}
function congruence(t: number) {
  const a: P = [44, 142],
    b: P = [116, 142],
    c = polar(a, 66, -66),
    d: P = [173, 142],
    e: P = [245, 142],
    f = polar(d, 66, -(29 + 37 * t));
  return (
    poly([a, b, c], wash) +
    poly([d, e, f]) +
    ticks(a, b, 1) +
    ticks(a, c, 2) +
    ticks(d, e, 1) +
    ticks(d, f, 2) +
    arc(a, 15, -66, 0) +
    arc(d, 15, -(29 + 37 * t), 0) +
    result(t, 'AB = DE, AC = DF, ∠A = ∠D') +
    point(a, 'A', [-5, 12]) +
    point(b, 'B', [7, 10]) +
    point(c, 'C', [0, -10]) +
    point(d, 'D', [-5, 12]) +
    point(e, 'E', [7, 10]) +
    point(f, 'F', [0, -10])
  );
}
function kite(t: number) {
  const a: P = [34, 108],
    c: P = [261, 108],
    b: P = [122, 38],
    d: P = [122, 178];
  return (
    poly([a, b, c, d]) +
    (t > 0.55 ? poly([a, b, c], wash) : '') +
    ticks(a, b, 1) +
    ticks(a, d, 1) +
    ticks(b, c, 2) +
    ticks(d, c, 2) +
    draw(a, c, t) +
    (t > 0.95 ? arc(a, 25, -38.5, 0) + arc(a, 25, 0, 38.5) : '') +
    point(a, 'A', [-13, 0]) +
    point(b, 'B') +
    point(c, 'C', [11, 0]) +
    point(d, 'D', [0, 12]) +
    result(t, '△ABC ≡ △ADC')
  );
}
function similar(t: number) {
  const o: P = [52, 155],
    b: P = [52, 119],
    c: P = [100, 155],
    grow = 1 + t;
  return (
    line(o, lerp(o, b, 2.8), ink, 1, '3 4') +
    line(o, lerp(o, c, 3.4), ink, 1, '3 4') +
    poly([o, lerp(o, b, grow), lerp(o, c, grow)], wash) +
    poly([o, b, c]) +
    right(o, 6, -6) +
    label(b, '3', [-13, 14]) +
    label(c, '4', [-17, 13]) +
    label(lerp(b, c, 0.5), '5', [2, -8]) +
    result(t, '3 : 6 = 4 : 8 = 5 : 10')
  );
}
function inscribed(t: number) {
  const o: P = [148, 102],
    r = 77,
    a = polar(o, r, 40),
    b = polar(o, r, 140),
    p = polar(o, r, 198 + t * 126);
  return (
    circle(o, r) +
    arc(o, r, 40, 140, accent, 4) +
    line(o, a) +
    line(o, b) +
    arc(o, 17, 40, 140) +
    label(o, '100°', [0, 32]) +
    line(a, p) +
    line(b, p) +
    point(a, 'A', [11, 6]) +
    point(b, 'B', [-12, 8]) +
    point(o, 'O', [10, -6]) +
    point(p, 'P', [0, -11]) +
    (t > 0.9 ? result(t, '100° ÷ 2 = 50°') : '')
  );
}
function pythagoras(t: number) {
  const a: P = [117, 109],
    b: P = [177, 109],
    c: P = [117, 64];
  return (
    poly([a, b, c], wash) +
    right(a, 6, -6) +
    poly([a, c, [72, 64], [72, 109]], t > 0.1 ? drawingPaint.blueWash : 'none') +
    poly([a, b, [177, 169], [117, 169]], t > 0.35 ? drawingPaint.blueWash : 'none') +
    poly([c, b, [222, 49], [162, 4]], t > 0.75 ? drawingPaint.ochreWash : 'none') +
    label([94, 85], t > 0.1 ? '9' : '3²') +
    label([147, 140], t > 0.35 ? '16' : '4²') +
    label([173, 57], t > 0.75 ? '25' : '?') +
    result(t, '3² + 4² = 5²')
  );
}
function purpose(t: number) {
  const a: P = [49, 65],
    b: P = [208, 41],
    c: P = [251, 148],
    d: P = [77, 164];
  return (
    poly([a, b, c, d]) +
    (t > 0.58 ? poly([a, b, c], wash) : '') +
    draw(a, c, t) +
    point(a, 'A') +
    point(b, 'B') +
    point(c, 'C', [12, 4]) +
    point(d, 'D', [-9, 10])
  );
}
function area(t: number, chapter: number) {
  const a: P = [56, 40],
    b: P = [160, 40],
    c: P = [160, 92],
    d: P = [212, 92],
    e: P = [212, 144],
    f: P = [56, 144];
  return (
    poly([a, b, c, d, e, f], wash) +
    line(b, [212, 40], ink, 1, '4 4') +
    line([212, 40], d, ink, 1, '4 4') +
    label([132, 158], '6') +
    label([41, 90], '4') +
    label([188, 58], '2 × 2') +
    (chapter < 5 ? draw(c, [160, 144], t) : draw(c, [56, 92], 1)) +
    (chapter >= 5
      ? label([150, 191], '4 × 2 + 6 × 2 = 20')
      : chapter === 4
        ? label([150, 191], '4 × 4 + 2 × 2 = 20')
        : '')
  );
}
function splitAngle(t: number) {
  const p: P = [204, 99],
    a = polar(p, 123, 215),
    b = polar(p, 128, 155);
  return (
    line([28, a[1]], [261, a[1]]) +
    line([28, b[1]], [261, b[1]]) +
    line(a, p) +
    line(b, p) +
    point(p, 'P', [12, -3]) +
    label(a, '35°', [35, 10]) +
    label(b, '25°', [32, -10]) +
    draw(p, [39, 99], t) +
    (t > 0.7 ? arc(p, 20, 155, 180) + arc(p, 28, 180, 215) : '') +
    result(t, '35° + 25° = 60°')
  );
}
function common(t: number) {
  const a: P = [44, 111],
    c: P = [251, 111],
    b: P = [183, 40],
    d: P = [113, 169];
  return (
    poly([a, b, c], wash) +
    poly([a, c, d]) +
    point(a, 'A', [-10, 0]) +
    point(c, 'C', [12, 0]) +
    point(b, 'B') +
    point(d, 'D', [0, 13]) +
    (t < 0.5 ? draw(a, c, t * 2) : line(a, c, accent, 3) + draw(c, a, (t - 0.5) * 2)) +
    result(t, 'AC = CA')
  );
}
function overlap(t: number) {
  const a: P = [44, 151],
    b: P = [89, 151],
    c: P = [211, 151],
    d: P = [256, 151],
    p: P = [150, 36];
  const mirror = (v: P): P => [150 + (v[0] - 150) * Math.cos(Math.PI * t), v[1]];
  return (
    line(a, d) +
    line(p, a) +
    line(p, b) +
    line(p, c) +
    line(p, d) +
    line(p, [150, 165], ink, 1, '3 3') +
    poly([p, mirror(a), mirror(c)], 'none', accent) +
    point(p, 'P') +
    point(a, 'A', [0, 14]) +
    point(b, 'B', [0, 14]) +
    point(c, 'C', [0, 14]) +
    point(d, 'D', [0, 14]) +
    result(t, 'P ↔ P,  A ↔ D,  C ↔ B')
  );
}
function isosceles(t: number) {
  const a: P = [55, 159],
    b: P = [245, 159],
    p: P = [150, 103 - 68 * t],
    m: P = [150, 159];
  return (
    line([150, 25], [150, 178], ink, 1, '4 3') +
    poly([p, a, b]) +
    ticks(p, a, 2) +
    ticks(p, b, 2) +
    ticks(a, m, 1) +
    ticks(b, m, 1) +
    right(m, 7, -7) +
    point(p, 'P', [14, 0]) +
    point(a, 'A', [0, 13]) +
    point(b, 'B', [0, 13]) +
    result(t, 'PA = PB')
  );
}
function parallelCut(t: number, mid: boolean) {
  const a: P = [89, 34],
    b: P = [46, 159],
    c: P = [262, 159],
    fraction = mid ? 0.5 : 2 / 3,
    d = lerp(a, b, fraction),
    e = lerp(a, c, fraction);
  return (
    poly([a, b, c]) +
    (t > 0.65 ? poly([a, d, e], wash) : '') +
    draw(d, e, t) +
    point(a, 'A') +
    point(b, 'B', [-6, 12]) +
    point(c, 'C', [5, 12]) +
    point(d, 'D', [-13, -3]) +
    (t > 0.65 ? point(e, 'E', [13, 0]) : '') +
    (mid
      ? ticks(a, d, 1) + ticks(d, b, 1) + ticks(a, e, 2) + ticks(e, c, 2)
      : label(lerp(a, d, 0.5), '4', [-11, 0]) + label(lerp(d, b, 0.5), '2', [-9, 0])) +
    label(lerp(b, c, 0.5), mid ? '8' : '9', [0, 13]) +
    result(t, mid ? 'DE = 8 ÷ 2 = 4' : 'DE = 9 × 2 / 3 = 6')
  );
}
function radii(t: number) {
  const o: P = [150, 104],
    r = 76,
    a = polar(o, r, 37),
    b = polar(o, r, 143),
    h = lerp(a, b, 0.5);
  return (
    circle(o, r) +
    line(a, b) +
    draw(o, a, phase(t, 0, 0.32)) +
    draw(o, b, phase(t, 0.22, 0.55)) +
    draw(o, h, phase(t, 0.55, 0.95)) +
    (t > 0.95 ? right(h, 6, -6) + ticks(a, h, 1) + ticks(b, h, 1) + point(h, 'H', [0, 12]) : '') +
    point(o, 'O', [0, -10]) +
    point(a, 'A', [10, 0]) +
    point(b, 'B', [-10, 0])
  );
}
function makeRight(t: number) {
  const a: P = [154, 41],
    d: P = [154, 149],
    b: P = [51, 149],
    c: P = [235, 149];
  return (
    poly([a, b, c]) +
    (t > 0.5 ? poly([a, d, c], wash) : '') +
    draw(a, d, t) +
    (t > 0.8 ? right(d, 9, -9) : '') +
    point(a, 'A') +
    point(b, 'B', [-5, 11]) +
    point(c, 'C', [6, 11]) +
    point(d, 'H', [0, 12]) +
    label(lerp(a, d, 0.5), '4', [-9, 0]) +
    label(lerp(d, c, 0.5), '3', [0, 13]) +
    result(t, 'AC² = 4² + 3² = 25')
  );
}
function solid(t: number) {
  // Parallel projection of the box. The unfolded right triangle is drawn to scale.
  const a: P = [20, 151],
    b: P = [91, 151],
    c: P = [121, 129],
    d: P = [50, 129];
  const top = (p: P): P => [p[0], p[1] - 90],
    g = top(c);
  const box =
    poly([a, b, c, d]) +
    poly([top(a), top(b), g, top(d)]) +
    [a, b, c, d].map((p) => line(p, top(p))).join('');
  const x: P = [172, 162],
    y: P = [217, 162],
    z: P = [217, 54];
  return (
    box +
    draw(a, c, phase(t, 0, 0.4)) +
    draw(c, g, phase(t, 0.32, 0.6)) +
    draw(a, g, phase(t, 0.52, 0.78)) +
    point(a, 'A', [-8, 8]) +
    point(c, 'C', [10, 5]) +
    point(g, 'G', [8, -6]) +
    label(lerp(a, b, 0.5), '4', [0, 12]) +
    label(lerp(b, c, 0.5), '3', [8, 7]) +
    label(lerp(c, g, 0.5), '12', [12, 0]) +
    (t > 0.69
      ? poly([x, y, z], wash) +
        right(y, -6, -6) +
        point(x, 'A', [-9, 8]) +
        point(y, 'C', [9, 7]) +
        point(z, 'G', [10, -3]) +
        label(lerp(x, y, 0.5), '5', [0, 12]) +
        label(lerp(y, z, 0.5), '12', [13, 0]) +
        label(lerp(x, z, 0.5), '13', [-12, -1])
      : '') +
    (t > 0.9 ? label([71, 200], '3² + 4² = 5²') + label([209, 200], '5² + 12² = 13²') : '')
  );
}
export function secondaryDrawing(id: SecondaryId, t: number, chapter: number): string {
  switch (id) {
    case 'parallel-angles':
      return parallel(t);
    case 'exterior-angle':
      return exterior(t);
    case 'bisect-segment':
      return perpendicularBisector(t);
    case 'bisect-angle':
      return angleBisector(t);
    case 'congruence-rules':
      return congruence(t);
    case 'prove-congruence':
      return kite(t);
    case 'similar-triangles':
      return similar(t);
    case 'inscribed-angle':
      return inscribed(t);
    case 'pythagorean':
      return pythagoras(t);
    case 'choose-auxiliary':
      return purpose(t);
    case 'aux-area':
      return area(t, chapter);
    case 'aux-angle':
      return splitAngle(t);
    case 'common-side':
      return common(t);
    case 'overlapping-triangles':
      return overlap(t);
    case 'make-isosceles':
      return isosceles(t);
    case 'parallel-similarity':
      return parallelCut(t, false);
    case 'use-midpoints':
      return parallelCut(t, true);
    case 'use-radii':
      return radii(t);
    case 'make-right-triangle':
      return makeRight(t);
    case 'solid-triangle':
      return solid(t);
  }
}
