import { BUILDINGS } from '../geometry/blocks';
import { drawingPaint as paint } from '../geometry/paints';
import { rotatePoint } from '../geometry/puzzle';
import { cubeSection, sectionCoordinates, type Point2, type Point3 } from '../geometry/solids';
import { reflectPoint, scalePolygon } from '../geometry/transform';
import { SILHOUETTES } from '../hirosa/catalog';

export const previewKinds = [
  'rotate',
  'mirror',
  'angle',
  'perpendicular',
  'tiles',
  'net',
  'blocks',
  'split',
  'congruent',
  'similar',
  'section',
  'vector',
  'pattern',
  'length',
] as const;
export type PreviewKind = (typeof previewKinds)[number];

const { ink, blue, ochre, orange, lavender, blueWash, ochreWash, paper, annotation, muted } = paint;
const blueInk = '#295f91';
const goldInk = '#806128';
const rad = (degrees: number) => (degrees * Math.PI) / 180;
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const fmt = (value: number) => String(Math.round(value * 100) / 100);
const xy = (p: Point2) => p.map(fmt).join(',');
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const coordinates = (x: number, y: number): Point2 => [x, y];
const point = ([x, y]: Point2) => ({ x, y });

function polygon(points: readonly Point2[], fill: string, edge = ink, extra = '') {
  return `<polygon points="${points.map(xy).join(' ')}" fill="${fill}" stroke="${edge}" ${extra}/>`;
}
function path(d: string, stroke: string, width = 2, extra = '') {
  return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
}
function line(a: Point2, b: Point2, stroke: string, width = 2, extra = '') {
  return path('M' + xy(a) + 'L' + xy(b), stroke, width, extra);
}
function dot(p: Point2, radius = 3, fill = ink) {
  return `<circle cx="${fmt(p[0])}" cy="${fmt(p[1])}" r="${radius}" fill="${fill}"/>`;
}
const ghost = (points: readonly Point2[]) =>
  polygon(points, 'none', muted, 'stroke-width="1.5" stroke-dasharray="4 5"');
function arrow(a: Point2, b: Point2, color: string, width = 3) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    distance = Math.hypot(dx, dy);
  if (distance < 1) return '';
  const u = dx / distance,
    v = dy / distance,
    h = Math.min(9, distance * 0.45);
  const base: Point2 = [b[0] - h * u, b[1] - h * v];
  return (
    line(a, base, color, width) +
    polygon(
      [
        b,
        [base[0] - v * h * 0.42, base[1] + u * h * 0.42],
        [base[0] + v * h * 0.42, base[1] - u * h * 0.42],
      ],
      color,
      color,
      'stroke-width="1"'
    )
  );
}
function grid(left: number, top: number, cols: number, rows: number, step: number) {
  let d = '';
  for (let x = 0; x <= cols; x++) d += `M${left + x * step} ${top}v${rows * step}`;
  for (let y = 0; y <= rows; y++) d += `M${left} ${top + y * step}h${cols * step}`;
  return path(d, ink, 0.8, 'opacity=".14"');
}

