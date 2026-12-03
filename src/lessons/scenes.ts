import { drawingPaint } from '../geometry/paints';
import { Vector3 } from 'three';
import { CUBE_NETS, foldMatrices, type BoxFace, type FaceId } from '../geometry/box';

import type { Model } from './catalog';
import {
  boardLabel,
  blocksFromHeights,
  faceLabel,
  lineDirections,
  question,
  rotationChoices,
  viewLabel,
} from './questions';

type XY = [number, number];
const ink = drawingPaint.ink,
  lavender = drawingPaint.lavender,
  orange = drawingPaint.orange,
  blue = drawingPaint.blue;
const radians = (degrees: number) => (degrees * Math.PI) / 180;
const line = (a: XY, b: XY, color = ink, dash = '', weight = 2) =>
  '<line x1="' +
  a[0] +
  '" y1="' +
  a[1] +
  '" x2="' +
  b[0] +
  '" y2="' +
  b[1] +
  '" stroke="' +
  color +
  '" stroke-width="' +
  weight +
  '" stroke-dasharray="' +
  dash +
  '"/>';
const circle = (x: number, y: number, r: number, fill: string, stroke = ink) =>
  '<circle cx="' +
  x +
  '" cy="' +
  y +
  '" r="' +
  r +
  '" fill="' +
  fill +
  '" stroke="' +
  stroke +
  '" stroke-width="1.5"/>';
const label = (x: number, y: number, value: string, size = 13, anchor = 'middle') =>
  '<text x="' +
  x +
  '" y="' +
  y +
  '" font-size="' +
  size +
  '" text-anchor="' +
  anchor +
  '" dominant-baseline="middle" fill="' +
  ink +
  '">' +
  value +
  '</text>';
const polygon = (points: XY[], fill: string, stroke = ink) =>
  '<polygon points="' +
  points.map((p) => p.join(',')).join(' ') +
  '" fill="' +
  fill +
  '" stroke="' +
  stroke +
  '" stroke-width="1.7" stroke-linejoin="round"/>';
const point = (angle: number, radius: number): XY => [
  150 + radius * Math.sin(radians(angle)),
  112 - radius * Math.cos(radians(angle)),
];
const ring = () =>
  Array.from({ length: 8 }, (_, i) => {
    const [x, y] = point(i * 45, 94);
    return label(x, y, boardLabel(i), 16) + circle(...point(i * 45, 78), 2, ink);
  }).join('');
