import { drawingPaint } from '../geometry/paints';
import type { FoundationId } from './foundations';
type Point = [number, number];
const lineColor = drawingPaint.ink,
  lavender = drawingPaint.lavender,
  yellow = drawingPaint.ochre,
  orange = drawingPaint.annotation,
  blue = drawingPaint.blue,
  pale = drawingPaint.paper;
const sat = (n: number) => Math.max(0, Math.min(1, n));
const between = (a: Point, b: Point, p: number): Point => [
  a[0] + (b[0] - a[0]) * p,
  a[1] + (b[1] - a[1]) * p,
];
const coords = (points: Point[]) => points.map((p) => p.join(',')).join(' ');
function poly(points: Point[], fill = lavender) {
  return `<polygon points="${coords(points)}" fill="${fill}" stroke="${lineColor}" stroke-width="1.7" stroke-linejoin="round"/>`;
}
function line(a: Point, b: Point, color = lineColor, width = 2, dashed = false) {
  return `<path d="M${a} L${b}" fill="none" stroke="${color}" stroke-width="${width}" ${dashed ? 'stroke-dasharray="5 4"' : ''}/>`;
}
function text(x: number, y: number, v: string, size = 12) {
  return `<text x="${x}" y="${y}" text-anchor="middle" font-family="sans-serif" font-size="${size}" fill="#20314e">${v}</text>`;
}
function dot([x, y]: Point) {
  return `<circle cx="${x}" cy="${y}" r="3" fill="${lineColor}"/>`;
}
const shift = (body: string, x: number, y: number) => `<g transform="translate(${x} ${y})">${body}</g>`;
const rectangle = (x: number, y: number, w: number, h: number, color: string) =>
  poly(
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ],
    color
  );