function rotate(t: number) {
  const center: Point2 = [117, 117];
  const shape: Point2[] = [
    [0, 0],
    [-72, -8],
    [-68, -57],
    [-45, -53],
    [-47, -28],
    [0, -20],
  ];
  const pose = (angle: number) =>
    shape.map((p) => {
      const rotated = rotatePoint(point(p), angle);
      return coordinates(center[0] + rotated.x, center[1] + rotated.y);
    });
  const arcPoint = (a: number, radius: number): Point2 => [
    center[0] + radius * Math.cos(rad(a)),
    center[1] + radius * Math.sin(rad(a)),
  ];
  const from = 217,
    to = 296,
    tip = arcPoint(to, 97);
  return (
    ghost(pose(0)) +
    ghost(pose(90)) +
    path(`M${xy(arcPoint(from, 97))}A97 97 0 0 1 ${xy(arcPoint(to - 3, 97))}`, goldInk) +
    arrow(arcPoint(to - 7, 97), tip, goldInk, 2) +
    polygon(pose(90 * t), blue, ink, 'stroke-width="2.4"') +
    dot(center, 6.2, paper) +
    dot(center, 3.5, ink)
  );
}
function mirror(t: number) {
  const axis = 120;
  const left: Point2[] = [
    [39, 110],
    [39, 70],
    [67, 43],
    [90, 66],
    [90, 110],
  ];
  const reflect = (p: Point2, pTime: number): Point2 => {
    const reflected = reflectPoint(point(p), axis);
    return [lerp(p[0], reflected.x, pTime), p[1]];
  };
  // Orthographic horizontal coordinates of a paper flap rotating about the vertical mirror.
  const turned = (1 - Math.cos(Math.PI * t)) / 2;
  const leftWindow: Point2[] = [
    [48, 91],
    [48, 74],
    [60, 74],
    [60, 91],
  ];
  const image = left.map((p) => reflect(p, turned));
  return (
    line([22, 111], [218, 111], paint.rule, 1) +
    polygon(left, blue) +
    polygon(leftWindow, paper, ink, 'stroke-width="1.5"') +
    ghost(left.map((p) => reflect(p, 1))) +
    polygon(image, ochre, ink, 'stroke-width="2.2"') +
    polygon(
      leftWindow.map((p) => reflect(p, turned)),
      paper,
      ink,
      'stroke-width="1.5"'
    ) +
    line([axis, 23], [axis, 132], blueInk, 2, 'stroke-dasharray="7 4"') +
    dot([axis, 22], 2.7, blueInk)
  );
}
function angle(t: number) {
  const cx = 112,
    cy = 119,
    radius = 87;
  const on = (a: number, r: number): Point2 => [cx + Math.cos(rad(a)) * r, cy - Math.sin(rad(a)) * r];
  const deg = Math.round(30 + 90 * t);
  let ticks = '';
  for (let a = 0; a <= 180; a += 10)
    ticks += line(on(a, radius), on(a, radius - (a % 30 ? 5 : 10)), muted, a % 30 ? 1 : 1.5);
  const rim = `M${cx - radius} ${cy}A${radius} ${radius} 0 0 1 ${cx + radius} ${cy}Z`;
  return (
    `<path d="${rim}" fill="${paper}" stroke="${muted}" stroke-width="1.5"/>` +
    ticks +
    `<path d="M${cx} ${cy}h35A35 35 0 0 0 ${xy(on(deg, 35))}Z" fill="${ochre}" stroke="${goldInk}" stroke-width="1.5"/>` +
    line([cx, cy], on(0, radius + 9), ink, 3.2) +
    line([cx, cy], on(deg, radius + 9), blueInk, 4) +
    dot([cx, cy], 4, ink) +
    `<text x="203" y="33" text-anchor="end" fill="${ink}" font-family="system-ui,sans-serif" font-size="20" font-weight="650">${deg}°</text>`
  );
}
function perpendicular(t: number) {
  const y = lerp(117, 23, t);
  const rails = [57, 92]
    .map((h) => line([41, h], [200, h], blueInk, 3) + path(`M165 ${h - 4}l6 4-6 4`, blueInk, 2))
    .join('');
  const crossings = [57, 92]
    .filter((h) => y <= h - 10)
    .map((h) => path(`M115 ${h - 11}h11v11`, annotation, 2))
    .join('');
  return (
    '<g transform="rotate(-12 120 77)">' +
    rails +
    line([115, 117], [115, 23], muted, 1.5, 'stroke-dasharray="3 4"') +
    line([115, 117], [115, y], ink, 3.2) +
    crossings +
    dot([115, y], 4, orange) +
    '</g>'
  );
}
const bird = SILHOUETTES.find((picture) => picture.id === 'kotori')!;
function tiles(t: number) {
  const x = 64,
    y = 24,
    side = 35;
  const at = (col: number, row: number): Point2 => [x + side * col, y + side * row];
  const rect = ([cx, cy]: Point2, n: number, fill: string, edge: string) =>
    `<rect x="${fmt(cx)}" y="${fmt(cy)}" width="${n * side}" height="${n * side}" fill="${fill}" stroke="${edge}" stroke-width="2"/>`;
  const target = bird.rows
    .flatMap((row, r) =>
      [...row].map((cell, c) => (cell === '#' ? rect(at(c, r), 1, paper, muted) : ''))
    )
    .join('');
  const pieces = [
    { col: 1, row: 0, size: 2, from: [30, -14], fill: ochre },
    { col: 0, row: 1, size: 1, from: [-42, -6], fill: blue },
    { col: 1, row: 2, size: 1, from: [45, 8], fill: orange },
  ];
  return (
    target +
    pieces
      .map((piece, index) => {
        const remaining = 1 - clamp(3 * t - index);
        const [px, py] = at(piece.col, piece.row);
        const dx = piece.from[0] * remaining,
          dy = piece.from[1] * remaining;
        let shape = rect([px + dx, py + dy], piece.size, piece.fill, ink);
        if (piece.size === 2) {
          // Keep the four unit squares countable without breaking the 2 × 2 piece apart.
          shape += line(
            [px + dx + side, py + dy + 2],
            [px + dx + side, py + dy + 2 * side - 2],
            goldInk,
            1,
            'stroke-dasharray="2 3"'
          );
          shape += line(
            [px + dx + 2, py + dy + side],
            [px + dx + 2 * side - 2, py + dy + side],
            goldInk,
            1,
            'stroke-dasharray="2 3"'
          );
          for (const [r, c] of bird.eye) {
            const [ex, ey] = at(c + 0.51, r + 0.48);
            shape += dot([ex + dx, ey + dy], 6) + dot([ex + dx - 1.8, ey + dy - 2], 1.7, paper);
          }
        }
        return shape;
      })
      .join('')
  );
}