function directionScene(m: Extract<Model, { kind: 'turn' | 'mirror' | 'position' }>, progress: number) {
  const center: XY = [150, 112];
  if (m.kind === 'turn') {
    const angle = 45 * m.start + progress * m.turn;
    const shape: XY[] = m.triangle
      ? [
          [0, 0],
          [0, -65],
          [30, -12],
        ]
      : [
          [-7, 4],
          [-7, -63],
          [11, -63],
          [11, -16],
          [35, -16],
          [35, 4],
        ];
    if (m.compareShapes) {
      const picture = (x: number, y: number, angle: number, mirror: boolean, scale: number) => {
        const flip = mirror ? -scale : scale;
        return (
          '<g transform="translate(' +
          x +
          ' ' +
          y +
          ') rotate(' +
          angle +
          ') scale(' +
          flip +
          ' ' +
          scale +
          ')">' +
          polygon(shape, lavender) +
          '</g>' +
          circle(x, y, 2.5, ink)
        );
      };
      return (
        picture(148, 65, m.start * 45, false, 0.8) +
        label(148, 108, 'O') +
        rotationChoices(m)
          .map(
            (v, i) =>
              picture(56 + i * 94, 165, v.angle, v.mirror, 0.62) + label(56 + i * 94, 211, 'ABC'[i], 17)
          )
          .join('')
      );
    }
    const src =
      '<g transform="translate(150 112) rotate(' +
      45 * m.start +
      ')" opacity=".25">' +
      polygon(shape, 'none') +
      '</g>';
    const dst =
      '<g transform="translate(150 112) rotate(' +
      angle +
      ')">' +
      polygon(shape, lavender) +
      circle(0, -64, 4, ink) +
      '</g>';
    return ring() + src + dst + circle(...center, 3, orange) + label(137, 126, 'O');
  }
  if (m.kind === 'mirror') {
    // Orthographic view of a point rotating around the fold line in 3D.
    const a = radians(m.axis * 45),
      b = radians((m.start - m.axis) * 45);
    const along = 65 * Math.cos(b),
      across = 65 * Math.sin(b) * Math.cos(progress * Math.PI);
    const x = 150 + along * Math.sin(a) + across * Math.cos(a),
      y = 112 - along * Math.cos(a) + across * Math.sin(a);
    return (
      ring() +
      line(point(m.axis * 45, 81), point(m.axis * 45 + 180, 81), ink, '5 3') +
      circle(...point(m.start * 45, 65), 6, 'none') +
      circle(x, y, 5, ink)
    );
  }
  // The learner rotates the map under a fixed observer, so left/right becomes
  // easier to identify without moving any landmark relative to the person.
  const body =
    '<g transform="translate(150 112) rotate(' +
    45 * m.facing +
    ')">' +
    circle(0, 0, 16, orange) +
    polygon(
      [
        [-9, -15],
        [9, -15],
        [0, -30],
      ],
      ink
    ) +
    line([-22, 4], [22, 4], ink, '', 4) +
    '</g>';
  const marks = Array.from({ length: 8 }, (_, i) => {
    const [x, y] = point(45 * i - progress * 45 * m.facing, 94);
    return label(x, y, boardLabel(i), 16);
  }).join('');
  const arm = m.hand === 'right' ? 1 : -1;
  return (
    marks +
    '<g transform="rotate(' +
    -progress * 45 * m.facing +
    ' 150 112)">' +
    body +
    '<g transform="translate(150 112) rotate(' +
    45 * m.facing +
    ')">' +
    line([0, 4], [arm * (22 + 42 * progress), 4], ink, '', 4) +
    (progress > 0.15 ? circle(arm * (22 + 42 * progress), 4, 4, lavender) : '') +
    '</g></g>'
  );
}
function protractor(m: Extract<Model, { kind: 'angle' }>, progress: number, staticFigure: boolean) {
  const p = (deg: number, r: number): XY => [
    150 + r * Math.cos(radians(deg)),
    112 - r * Math.sin(radians(deg)),
  ];
  const center: XY = [150, 112],
    direction = m.clockwise ? -1 : 1;
  const at = (deg: number, r: number) => p(m.base + direction * deg, r);
  if (m.query === 'compare') {
    const rayPair = (x: number, len: number, name: string) => {
      const y = 121,
        a = m.base,
        ang = radians(a),
        end = radians(a + direction * m.degrees);
      return (
        line([x, y], [x + len * Math.cos(ang), y - len * Math.sin(ang)]) +
        line([x, y], [x + len * Math.cos(end), y - len * Math.sin(end)]) +
        circle(x, y, 2, ink) +
        label(x, 182, name, 16)
      );
    };
    return rayPair(85, 68, 'A') + rayPair(218, 40, 'B');
  }
  if (m.query === 'sum') {
    const small = m.degrees > 100 ? 45 : 30;
    return (
      line(center, at(0, 91)) +
      circle(...at(0, 91), 4, 'white') +
      line(center, at(small, 85), drawingPaint.annotation) +
      line(center, at(m.degrees, 91)) +
      circle(...at(m.degrees, 91), 4, ink) +
      label(...at(small / 2, 52), small + '°') +
      label(...at((small + m.degrees) / 2, 61), m.degrees - small + '°') +
      label(150, 126, 'O')
    );
  }
  let ruler = line(at(0, 99), at(180, 99), '#4e6076');
  for (let d = 0; d <= 180; d += 5) {
    const major = d % 30 === 0,
      minor = d % 10 === 0;
    ruler += line(at(d, 99), at(d, major ? 88 : minor ? 91 : 95), '#4e6076');
    if (d < 180) ruler += line(at(d, 99), at(d + 5, 99), '#4e6076');
    if (major) {
      ruler += label(...at(d, 81), String(d), 12) + label(...at(d, 65), String(180 - d), 10);
    }
  }
  const actual = staticFigure ? m.degrees : m.degrees * progress;
  return (
    ruler +
    line(center, at(0, 102), '#295f91', '', 3) +
    circle(...at(0, 102), 4, 'white') +
    line(center, at(actual, m.short ? 61 : 97), drawingPaint.annotation, '', 3) +
    circle(...center, 3, ink) +
    label(150, 125, 'O')
  );
}
function lineScene(m: Extract<Model, { kind: 'lines' }>, progress: number) {
  // Lettered samples are drawn in separate boxes; translation preserves direction.
  const cells: { a: number; origin: XY; name: string }[] = [
    { a: m.base, origin: [70, 60], name: 'X' },
    ...lineDirections(m).map((a, i) => ({
      a,
      origin: [i % 2 === 0 ? 218 : 70, i === 0 ? 60 : 161] as XY,
      name: 'ABC'[i],
    })),
  ];
  return cells
    .map(({ a, origin: [x, y], name }, i) => {
      const dx = 42 * Math.cos(radians(a)),
        dy = -42 * Math.sin(radians(a));
      const refDx = 42 * Math.cos(radians(m.base)),
        refDy = -42 * Math.sin(radians(m.base));
      const guide =
        progress > 0 && i > 0
          ? line(
              [x - progress * refDx, y - progress * refDy],
              [x + progress * refDx, y + progress * refDy],
              orange,
              '5 3',
              3
            )
          : '';
      return (
        '<rect x="' +
        (x - 55) +
        '" y="' +
        (y - 47) +
        '" width="110" height="93" rx="5" fill="none" stroke="#c4c9cd"/>' +
        guide +
        line([x - dx, y - dy], [x + dx, y + dy], ink, '', 3) +
        label(x - 44, y - 34, name, 13)
      );
    })
    .join('');
}
function quadScene(m: Extract<Model, { kind: 'quad' }>, progress: number) {
  const scale = 112 / Math.max(m.width, Math.abs(m.shear) + m.width, m.height);
  const w = m.width * scale,
    h = m.height * scale,
    s = m.shear * scale;
  const a: XY = [-(w + s) / 2, h / 2],
    b: XY = [a[0] + w, a[1]],
    c: XY = [b[0] + s, -h / 2],
    d: XY = [a[0] + s, -h / 2];
  let marks = '';
  if (m.shear === 0)
    marks = line([a[0] + 8, a[1]], [a[0] + 8, a[1] - 8]) + line([a[0] + 8, a[1] - 8], [a[0], a[1] - 8]);
  return (
    '<g transform="translate(150 110) rotate(' +
    (m.tilt + progress * 60) +
    ')">' +
    polygon([a, b, c, d], lavender) +
    marks +
    [a, b, c, d]
      .map(([x, y], i) => label(x + (x > 0 ? 10 : -10), y + (y > 0 ? 10 : -10), 'ABCD'[i]))
      .join('') +
    '</g>'
  );
}
function areaScene(m: Extract<Model, { kind: 'area' }>, progress: number) {
  const { width: w, height: h, cutWidth: c, cutHeight: d } = m;
  const grid = Math.min(26, 200 / w, 145 / h),
    ox = (300 - w * grid) / 2,
    oy = 24;
  const rect = (x: number, y: number, fill: string) =>
    '<rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    grid +
    '" height="' +
    grid +
    '" fill="' +
    fill +
    '" stroke="' +
    ink +
    '" stroke-width="1"/>';
  let tiles = '';
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (y < d && x >= w - c) continue;
      const moved = y < d ? progress * 10 : 0;
      tiles += rect(
        ox + x * grid - moved,
        oy + y * grid - (y < d ? progress * 7 : 0),
        y < d ? lavender : blue
      );
    }
  return tiles + label(150, oy + h * grid + 19, '1 マス = 1 cm²', 13);
}
function viewScene(m: Extract<Model, { kind: 'view' }>, progress: number) {
  const blocks = blocksFromHeights(m.heights),
    map = m.heights
      .map((v, i) => {
        const x = 20 + (i % 2) * 32,
          y = 67 + Math.floor(i / 2) * 32;
        return (
          '<rect x="' +
          x +
          '" y="' +
          y +
          '" width="32" height="32" fill="#fffdf8" stroke="' +
          ink +
          '"/>' +
          label(x + 16, y + 16, String(v))
        );
      })
      .join('');
  const mapKey = label(52, 50, 'おく', 12) + label(52, 147, 'てまえ', 12) + label(52, 172, 'たかさ', 12);
  // Start oblique, then move continuously into the specified orthographic view.
  const initialYaw = 0.62,
    initialPitch = 0.47;
  const yaw = initialYaw + (m.view === 'side' ? Math.PI / 2 - initialYaw : -initialYaw) * progress;
  const pitch =
    initialPitch + (m.view === 'top' ? Math.PI / 2 - initialPitch : -initialPitch) * progress;
  const project = (x: number, y: number, z: number): XY => {
    const horizontal = Math.cos(yaw) * x - Math.sin(yaw) * z;
    const vertical = Math.cos(pitch) * y - Math.sin(pitch) * (Math.sin(yaw) * x + Math.cos(yaw) * z);
    return [203 + 32 * horizontal, 119 - 32 * vertical];
  };
  const faces: { z: number; markup: string }[] = [];
  for (const b of blocks) {
    const x = b.x - 1,
      y = b.y - 0.8,
      z = b.z - 1;
    const add = (points: number[][], fill: string) => {
      const depth =
        points.reduce(
          (sum, [xx, yy, zz]) =>
            sum + Math.cos(pitch) * (xx * Math.sin(yaw) + zz * Math.cos(yaw)) + yy * Math.sin(pitch),
          0
        ) / 4;
      faces.push({
        z: depth,
        markup: polygon(
          points.map(([xx, yy, zz]) => project(xx, yy, zz)),
          fill
        ),
      });
    };
    if (yaw < Math.PI / 2 - 1e-8 && pitch < Math.PI / 2 - 1e-8)
      add(
        [
          [x, y, z + 1],
          [x + 1, y, z + 1],
          [x + 1, y + 1, z + 1],
          [x, y + 1, z + 1],
        ],
        lavender
      );
    if (yaw > 1e-8 && pitch < Math.PI / 2 - 1e-8)
      add(
        [
          [x + 1, y, z + 1],
          [x + 1, y, z],
          [x + 1, y + 1, z],
          [x + 1, y + 1, z + 1],
        ],
        blue
      );
    if (pitch > 1e-8)
      add(
        [
          [x, y + 1, z],
          [x + 1, y + 1, z],
          [x + 1, y + 1, z + 1],
          [x, y + 1, z + 1],
        ],
        '#c5a05b'
      );
  }
  return (
    map +
    mapKey +
    faces
      .sort((a, b) => a.z - b.z)
      .map((f) => f.markup)
      .join('') +
    label(203, 184, progress === 1 ? viewLabel[m.view] + 'から' : 'ななめから', 13)
  );
}
function distanceToFace([px, py]: XY, vertices: XY[], inside: boolean) {
  let positive = false,
    negative = false,
    distance = Infinity;
  vertices.forEach(([x, y], i) => {
    const [nx, ny] = vertices[(i + 1) % vertices.length],
      dx = nx - x,
      dy = ny - y;
    const cross = dx * (py - y) - dy * (px - x);
    if (cross > 0.00001) positive = true;
    if (cross < -0.00001) negative = true;
    const t = Math.max(
      0,
      Math.min(1, ((px - x) * dx + (py - y) * dy) / Math.max(0.0000001, dx * dx + dy * dy))
    );
    distance = Math.min(distance, Math.hypot(px - (x + t * dx), py - (y + t * dy)));
  });
  const contains = !(positive && negative);
  return contains === inside ? distance : 0;
}
export interface FoldView {
  yaw?: number;
  pitch?: number;
  mark?: (id: FaceId, vertices: XY[]) => string;
}
export function foldedFacesSvg(
  facesInNet: readonly BoxFace[],
  progress: number,
  name: (id: FaceId) => string,
  view: FoldView = {}
) {
  const matrices = foldMatrices(progress, facesInNet);
  const yaw = view.yaw ?? 0.63 * progress,
    pitch = view.pitch ?? 0.37 * progress;
  const project = ({ x, y, z }: Vector3): [number, number, number] => [
    Math.cos(yaw) * x + Math.sin(yaw) * z,
    Math.cos(pitch) * y + Math.sin(pitch) * Math.sin(yaw) * x - Math.sin(pitch) * Math.cos(yaw) * z,
    -Math.sin(yaw) * Math.cos(pitch) * x + Math.sin(pitch) * y + Math.cos(pitch) * Math.cos(yaw) * z,
  ];
  const faces = facesInNet.map((f) => {
    const matrix = matrices.get(f.id)!;
    const corners = [
      [-0.5, -0.5],
      [0.5, -0.5],
      [0.5, 0.5],
      [-0.5, 0.5],
    ].map(([x, y]) => project(new Vector3(x, y, 0).applyMatrix4(matrix)));
    return { f, corners, center: project(new Vector3().applyMatrix4(matrix)) };
  });
  const corners = faces.flatMap((f) => f.corners),
    xs = corners.map((c) => c[0]),
    ys = corners.map((c) => c[1]);
  const loX = Math.min(...xs),
    hiX = Math.max(...xs),
    loY = Math.min(...ys),
    hiY = Math.max(...ys);
  const scale = Math.min(220 / (hiX - loX), 170 / (hiY - loY), 95);
  const map = ([x, y]: number[]): XY => [
    150 + (x - (loX + hiX) / 2) * scale,
    108 - (y - (loY + hiY) / 2) * scale,
  ];
  const projected = faces
    .sort((a, b) => a.center[2] - b.center[2])
    .map((face) => ({ ...face, vertices: face.corners.map(map) }));
  return projected
    .map(({ f, vertices, center }, index) => {
      const [cx, cy] = map(center);
      // Leave the label in the part of the face still visible behind nearer faces.
      const nearer = projected.slice(index + 1);
      const ux = vertices[1][0] - vertices[0][0],
        uy = vertices[1][1] - vertices[0][1];
      const vx = vertices[3][0] - vertices[0][0],
        vy = vertices[3][1] - vertices[0][1];
      let best = 0,
        site: XY = [cx, cy];
      for (const u of [0, -0.23, 0.23])
        for (const v of [0, -0.23, 0.23]) {
          const p: XY = [cx + u * ux + v * vx, cy + u * uy + v * vy];
          const clearance = Math.min(
            distanceToFace(p, vertices, true),
            ...nearer.map((face) => distanceToFace(p, face.vertices, false))
          );
          if (clearance > best + 0.01) {
            best = clearance;
            site = p;
          }
        }
      const fontSize = Math.min(22, scale * 0.36, best * 1.3);
      return (
        polygon(vertices, f.color) +
        (view.mark?.(f.id, vertices) ?? '') +
        (fontSize >= 4 ? label(...site, name(f.id), fontSize) : '')
      );
    })
    .join('');
}

export function sceneSvg(
  m: Model,
  progress: number,
  staticFigure = false,
  description = question(m).description
) {
  const t = Math.min(1, Math.max(0, progress));
  let drawing: string;
  switch (m.kind) {
    case 'turn':
    case 'mirror':
    case 'position':
      drawing = directionScene(m, t);
      break;
    case 'angle':
      drawing = protractor(m, t, staticFigure);
      break;
    case 'lines':
      drawing = lineScene(m, t);
      break;
    case 'quad':
      drawing = quadScene(m, t);
      break;
    case 'area':
      drawing = areaScene(m, t);
      break;
    case 'view':
      drawing = viewScene(m, t);
      break;
    case 'net':
      drawing = foldedFacesSvg(CUBE_NETS[m.net].faces, t, (id) => faceLabel(id, m.offset));
      break;
  }

  return '<svg viewBox="0 0 300 225" role="img" aria-label="' + description + '">' + drawing + '</svg>';
}
