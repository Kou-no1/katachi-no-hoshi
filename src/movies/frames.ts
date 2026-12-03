import { drawingPaint } from '../geometry/paints';
import { SENIOR, isSeniorFilm } from './senior';
import { seniorDrawing } from './senior-frames';
import { SECONDARY,isSecondary } from './secondary';
import { secondaryDrawing } from './secondary-frames';
import { foundationDrawing } from './foundation-frames';
import { isFoundation } from './foundations';
import { sceneSvg } from '../lessons/scenes';
import { EXAMPLES } from '../lessons/catalog';
import type { MovieId } from './catalog';
import { chapterAt, chaptersFor, motionAt, SCRIPTS } from './timeline';

const ink = drawingPaint.ink,
  lavender = drawingPaint.lavender,
  ochre = drawingPaint.ochre,
  blue = drawingPaint.blue,
  paper = drawingPaint.paper;
const radians = (angle: number) => (angle * Math.PI) / 180;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const pos = (n: number) => Math.round(n * 1000) / 1000;
type Point = [number, number];
function polygon(points: Point[], fill = lavender, stroke = ink) {
  return (
    '<polygon points="' +
    points.map((p) => p.map(pos).join(',')).join(' ') +
    '" fill="' +
    fill +
    '" stroke="' +
    stroke +
    '" stroke-width="1.6" stroke-linejoin="round"/>'
  );
}
function segment(a: Point, b: Point, color = ink, dashed = false, width = 2) {
  return (
    '<line x1="' +
    pos(a[0]) +
    '" y1="' +
    pos(a[1]) +
    '" x2="' +
    pos(b[0]) +
    '" y2="' +
    pos(b[1]) +
    '" stroke="' +
    color +
    '" stroke-width="' +
    width +
    '"' +
    (dashed ? ' stroke-dasharray="4 3"' : '') +
    '/>'
  );
}
function dot(x: number, y: number, r = 3, fill = ink) {
  return (
    '<circle cx="' +
    pos(x) +
    '" cy="' +
    pos(y) +
    '" r="' +
    r +
    '" fill="' +
    fill +
    '" stroke="' +
    ink +
    '"/>'
  );
}
function label(x: number, y: number, value: string, size = 13) {
  return (
    '<text x="' +
    pos(x) +
    '" y="' +
    pos(y) +
    '" fill="' +
    ink +
    '" font-family="sans-serif" text-anchor="middle" dominant-baseline="middle" font-size="' +
    size +
    '">' +
    value +
    '</text>'
  );
}
function tile(x: number, y: number, size: number, fill: string) {
  return polygon(
    [
      [x, y],
      [x + size, y],
      [x + size, y + size],
      [x, y + size],
    ],
    fill
  );
}
const svg = (content: string, description: string) =>
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 225" role="img" aria-label="' +
  description +
  '">' +
  content +
  '</svg>';
const stageLabels = (a: string, b: string) => label(75, 190, a, 12) + label(224, 190, b, 12);
const around = (ox: number, oy: number, x: number, y: number, angle: number): Point => [
  ox + x * Math.cos(radians(angle)) - y * Math.sin(radians(angle)),
  oy + x * Math.sin(radians(angle)) + y * Math.cos(radians(angle)),
];