// Camera looks toward the origin; z measures height. Depth orders opaque faces back to front.
function camera(yaw: number, elevation: number) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    ce = Math.cos(elevation),
    se = Math.sin(elevation);
  return ([x, y, z]: Point3): Point3 => [
    c * x + s * y,
    se * (s * x - c * y) - ce * z,
    ce * (s * x - c * y) + se * z,
  ];
}
function fit(points: readonly Point3[], center: Point2, width: number, height: number) {
  const xx = points.map((p) => p[0]),
    yy = points.map((p) => p[1]);
  const minX = Math.min(...xx),
    maxX = Math.max(...xx),
    minY = Math.min(...yy),
    maxY = Math.max(...yy);
  const s = Math.min(width / (maxX - minX || 1), height / (maxY - minY || 1));
  return ([x, y]: Point3): Point2 => [
    center[0] + (x - (minX + maxX) / 2) * s,
    center[1] + (y - (minY + maxY) / 2) * s,
  ];
}
type Face = { id: number; fill: string; vertices: Point3[] };
function solid(
  faces: Face[],
  view: (p: Point3) => Point3,
  center: Point2,
  width: number,
  height: number
) {
  const projected = faces.map((f) => ({ ...f, vertices: f.vertices.map(view) }));
  const map = fit(
    projected.flatMap((f) => f.vertices),
    center,
    width,
    height
  );
  return projected
    .sort((a, b) => a.vertices.reduce((n, p, i) => n + p[2] - b.vertices[i][2], 0))
    .map((f) => polygon(f.vertices.map(map), f.fill, ink, `stroke-width="1.8" data-face="${f.id}"`))
    .join('');
}
function net(t: number) {
  // The same six hinges as BOX_FACES: four around the base, and a lid that inherits
  // the northern side's rotation. The back of the lid therefore turns through 2a.
  const a = (t * Math.PI) / 2,
    c = Math.cos(a),
    s = Math.sin(a);
  const corners: Point2[] = [
    [-0.5, -0.5],
    [0.5, -0.5],
    [0.5, 0.5],
    [-0.5, 0.5],
  ];
  const faces = [
    { fill: paper, at: (x: number, y: number): Point3 => [x, y, 0] },
    { fill: ochre, at: (x: number, y: number): Point3 => [0.5 + c * (x + 0.5), y, s * (x + 0.5)] },
    { fill: blue, at: (x: number, y: number): Point3 => [-0.5 + c * (x - 0.5), y, s * (0.5 - x)] },
    { fill: lavender, at: (x: number, y: number): Point3 => [x, 0.5 + c * (y + 0.5), s * (y + 0.5)] },
    { fill: blue, at: (x: number, y: number): Point3 => [x, -0.5 + c * (y - 0.5), s * (0.5 - y)] },
    {
      fill: ochreWash,
      at: (x: number, y: number): Point3 => [
        x,
        0.5 + c + Math.cos(2 * a) * (y + 0.5),
        s + Math.sin(2 * a) * (y + 0.5),
      ],
    },
  ].map((face, i) => ({ id: i + 1, fill: face.fill, vertices: corners.map(([x, y]) => face.at(x, y)) }));
  const key = [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, -1],
    [0, 1],
    [0, -2],
  ]
    .map(
      ([x, y], i) =>
        `<rect x="${38 + 15 * x}" y="${80 + 15 * y}" width="15" height="15" fill="${faces[i].fill}" stroke="${muted}" stroke-width="1.2"/>`
    )
    .join('');
  return (
    key +
    arrow([74, 80], [91, 80], muted, 1.7) +
    solid(faces, camera(0.67 * t, lerp(Math.PI / 2, 0.52, t)), [158, 77], 113, 120)
  );
}
function blocks(t: number) {
  const cubes = BUILDINGS[1].blocks;
  const occupied = new Set(cubes.map((b) => [b.x, b.y, b.z].join(',')));
  const faces: Face[] = [];
  for (const { x, y, z } of cubes) {
    // Convert the learning model's y-up / z-forward coordinates to a z-up drawing.
    const p = (dx: number, dy: number, dz: number): Point3 => [x + dx, -z - dz, y + dy];
    if (!occupied.has([x, y + 1, z].join(',')))
      faces.push({
        id: faces.length,
        fill: ochre,
        vertices: [p(0, 1, 0), p(1, 1, 0), p(1, 1, 1), p(0, 1, 1)],
      });
    if (!occupied.has([x, y, z + 1].join(',')))
      faces.push({
        id: faces.length,
        fill: blue,
        vertices: [p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)],
      });
    if (!occupied.has([x + 1, y, z].join(',')))
      faces.push({
        id: faces.length,
        fill: lavender,
        vertices: [p(1, 0, 0), p(1, 0, 1), p(1, 1, 1), p(1, 1, 0)],
      });
  }
  return solid(faces, camera(rad(12 + 64 * t), rad(24)), [120, 76], 155, 120);
}
function split(t: number) {
  const a: Point2 = [50, 40],
    b: Point2 = [126, 40],
    c: Point2 = [197, 114],
    d: Point2 = [39, 114];
  const tip: Point2 = [lerp(a[0], c[0], t), lerp(a[1], c[1], t)];
  return (
    polygon([a, b, c, d], blueWash) +
    polygon([a, b, c], ochre, 'none', `opacity="${fmt(t)}"`) +
    polygon([a, b, c, d], 'none', ink, 'stroke-width="2.4"') +
    line(a, c, muted, 1.5, 'stroke-dasharray="4 5"') +
    line(a, tip, annotation, 3) +
    dot(a, 3.2, annotation) +
    dot(tip, 4.1, annotation)
  );
}
function congruent(t: number) {
  const shape: Point2[] = [
    [-26, 21],
    [37, 21],
    [-11, -42],
  ];
  const pose = (p: Point2, angle: number, cx: number, cy: number): Point2 => {
    const q = rotatePoint(point(p), angle);
    return [q.x + cx, q.y + cy];
  };
  const target = (p: Point2) => pose(p, 0, 166, 93);
  const moving = (p: Point2) =>
    pose(p, lerp(-50, 0, t), lerp(66, 166, t), lerp(74, 93, t) - Math.sin(Math.PI * t) * 9);
  const notch: Point2[] = [
    [4, 17],
    [7, 25],
  ];
  return (
    polygon(shape.map(target), ochreWash, ink) +
    line(target(notch[0]), target(notch[1]), ink) +
    ghost(shape.map((p) => pose(p, -50, 66, 74))) +
    polygon(shape.map(moving), blue, blueInk, 'fill-opacity=".82" stroke-width="2.4"') +
    line(moving(notch[0]), moving(notch[1]), blueInk)
  );
}
function similar(t: number) {
  const o: Point2 = [31, 126],
    s: Point2[] = [
      [70, 102],
      [100, 102],
      [76, 78],
    ];
  const transformed = (factor: number) =>
    scalePolygon(s.map(point), factor, point(o)).map(({ x, y }) => coordinates(x, y));
  const goal = transformed(2.35),
    current = transformed(1 + t * 1.35);
  return (
    line(o, goal[1], muted, 1.4, 'stroke-dasharray="3 5"') +
    line(o, goal[2], muted, 1.4, 'stroke-dasharray="3 5"') +
    ghost(goal) +
    polygon(current, ochre, ink, 'stroke-width="2.4"') +
    polygon(s, blue, blueInk, 'stroke-width="1.8"') +
    dot(o, 3)
  );
}
function section(t: number) {
  const plane = { normal: [1, -1, 1] as Point3, offset: lerp(2.15, 0, t) };
  const corners = Array.from(
    { length: 8 },
    (_, i): Point3 => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]
  );
  const view = camera(0.66, 0.45),
    map = fit(corners.map(view), [85, 77], 104, 119);
  let back = '',
    front = '';
  for (let i = 0; i < 8; i++)
    for (const bit of [1, 2, 4]) {
      if (i & bit) continue;
      const a = map(view(corners[i])),
        b = map(view(corners[i | bit]));
      // The hidden corner is (-x,+y,-z) for this camera.
      if (i === 2 || (i | bit) === 2) back += line(a, b, muted, 1.3, 'stroke-dasharray="3 4"');
      else front += line(a, b, ink, 1.8);
    }
  const cut = cubeSection(plane),
    flat = sectionCoordinates(cut, plane);
  const surface = polygon(
    cut.map((p) => map(view(p))),
    ochre,
    annotation,
    'fill-opacity=".9" stroke-width="2"'
  );
  const flatPts = flat.map(([x, y]): Point3 => [x, -y, 0]);
  // Match the physical scale throughout the sweep; the section grows as the plane moves inward.
  const silhouette = flatPts.map(([x, y]) => coordinates(189 + x * 18, 77 + y * 18));
  return (
    back +
    surface +
    front +
    cut.map((p) => dot(map(view(p)), 2.4, annotation)).join('') +
    arrow([143, 77], [156, 77], muted, 1.8) +
    polygon(silhouette, ochre, annotation)
  );
}
function vector(t: number) {
  const o: Point2 = [46, 125],
    u: Point2 = [134, 103],
    v: Point2 = [90, 59],
    sum: Point2 = [178, 37];
  const shift = clamp(t / 0.65),
    final = clamp((t - 0.48) / 0.52);
  const a: Point2 = [lerp(o[0], u[0], shift), lerp(o[1], u[1], shift)];
  const b: Point2 = [lerp(v[0], sum[0], shift), lerp(v[1], sum[1], shift)];
  return (
    grid(24, 15, 9, 5, 22) +
    line(o, v, muted, 1.5, 'stroke-dasharray="4 4"') +
    line(v, sum, muted, 1.5, 'stroke-dasharray="4 4"') +
    arrow(o, u, blueInk, 3.8) +
    arrow(a, b, annotation, 3.8) +
    arrow(o, [lerp(o[0], sum[0], final), lerp(o[1], sum[1], final)], ink, 3) +
    dot(o, 3.3)
  );
}