function split(t: number) {
  const a: Point = [72, 33],
    b: Point = [214, 33],
    c: Point = [214, 175],
    d: Point = [72, 175];
  const offset = 14 * sat((t - 0.4) / 0.6);
  if (t < 0.4)
    return (
      poly([a, b, c, d]) +
      text(64, 30, 'A') +
      text(223, 31, 'B') +
      text(224, 185, 'C') +
      text(61, 185, 'D') +
      line(a, between(a, c, t / 0.4), orange, 3)
    );
  return (
    shift(
      poly([a, b, c], lavender) + text(64, 30, 'A') + text(223, 31, 'B') + text(224, 185, 'C'),
      offset,
      -offset
    ) + shift(poly([a, c, d], yellow) + text(61, 185, 'D') + line(a, c, orange, 3), -offset, offset)
  );
}
function tileGap(t: number) {
  let out = '';
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 4; col++) {
      const x = 79 + col * 34,
        y = 48 + row * 34,
        missing = col >= 2 && row < 2;
      if (!missing) out += rectangle(x, y, 34, 34, lavender);
      else {
        out += `<rect x="${x}" y="${y}" width="34" height="34" fill="none" stroke="${drawingPaint.muted}" stroke-dasharray="3 3"/>`;
        const p = sat(4 * t - (row * 2 + col - 2));
        if (p > 0) out += shift(rectangle(x, y, 34, 34, yellow), 28 * (1 - p), -20 * (1 - p));
      }
    }
  return out;
}
function hidden(t: number) {
  const a: Point = [150, 34],
    l: Point = [46, 164],
    r: Point = [260, 164],
    m: Point = [158, 164];
  const stage = t < 0.04 ? 0 : t < 0.34 ? 1 : t < 0.67 ? 2 : 3;
  return (
    poly([a, l, m], stage === 1 ? yellow : pale) +
    poly([a, m, r], stage === 2 ? yellow : pale) +
    (stage === 3
      ? `<polygon points="${coords([a, l, r])}" fill="none" stroke="${orange}" stroke-width="4"/>`
      : '') +
    text(150, 195, stage === 1 ? '①' : stage === 2 ? '②' : stage === 3 ? '2 ＋ 1 ＝ 3' : '')
  );
}
function trace(t: number) {
  const pts: Point[] = [
    [72, 87],
    [181, 37],
    [232, 115],
    [106, 173],
  ];
  const step = Math.min(3, Math.floor(t * 4)),
    out = [poly(pts, pale)];
  for (let i = 0; i <= step; i++) {
    out.push(line(pts[i], between(pts[i], pts[(i + 1) % 4], sat(t * 4 - i)), orange, 4));
    out.push(dot(pts[i]), text(pts[i][0] + (i === 0 ? -12 : 10), pts[i][1] - 8, String(i + 1)));
  }
  return out.join('');
}
function baseAngles(t: number) {
  const apex: Point = [150, 33],
    mid: Point = [150, 172],
    left: Point = [57, 172],
    right: Point = [243, 172];
  // Orthographic projection of the right half rotating about its vertical hinge.
  const projectedX = 150 + 93 * Math.cos(t * Math.PI);
  return (
    poly([apex, left, mid], lavender) +
    poly([apex, mid, [projectedX, 172]], yellow) +
    line([150, 25], [150, 181], lineColor, 1.5, true) +
    dot(left) +
    dot([projectedX, 172]) +
    line([99, 98], [108, 104]) +
    line(
      [150 + (198 - 150) * Math.cos(t * Math.PI), 98],
      [150 + (190 - 150) * Math.cos(t * Math.PI), 104]
    ) +
    text(48, 188, 'B') +
    text(projectedX + 8, 188, 'C') +
    text(150, 23, 'A')
  );
}
function floor(t: number) {
  const board = (vertical: boolean) => {
    const sq = 22;
    let out = '';
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < 5; x++) {
        if (y === 0 && x >= 3) continue;
        const accent = vertical ? x < 3 : y === 0;
        out += rectangle(x * sq, y * sq, sq, sq, t > 0.45 && accent ? yellow : lavender);
      }
    const start: Point = [66, 22],
      end: Point = vertical ? [66, 66] : [0, 22];
    return out + line(start, between(start, end, t), orange, 3) + dot(start);
  };
  return (
    shift(board(false), 23, 62) +
    shift(board(true), 165, 62) +
    (t === 1 ? text(77, 153, '3 + 10 = 13') + text(218, 153, '9 + 4 = 13') : '')
  );
}
function rhombus(t: number) {
  const left: Point = [51, 111],
    right: Point = [249, 111],
    top: Point = [150, 45],
    bottom: Point = [150, 177];
  return (
    (t > 0.2 ? rectangle(51, 45, 198, 132, pale) : '') +
    poly([left, top, right, bottom]) +
    line(left, between(left, right, sat(t * 2)), orange, 2.5) +
    line(top, between(top, bottom, sat(2 * t - 0.7)), orange, 2.5) +
    text(150, 197, '6 cm') +
    text(272, 116, '4 cm') +
    (t > 0.75 ? text(150, 214, '6 × 4 ÷ 2 = 12 cm²') : '')
  );
}
function blocks(t: number, hiddenBlock: boolean) {
  // Positive depth is away from the viewer. Draw far columns before near columns.
  const s = hiddenBlock ? 34 : 26;
  function project(x: number, y: number, z: number): Point {
    return [86 + s * (x + 0.62 * z), 176 - s * (y + 0.43 * z)];
  }
  function cube(x: number, y: number, z: number, opacity = 1) {
    const p = (dx: number, dy: number, dz: number) => project(x + dx, y + dy, z + dz);
    return (
      `<g opacity="${opacity}">` +
      poly([p(0, 0, 0), p(1, 0, 0), p(1, 1, 0), p(0, 1, 0)], lavender) +
      poly([p(1, 0, 0), p(1, 0, 1), p(1, 1, 1), p(1, 1, 0)], blue) +
      poly([p(0, 1, 0), p(1, 1, 0), p(1, 1, 1), p(0, 1, 1)], yellow) +
      '</g>'
    );
  }
  let out = '';
  if (hiddenBlock) {
    for (const [x, z] of [
      [0, 1],
      [0, 0],
      [1, 0],
    ])
      out += cube(x, 0, z);
    out += cube(2.3 * sat(2 * t - 0.5), 1 + 0.45 * sat(3 * t), 1);
  } else
    for (let y = 0; y < 3; y++) {
      const p = y === 0 ? 1 : sat(2 * t - y + 1);
      if (!p) continue;
      for (let z = 1; z >= 0; z--) for (let x = 0; x < 3; x++) out += cube(x, y + 0.65 * (1 - p), z, p);
    }
  return out;
}
function diagonal(t: number) {
  const a: Point = [86, 75],
    b: Point = [173, 162],
    m: Point = between(a, b, 0.5);
  const p = between(a, b, (1 - Math.cos(Math.PI * t)) / 2);
  return (
    line([46, 202], [229, 19], lineColor, 2, true) +
    line(a, between(a, b, t), orange, 2) +
    dot(a) +
    text(76, 69, 'A') +
    dot(p) +
    dot(m) +
    (t > 0.25
      ? line([m[0] - 5, m[1] - 5], [m[0] + 1, m[1] - 11]) +
        line([m[0] + 1, m[1] - 11], [m[0] + 6, m[1] - 6])
      : '') +
    (t === 1 ? text(185, 174, 'A′') + line([103, 100], [111, 92]) + line([148, 145], [156, 137]) : '')
  );
}
export function foundationDrawing(id: FoundationId, t: number) {
  switch (id) {
    case 'square-split':
      return split(t);
    case 'tile-gap':
      return tileGap(t);
    case 'hidden-triangle':
      return hidden(t);
    case 'trace-corners':
      return trace(t);
    case 'base-angles':
      return baseAngles(t);
    case 'split-floor':
      return floor(t);
    case 'rhombus-diagonals':
      return rhombus(t);
    case 'stack-layers':
      return blocks(t, false);
    case 'diagonal-fold':
      return diagonal(t);
    case 'hidden-block':
      return blocks(t, true);
  }
}