function areaPerimeter(t: number) {
  const size = 19;
  let markup = '';
  for (let i = 0; i < 6; i++) {
    const x = i % 3,
      y = Math.floor(i / 3);
    markup += tile(33 + x * size, 95 + y * size, size, y ? ochre : lavender);
    markup += tile(
      150 + x * size + (y ? 3 * size * t : 0),
      95 + y * size * (1 - t) + (y ? 18 * Math.sin(Math.PI * t) : 0),
      size,
      y ? ochre : lavender
    );
  }
  return markup + stageLabels('6 cm² · 10 cm', t === 1 ? '6 cm² · 14 cm' : '1 マス = 1 cm²');
}
function flags(t: number) {
  const flag = (x: number, flip: number, angle: number) =>
    '<g transform="translate(' +
    x +
    ' 102) rotate(' +
    angle +
    ') scale(' +
    flip +
    ' 1)">' +
    segment([0, 44], [0, -44]) +
    polygon([
      [0, -43],
      [43, -36],
      [30, -13],
      [0, -18],
    ]) +
    dot(10, -33, 3) +
    polygon(
      [
        [25, -32],
        [29, -26],
        [21, -26],
      ],
      ochre
    ) +
    '</g>';
  return (
    flag(75, 1, 180 * t) + flag(225, Math.cos(Math.PI * t), 0) + stageLabels('O で 180°', 'たてに おる')
  );
}
function triangles(t: number) {
  const s = 55,
    h = (Math.sqrt(3) * s) / 2;
  const iso: Point[] = [
    [30, 140],
    [61, 70],
    [92, 140],
  ];
  const eq: Point[] = [
    [185, 140],
    [185 + s / 2, 140 - h],
    [185 + s, 140],
  ];
  const mark = (a: Point, b: Point, pair = false) => {
    const x = (a[0] + b[0]) / 2,
      y = (a[1] + b[1]) / 2,
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      len = Math.hypot(dx, dy);
    return (pair ? [-2, 2] : [0])
      .map((offset) => {
        const cx = x + (offset * dx) / len,
          cy = y + (offset * dy) / len;
        return segment(
          [cx - (5 * dy) / len, cy + (5 * dx) / len],
          [cx + (5 * dy) / len, cy - (5 * dx) / len],
          ink,
          false,
          2
        );
      })
      .join('');
  };
  return (
    polygon(iso, blue) +
    polygon(eq, ochre) +
    mark(iso[0], iso[1]) +
    mark(iso[1], iso[2]) +
    eq.map((p, i) => (t > i / 3 ? mark(p, eq[(i + 1) % 3], true) : '')).join('') +
    stageLabels('にとうへん', 'せいさんかくけい')
  );
}
function circleLines(t: number) {
  return (
    '<circle cx="150" cy="104" r="68" fill="#e8eef4" stroke="' +
    ink +
    '" stroke-width="2"/>' +
    segment([82, 104], [150, 104], ink, false, 3) +
    segment([150, 104], [150 + t * 68, 104], drawingPaint.annotation, false, 3) +
    dot(150, 104) +
    dot(82, 104) +
    dot(218, 104) +
    label(150, 120, 'O') +
    label(72, 104, 'A') +
    label(230, 104, 'B') +
    label(114, 88, '3 cm') +
    (t > 0.7 ? label(185, 88, '3 cm') : '') +
    (t === 1 ? label(150, 191, 'AB = 6 cm') : '')
  );
}
function rectangle(t: number) {
  let cells = '';
  for (let i = 0; i < 12; i++) {
    const x = 85 + 32 * (i % 4),
      y = 51 + 32 * Math.floor(i / 4);
    cells += tile(x, y, 32, i < 4 + Math.floor(8 * t + 0.0001) ? (i % 2 ? lavender : blue) : paper);
  }
  return cells + label(149, 168, '4 cm') + label(56, 99, '3 cm') + label(150, 198, '1 マス = 1 cm²', 12);
}
function parallelogram(t: number) {
  const base = 120,
    height = 60,
    dx = 34,
    x = 50,
    y = 142;
  const cut: Point[] = [
    [x + dx, y - height],
    [x + dx, y],
    [x, y],
  ];
  return (
    polygon(
      [
        [x + dx, y - height],
        [x + dx + base, y - height],
        [x + base, y],
        [x + dx, y],
      ],
      lavender
    ) +
    polygon(
      cut.map(([a, b]) => [a + t * base, b]),
      ochre
    ) +
    segment([x + dx, y - height], [x + dx, y], ink, true) +
    label(x + dx + 67, 161, '6 cm') +
    label(x + dx + 24, y - height / 2, '3 cm')
  );
}
function trianglePair(t: number) {
  const a: Point = [54, 149],
    b: Point = [174, 149],
    c: Point = [94, 89];
  const pivot: Point = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2];
  const aroundPivot = (p: Point) => around(...pivot, p[0] - pivot[0], p[1] - pivot[1], -180 * t);
  return (
    polygon([a, b, c], lavender) +
    polygon([a, b, c].map(aroundPivot), t === 0 ? 'none' : ochre) +
    segment(c, [c[0], a[1]], ink, true) +
    label(114, 168, '6 cm') +
    label(106, 132, '3 cm', 11)
  );
}
function compound(t: number) {
  const a: Point = [17, 144],
    b: Point = [125, 144],
    c: Point = [96, 63],
    d: Point = [42, 63];
  const u: Point = [221, 76],
    v: Point = [275, 112],
    z: Point = [221, 148],
    q: Point = [167, 112];
  const draw = (f: Point, to: Point) =>
    segment(f, [f[0] + (to[0] - f[0]) * t, f[1] + (to[1] - f[1]) * t], ink, true);
  return (
    polygon([a, b, c, d]) +
    polygon([u, v, z, q], blue) +
    draw(a, c) +
    draw(u, z) +
    draw(q, v) +
    (t > 0.85
      ? polygon(
          [
            [167, 76],
            [275, 76],
            [275, 148],
            [167, 148],
          ],
          'none',
          '#74571f'
        )
      : '') +
    label(68, 51, '2 cm') +
    label(68, 158, '4 cm') +
    segment([d[0], d[1]], [d[0], a[1]], ink, true) +
    label(54, 110, '3', 12) +
    stageLabels('だいけい', 'ひしがた')
  );
}
function correspondence(t: number) {
  const from: Point = [65, 116],
    to: Point = [215, 111],
    shape: Point[] = [
      [-26, 27],
      [39, 27],
      [-14, -37],
    ];
  const marked = (ctr: Point, angle: number, fill: string, letters: string, marked: boolean) => {
    const points = shape.map(([x, y]) => around(...ctr, x, y, angle));
    return (
      polygon(points, fill) +
      points
        .map(([x, y], i) => {
          const dx = x - ctr[0],
            dy = y - ctr[1],
            n = Math.hypot(dx, dy);
          const stamp = i === 0 ? '●' : i === 1 ? '△' : '□';
          return (
            label(x + (9 * dx) / n, y + (10 * dy) / n, letters[i], 12) +
            (marked ? label(x - (9 * dx) / n, y - (9 * dy) / n, stamp, 8) : '')
          );
        })
        .join('')
    );
  };
  return (
    marked(from, 0, 'none', 'ABC', true) +
    marked(to, -55, blue, 'EFD', true) +
    (t < 0.97
      ? marked(
          [from[0] + t * (to[0] - from[0]), from[1] + t * (to[1] - from[1])],
          -55 * t,
          '#eec39888',
          'ABC',
          false
        )
      : '') +
    (t === 1 ? label(150, 185, 'A ↔ E     B ↔ F     C ↔ D') : '')
  );
}
function symmetry(t: number) {
  const left: Point[] = [
    [27, 135],
    [75, 61],
    [123, 135],
  ];
  const right: Point[] = [
    [172, 137],
    [196, 81],
    [278, 81],
    [254, 137],
  ];
  const s = around(225, 109, 172 - 225, 137 - 109, 180 * t);
  return (
    polygon(left, '#e8eef4') +
    segment([75, 42], [75, 156], ink, true) +
    dot(75 - 48 * Math.cos(t * Math.PI), 135, 4) +
    polygon(right, drawingPaint.blueWash) +
    dot(225, 109, 2) +
    label(227, 123, 'O') +
    dot(...s, 4) +
    stageLabels('おりめ', '180°')
  );
}
function scaling(t: number) {
  let cells = '';
  const size = 25;
  for (let y = 0; y < 2; y++)
    for (let x = 0; x < 4; x++) {
      if (x < 2 && y === 0) cells += tile(26 + x * size, 99, size, lavender);
    }
  const s = 1 + t;
  cells += polygon(
    [
      [154, 80],
      [154 + 50 * s, 80],
      [154 + 50 * s, 80 + 25 * s],
      [154, 80 + 25 * s],
    ],
    blue
  );
  for (let dx = 25; dx < 50 * s - 0.001; dx += 25)
    cells += segment([154 + dx, 80], [154 + dx, 80 + 25 * s], ink, true, 1);
  for (let dy = 25; dy < 25 * s - 0.001; dy += 25)
    cells += segment([154, 80 + dy], [154 + 50 * s, 80 + dy], ink, true, 1);
  return cells + stageLabels('2 cm²', t === 1 ? '8 cm²' : '');
}
function rearrangeCircle(t: number) {
  const n = 16,
    r = 50,
    a = Math.PI / n,
    half = r * Math.sin(a),
    h = r * Math.cos(a);
  const sector =
    '<path d="M0 0 L' +
    -half +
    ' ' +
    -h +
    ' A' +
    r +
    ' ' +
    r +
    ' 0 0 1 ' +
    half +
    ' ' +
    -h +
    ' Z" stroke="' +
    ink +
    '" stroke-width="1.1"/>';
  let shapes = '';
  for (let i = 0; i < n; i++) {
    const endX = 77 + i * half,
      endY = i % 2 ? 125 - h : 125;
    const startAngle = (i * 360) / n,
      endAngle = i % 2 ? 180 : 0;
    const delta = ((endAngle - startAngle + 540) % 360) - 180;
    shapes +=
      '<g fill="' +
      (i % 2 ? ochre : lavender) +
      '" transform="translate(' +
      (150 + (endX - 150) * t) +
      ' ' +
      (103 + (endY - 103) * t) +
      ') rotate(' +
      (startAngle + delta * t) +
      ')">' +
      sector +
      '</g>';
  }
  return (
    shapes +
    (t === 1 ? label(150, 181, '16 こ · へりは まだ なみがた', 12) : label(150, 181, 'r = はんけい', 12))
  );
}
function layers(t: number) {
  const levels = 1 + Math.floor(2 * t + 0.001);
  const project = (x: number, y: number, z: number): Point => [
    128 + 23 * x - 15 * z,
    124 + 9 * x + 9 * z - 22 * y,
  ];
  let blocks = '';
  for (let y = 0; y < levels; y++)
    for (let z = 0; z < 2; z++)
      for (let x = 0; x < 3; x++) {
        const a = project(x, y + 1, z),
          b = project(x + 1, y + 1, z),
          c = project(x + 1, y + 1, z + 1),
          d = project(x, y + 1, z + 1);
        blocks +=
          polygon([a, b, c, d], ochre) +
          polygon([b, project(x + 1, y, z), project(x + 1, y, z + 1), c], blue) +
          polygon([c, project(x + 1, y, z + 1), project(x, y, z + 1), d], lavender);
      }
  return blocks + label(150, 197, levels + ' だん · ' + 6 * levels + ' cm³');
}
export function movieDiagram(id: MovieId, seconds: number) {
  if (isSeniorFilm(id)) {
    const chapters = chaptersFor(SENIOR[id].duration), index = chapterAt(seconds, chapters);
    return svg(seniorDrawing(id, motionAt(seconds, chapters), index), SCRIPTS[id][index]);
  }
  if (isSecondary(id)) {
    const chapters = chaptersFor(SECONDARY[id].duration);
    const index = chapterAt(seconds, chapters);
    return svg(secondaryDrawing(id, motionAt(seconds, chapters), index), SCRIPTS[id][index]);
  }
  const t = motionAt(seconds),
    description = SCRIPTS[id][chapterAt(seconds)];
  if (isFoundation(id)) return svg(foundationDrawing(id, t), description);
  switch (id) {
    case 'right-hand':
      return sceneSvg({ kind: 'position', facing: 4, hand: 'right' }, t, false, description);
    case 'turn':
      return sceneSvg(
        { kind: 'turn', start: 0, turn: 270, triangle: false, compareShapes: false },
        t,
        false,
        description
      );
    case 'views': {
      const index = Math.min(2, Math.floor(3 * t)),
        current = clamp(t * 3 - index);
      return sceneSvg(
        { kind: 'view', heights: [1, 2, 1, 0], view: (['front', 'side', 'top'] as const)[index] },
        Math.min(1, current * 1.7),
        false,
        description
      );
    }
    case 'protractor':
      return sceneSvg(
        { kind: 'angle', degrees: 150, base: 0, clockwise: false, short: false, query: 'measure' },
        t,
        false,
        description
      );
    case 'lines':
      return sceneSvg(EXAMPLES.E10, t, false, description);
    case 'quadrilaterals':
      return sceneSvg(EXAMPLES.E08, t, false, description);
    case 'cube-net':
      return sceneSvg(EXAMPLES.E11, t, false, description);
    case 'flip':
      return svg(flags(t), description);
    case 'area-perimeter':
      return svg(areaPerimeter(t), description);
    case 'triangles':
      return svg(triangles(t), description);
    case 'radius':
      return svg(circleLines(t), description);
    case 'rectangle':
      return svg(rectangle(t), description);
    case 'parallelogram':
      return svg(parallelogram(t), description);
    case 'triangle-area':
      return svg(trianglePair(t), description);
    case 'trapezoid-rhombus':
      return svg(compound(t), description);
    case 'correspond':
      return svg(correspondence(t), description);
    case 'symmetries':
      return svg(symmetry(t), description);
    case 'scale':
      return svg(scaling(t), description);
    case 'circle-area':
      return svg(rearrangeCircle(t), description);
    case 'volume':
      return svg(layers(t), description);
  }
}