function pattern(t: number) {
  const stamp = (x: number, y: number, round: boolean, outline: boolean) => {
    const edge = outline ? muted : ink;
    const style = outline ? 'stroke-width="1.6" stroke-dasharray="3 4"' : 'stroke-width="2.2"';
    if (round)
      return `<circle cx="${x}" cy="${fmt(y)}" r="13" fill="${outline ? 'none' : ochre}" stroke="${edge}" ${style}/>`;
    return polygon(
      [
        [x, y - 15],
        [x + 15, y + 12],
        [x - 15, y + 12],
      ],
      outline ? 'none' : blue,
      edge,
      style
    );
  };
  const y = 68;
  let shapes = '';
  for (let pair = 0; pair < 3; pair++) {
    const first = 32 + 70 * pair;
    shapes += path(`M${first - 12} 90v8h58v-8`, goldInk, 1.5);
    for (let i = 0; i < 2; i++) {
      const x = first + 34 * i;
      if (pair < 2) shapes += stamp(x, y, i === 0, false);
      else {
        const fit = clamp(2 * t - i);
        shapes += stamp(x, y, i === 0, true) + stamp(x, lerp(121, y, fit), i === 0, false);
      }
    }
  }
  return shapes;
}

function length(t: number) {
  const start = 38,
    longEnd = 205,
    short = 112;
  const x = lerp(78, start, t);
  const rod = (left: number, y: number, width: number, fill: string) =>
    `<rect x="${fmt(left)}" y="${y}" width="${width}" height="20" rx="2" fill="${fill}" stroke="${ink}" stroke-width="2.2"/>` +
    line([left + 1, y + 15], [left + width - 1, y + 15], ink, 1, 'opacity=".4"');
  return (
    line([start, 29], [start, 125], blueInk, 2, 'stroke-dasharray="4 4"') +
    rod(start, 46, longEnd - start, ochre) +
    rod(x, 85, short, blue) +
    line([longEnd, 70], [longEnd, 122], muted, 1.5, 'stroke-dasharray="3 4"') +
    path(`M${fmt(x + short)} 112v7H${longEnd}v-7`, goldInk, 1.8)
  );
}

const plates = {
  rotate: { draw: rotate, poster: 0.53, background: '#f4ecdc' },
  mirror: { draw: mirror, poster: 1, background: '#e8eef4' },
  angle: { draw: angle, poster: 1 / 3, background: '#f2ece0' },
  perpendicular: { draw: perpendicular, poster: 1, background: '#e7edf0' },
  tiles: { draw: tiles, poster: 1, background: '#f3eddf' },
  net: { draw: net, poster: 1, background: '#e8edf4' },
  blocks: { draw: blocks, poster: 0.48, background: '#f2ecdf' },
  split: { draw: split, poster: 0.8, background: '#e9edf1' },
  congruent: { draw: congruent, poster: 0.23, background: '#f3ebdb' },
  similar: { draw: similar, poster: 0.88, background: '#eaedf4' },
  section: { draw: section, poster: 0.78, background: '#e8edf0' },
  vector: { draw: vector, poster: 1, background: '#efecdf' },
  pattern: { draw: pattern, poster: 0.73, background: '#f4ecdc' },
  length: { draw: length, poster: 1, background: '#e8edf0' },
} satisfies Record<
  PreviewKind,
  { draw: (progress: number) => string; poster: number; background: string }
>;

/** A single self-contained frame. With motion off the poster retains the construction cues. */
export function cardArt(kind: PreviewKind, progress?: number): string {
  const plate = plates[kind];
  const t = progress === undefined || !Number.isFinite(progress) ? plate.poster : clamp(progress);
  return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="0 0 240 154" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="2"><rect width="240" height="154" fill="${plate.background}"/>${plate.draw(t)}</svg>`;
}
