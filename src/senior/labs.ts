import { svgEscape } from '../geometry/diagram';
import type { XY } from '../junior/figures';
import type { LabKind } from './types';
import './lab.css';

type State = Record<string, number>;
type Role = 'main' | 'second' | 'guide' | 'area';
type Path = { points: XY[]; role: Role; arrow?: boolean };
type Mark = { at: XY; name: string; handle?: string };
type Scene = { extent: number; paths: Path[]; marks: Mark[]; results: string[] };
type Control = {
  key: string;
  label: string;
  initial: number;
  min: number;
  max: number;
  step: number;
  range?: boolean;
  choices?: string[];
};
type Experiment = {
  name: string;
  controls: Control[];
  scene: (s: State) => Scene;
  move?: (s: State, handle: string, p: XY) => void;
};
const origin: XY = [0, 0],
  radians = (d: number) => (d * Math.PI) / 180,
  degree = (r: number) => (r * 180) / Math.PI;
const dot = (a: XY, b: XY) => a[0] * b[0] + a[1] * b[1];
const format = (n: number) => Number(n.toFixed(4)).toString().replace('-', '−');
const coord = (p: XY) => '(' + p.map(format).join(', ') + ')';
const scaled = (p: XY, k: number): XY => [p[0] * k, p[1] * k];
const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(x, max));
function round(x: number) {
  return Math.round(x * 10) / 10;
}
function polarPoint(r: number, d: number): XY {
  return [r * Math.cos(radians(d)), r * Math.sin(radians(d))];
}
function curve(fn: (u: number) => XY, start: number, end: number, steps = 90) {
  return Array.from({ length: steps + 1 }, (_, i) => fn(start + ((end - start) * i) / steps));
}
const circle = (o: XY, r: number) =>
  curve((d) => [o[0] + r * Math.cos(d), o[1] + r * Math.sin(d)], 0, 2 * Math.PI);
const path = (points: XY[], role: Role = 'main', arrow = false): Path => ({ points, role, arrow });
const point = (at: XY, name: string, handle?: string): Mark => ({ at, name, handle });
const number = (
  key: string,
  label: string,
  initial: number,
  min: number,
  max: number,
  step = 0.1
): Control => ({ key, label, initial, min, max, step });
const range = (
  key: string,
  label: string,
  initial: number,
  min: number,
  max: number,
  step = 1
): Control => ({ ...number(key, label, initial, min, max, step), range: true });
const select = (key: string, label: string, choices: string[]): Control => ({
  ...number(key, label, 0, 0, choices.length - 1, 1),
  choices,
});

export function vectorMeasures(u: XY, v: XY) {
  const lengthU = Math.hypot(...u),
    lengthV = Math.hypot(...v),
    inner = dot(u, v);
  const angle =
    lengthU === 0 || lengthV === 0
      ? undefined
      : degree(Math.atan2(Math.abs(u[0] * v[1] - u[1] * v[0]), inner));
  return { lengthU, lengthV, inner, angle };
}
export function lineCircle(a: number, b: number, c: number, center: XY, r: number) {
  const length = Math.hypot(a, b);
  if (length === 0 || r < 0) return undefined;
  const normal: XY = [a / length, b / length],
    direction: XY = [-normal[1], normal[0]];
  const signed = (dot([a, b], center) - c) / length;
  const foot: XY = [center[0] - signed * normal[0], center[1] - signed * normal[1]];
  const gap = r * r - signed * signed,
    eps = Number.EPSILON * 64 * Math.max(r * r, signed * signed);
  const intersections: XY[] =
    gap < -eps
      ? []
      : Math.abs(gap) <= eps
        ? [foot]
        : [-1, 1].map((sign) => [
            foot[0] + sign * Math.sqrt(gap) * direction[0],
            foot[1] + sign * Math.sqrt(gap) * direction[1],
          ]);
  return { direction, normal, foot, intersections };
}
export function quadrature(end: number, divisions: number, volume: boolean) {
  if (!Number.isInteger(divisions) || divisions < 1 || end < 0)
    throw new RangeError('積分区間と分割数を確認してください。');
  const width = end / divisions;
  const area = (x: number) => (volume ? Math.PI * x ** 4 : x * x);
  let left = 0,
    right = 0;
  for (let i = 0; i < divisions; i++) {
    left += area(i * width) * width;
    right += area((i + 1) * width) * width;
  }
  return { left, right, limit: volume ? (Math.PI * end ** 5) / 5 : end ** 3 / 3 };
}
export function complexProduct(z: XY, k: number, theta: number, t = 1): XY {
  const scale = 1 + (k - 1) * t,
    a = radians(theta * t);
  return [
    scale * (z[0] * Math.cos(a) - z[1] * Math.sin(a)),
    scale * (z[0] * Math.sin(a) + z[1] * Math.cos(a)),
  ];
}
function trigScene(s: State): Scene {
  const P = polarPoint(1, s.angle),
    H: XY = [P[0], 0],
    vertical = ((s.angle % 180) + 180) % 180 === 90;
  return {
    extent: 1.45,
    paths: [
      path(circle(origin, 1), 'second'),
      path([origin, H, P], 'guide'),
      path([origin, P], 'main', true),
      path(
        curve((d) => polarPoint(0.26, d), 0, s.angle),
        'second'
      ),
    ],
    marks: [point(P, 'P', 'P'), point(origin, 'O')],
    results: [
      `θ＝${format(s.angle)}°　P＝${coord(P)}`,
      `cos θ＝${format(P[0])}　sin θ＝${format(P[1])}`,
      vertical ? 'tan θ は未定義（cos θ＝0）' : `tan θ＝sin θ / cos θ ≈ ${format(P[1] / P[0])}`,
    ],
  };
}
function triangleScene(s: State): Scene {
  const A: XY = [0, 0],
    B: XY = [s.base, 0],
    C = polarPoint(s.side, s.angle),
    H: XY = [C[0], 0],
    side = Math.hypot(C[0] - B[0], C[1]);
  const degenerate = s.base === 0 || s.side === 0 || s.angle === 0 || s.angle === 180,
    area = degenerate ? 0 : Math.abs(s.base * C[1]) / 2;
  return {
    extent: Math.max(1, s.base, s.side) * 1.2,
    paths: [path([A, B, C, A]), path([C, H, A], 'guide')],
    marks: [point(A, 'A'), point(B, 'B', 'B'), point(C, 'C', 'C')],
    results: [
      `AB＝${format(s.base)}　AC＝${format(s.side)}　BC ≈ ${format(side)}`,
      `∠BAC の設定 ${s.angle}°　面積＝½ AB・AC・sin θ ≈ ${format(area)}`,
      degenerate
        ? '頂点が重なるか一直線に並ぶため、三角形は退化し、外接円は一つに決まりません。'
        : `外接円半径 R＝BC / (2 sin θ) ≈ ${format(side / (2 * Math.sin(radians(s.angle))))}`,
    ],
  };
}
const planeControls = [
  number('a', 'x の係数 a', 1, -30, 30),
  number('b', 'y の係数 b', 1, -30, 30),
  number('c', '右辺 c', 2, -100, 100),
  number('h', '中心 O の x 座標', 0, -6, 6),
  number('k', '中心 O の y 座標', 0, -6, 6),
  number('r', '半径 r', 2, 0, 6),
];
function equationScene(s: State): Scene {
  const O: XY = [s.h, s.k],
    R: XY = [s.h + s.r, s.k],
    model = lineCircle(s.a, s.b, s.c, O, s.r);
  const results = [
    `直線の式　${format(s.a)}x ＋ (${format(s.b)})y ＝ ${format(s.c)}`,
    `円の式　(x − ${format(s.h)})² ＋ (y − ${format(s.k)})² ＝ ${format(s.r * s.r)}`,
  ];
  const marks = [point(O, 'O', 'O'), point(R, 'R', 'R')],
    paths = [path(circle(O, s.r), 'second')];
  if (s.r === 0) results.push('半径が 0 なので円は一点 O に退化。');
  if (!model) {
    results.push(
      s.c === 0
        ? 'a＝b＝c＝0。方程式は平面全体を表し、直線は定まりません。'
        : 'a＝b＝0、c≠0。この方程式を満たす点はありません。'
    );
    return {
      extent: Math.max(4, Math.abs(s.h) + s.r + 1, Math.abs(s.k) + s.r + 1),
      results,
      marks,
      paths,
    };
  }
  const { direction, normal, intersections } = model;
  const F = scaled(normal, s.c / Math.hypot(s.a, s.b)),
    span = Math.max(2, s.r);
  const along = (t: number): XY => [F[0] + t * direction[0], F[1] + t * direction[1]];
  const left: XY = Number.isFinite(s.lx) ? [s.lx, s.ly] : along(-span);
  const right: XY = Number.isFinite(s.mx) ? [s.mx, s.my] : along(span);
  const extent = Math.max(
    4,
    Math.abs(s.h) + s.r + 1,
    Math.abs(s.k) + s.r + 1,
    ...left.map((v) => Math.abs(v) + 1),
    ...right.map((v) => Math.abs(v) + 1)
  );
  paths.push(path([along(-3 * extent), along(3 * extent)]));
  marks.push(point(left, 'L', 'L'), point(right, 'M', 'M'));
  intersections.forEach((p, i) =>
    marks.push(point(p, intersections.length === 1 ? 'T' : ['P', 'Q'][i]))
  );
  results.push(
    s.b === 0 ? `鉛直線 x＝${format(s.c / s.a)}。傾きは未定義。` : `傾き −a/b＝${format(-s.a / s.b)}`
  );
  results.push(
    `共通点 ${intersections.length} 個${intersections.length ? '　' + intersections.map(coord).join('、') : ''}${intersections.length === 1 && s.r > 0 ? '（接点）' : ''}`
  );
  return { extent, paths, marks, results };
}
function moveEquation(s: State, id: string, p: XY) {
  if (id === 'O') {
    s.h = clamp(round(p[0]), -6, 6);
    s.k = clamp(round(p[1]), -6, 6);
    return;
  }
  if (id === 'R') {
    s.r = clamp(round(Math.hypot(p[0] - s.h, p[1] - s.k)), 0, 6);
    return;
  }
  // Fix the other handle over the entire gesture. Recomputing it from the
  // new equation at each pointermove would make the line drift.
  const fixed: XY = [s.fixedX, s.fixedY];
  if (!fixed.every(Number.isFinite)) return;
  const dx = p[0] - fixed[0],
    dy = p[1] - fixed[1],
    length = Math.hypot(dx, dy);
  if (length < 0.00001) return;
  const oldNormal: XY = [s.a, s.b],
    orientation = dot([dy, -dx], oldNormal) < 0 ? -1 : 1;
  s.a = (orientation * dy) / length;
  s.b = (-orientation * dx) / length;
  s.c = s.a * fixed[0] + s.b * fixed[1];
  const endpoints = id === 'L' ? [p, fixed] : [fixed, p];
  [s.lx, s.ly] = endpoints[0];
  [s.mx, s.my] = endpoints[1];
}
function vectorScene(s: State): Scene {
  const U: XY = [s.ux, s.uy],
    V: XY = [s.vx, s.vy],
    S: XY = [U[0] + V[0], U[1] + V[1]];
  const v = vectorMeasures(U, V);
  return {
    extent: Math.max(4, ...[...U, ...V, ...S].map((x) => Math.abs(x) + 1)),
    paths: [
      path([U, S, V], 'guide'),
      path([origin, U], 'main', true),
      path([origin, V], 'second', true),
    ],
    marks: [point(origin, 'O'), point(U, 'u', 'u'), point(V, 'v', 'v'), point(S, 'u+v')],
    results: [
      `u＝${coord(U)}　v＝${coord(V)}　u＋v＝${coord(S)}`,
      `|u| ≈ ${format(v.lengthU)}　|v| ≈ ${format(v.lengthV)}　u・v＝${format(v.inner)}`,
      v.angle === undefined
        ? '零ベクトルを含むため、なす角は未定義。'
        : `なす角 ≈ ${format(v.angle)}°${v.inner === 0 ? '（垂直）' : ''}`,
    ],
  };
}
function conicScene(s: State): Scene {
  const { a, b, mode } = s,
    paths: Path[] = [],
    marks: Mark[] = [];
  let results: string[], extent: number;
  if (mode === 0) {
    if (b > a) {
      const d = Math.sqrt(b * b - a * a);
      marks.push(point([0, d], 'F'), point([0, -d], 'G'));
    } else if (a > b) {
      const c = Math.sqrt(a * a - b * b);
      marks.push(point([-c, 0], 'F'), point([c, 0], 'G'));
    } else marks.push(point(origin, 'F=G'));
    paths.push(path(curve((t) => [a * Math.cos(t), b * Math.sin(t)], 0, 2 * Math.PI)));
    const P: XY = [a * Math.cos(radians(s.t)), b * Math.sin(radians(s.t))],
      F = marks[0].at,
      G = marks[1]?.at ?? F;
    paths.push(path([F, P, G], 'guide'));
    marks.push(point(P, 'P'));
    extent = Math.max(a, b) * 1.3;
    results = [
      `楕円　x²/${format(a * a)} ＋ y²/${format(b * b)} ＝ 1`,
      `P＝${coord(P)}　PF＋PG＝${format(2 * Math.max(a, b))}`,
      a === b
        ? '二つの焦点は原点で重なり、円になります。'
        : '二つの焦点からの距離の和が一定になります。',
    ];
  } else if (mode === 1) {
    const f = a,
      span = 3 * f,
      u = ((s.t - 180) / 180) * span,
      P: XY = [(u * u) / (4 * f), u],
      F: XY = [f, 0],
      H: XY = [-f, u];
    extent = 3.75 * f;
    paths.push(
      path(curve((y) => [(y * y) / (4 * f), y], -span, span)),
      path(
        [
          [-f, -extent],
          [-f, extent],
        ],
        'second'
      ),
      path([F, P, H], 'guide')
    );
    marks.push(point(origin, 'O'), point(F, 'F'), point(P, 'P'), point(H, 'H'));
    results = [
      `放物線　y²＝${format(4 * f)}x　焦点 F＝${coord(F)}　準線 x＝${format(-f)}`,
      `P＝${coord(P)}　PF＝PH ≈ ${format(Math.hypot(P[0] - f, u))}`,
    ];
  } else {
    const c = Math.hypot(a, b),
      F: XY = [-c, 0],
      G: XY = [c, 0],
      t = ((s.t - 180) / 180) * 1.36,
      P: XY = [a * Math.cosh(t), b * Math.sinh(t)];
    extent = Math.max(a * Math.cosh(1.36), b * Math.sinh(1.36), c) * 1.13;
    for (const sign of [-1, 1]) {
      paths.push(path(curve((t) => [sign * a * Math.cosh(t), b * Math.sinh(t)], -1.36, 1.36)));
      paths.push(
        path(
          [
            [-extent, (-sign * extent * b) / a],
            [extent, (sign * extent * b) / a],
          ],
          'guide'
        )
      );
    }
    paths.push(path([F, P, G], 'second'));
    marks.push(point(F, 'F'), point(G, 'G'), point(P, 'P'));
    results = [
      `双曲線　x²/${format(a * a)} − y²/${format(b * b)} ＝ 1`,
      `P＝${coord(P)}　|PF − PG|＝${format(2 * a)}`,
      '破線は漸近線。双曲線は二つの枝をもちます。',
    ];
  }
  return { extent, paths, marks, results };
}
function spaceScene(s: State): Scene {
  const { x, y, z, view } = s,
    th = radians(view);
  const proj = (i: number, j: number, k: number): XY => [
    i * Math.cos(th) - j * Math.sin(th),
    (i * Math.sin(th) + j * Math.cos(th)) * 0.4 + k * 0.9,
  ];
  const P = proj(x, y, z),
    Q = proj(x, y, 0),
    X = proj(x, 0, 0),
    Y = proj(0, y, 0);
  return {
    extent: Math.max(6, ...[P, Q, X, Y].flatMap((a) => a.map((n) => Math.abs(n) + 1))),
    paths: [
      path([origin, X, Q, Y, origin], 'guide'),
      path([Q, P], 'second'),
      path([origin, P], 'main', true),
    ],
    marks: [point(origin, 'O'), point(Q, 'H'), point(P, 'P'), point(X, 'X'), point(Y, 'Y')],
    results: [
      `OP＝(${format(x)}, ${format(y)}, ${format(z)})　OH＝(${format(x)}, ${format(y)}, 0)`,
      `底面への正射影の長さ ≈ ${format(Math.hypot(x, y))}　|OP|＝√(x²＋y²＋z²) ≈ ${format(Math.hypot(x, y, z))}`,
      'X、Y は底面の各軸に沿う成分の終点。観察方向を回しても OP の長さは一定です。',
    ],
  };
}
function integralScene(s: State): Scene {
  const { n, end, mode } = s,
    volume = mode === 1,
    dx = end / n;
  if (mode === 2) {
    const h = 1 / n,
      x = end,
      P: XY = [x, x * x],
      Q: XY = [x + h, (x + h) ** 2];
    const tangent = (u: number): XY => [u, P[1] + 2 * x * (u - x)];
    const secant = (u: number): XY => [u, P[1] + (2 * x + h) * (u - x)];
    return {
      extent: Math.max(2, Q[1] - P[1] + 0.8),
      marks: [point(P, 'P'), point(Q, 'Q')],
      paths: [
        path(curve((u) => [u, u * u], x - 2, x + 2)),
        path([tangent(x - 2), tangent(x + 2)], 'second'),
        path([secant(x - 2), secant(x + 2)], 'guide'),
      ],
      results: [
        `y＝x²　P＝${coord(P)}　Q＝${coord(Q)}`,
        `二点の横の間隔 h＝1/${n}。割線 PQ（破線）の傾きは 2b＋h ≈ ${format(2 * x + h)}。`,
        `h → 0 で割線の傾きは接線の傾き 2b＝${format(2 * x)} に近づく。接線の式は y＝${format(2 * x)}x − ${format(x * x)}。`,
      ],
    };
  }
  if (mode === 3) {
    const split = Math.min(1, end),
      signed = (end * end) / 2 - end;
    const above = Math.max(0, end - 1) ** 2 / 2,
      below = split - (split * split) / 2;
    const paths: Path[] = [];
    for (let i = 0; i < n; i++) {
      const x = i * dx;
      paths.push(
        path(
          [
            [x, 0],
            [x, x - 1],
            [x + dx, x - 1],
            [x + dx, 0],
            [x, 0],
          ],
          'area'
        )
      );
    }
    paths.push(
      path([
        [0, -1],
        [end, end - 1],
      ])
    );
    return {
      extent: Math.max(end, 1) * 1.2,
      paths,
      marks: [point([0, 0], 'O'), point([end, 0], 'b')],
      results: [
        `y＝x−1　0 ≤ x ≤ ${format(end)}。x 軸より上では正、下では負。`,
        `左端を使う ${n} 分割の符号付き和 ≈ ${format(signed - (end * dx) / 2)}。`,
        `符号付き積分 ∫₀ᵇ (x−1) dx＝${format(signed)}。図形の面積は上側 ${format(above)} ＋ 下側 ${format(below)} ＝ ${format(above + below)}。`,
      ],
    };
  }
  const q = quadrature(end, n, volume),
    paths: Path[] = [];
  for (let i = 0; i < n; i++) {
    const x = i * dx,
      y = x * x;
    if (volume) {
      const cap = (center: number) =>
        curve(
          (t) => [center + Math.min(dx * 0.23, y * 0.11) * Math.cos(t), y * Math.sin(t)],
          0,
          2 * Math.PI,
          22
        );
      paths.push(
        path(
          [
            [x, y],
            [x + dx, y],
            [x + dx, -y],
            [x, -y],
            [x, y],
          ],
          'area'
        ),
        path(cap(x + dx), 'guide')
      );
    } else
      paths.push(
        path(
          [
            [x, 0],
            [x, y],
            [x + dx, y],
            [x + dx, 0],
            [x, 0],
          ],
          'area'
        )
      );
  }
  paths.push(path(curve((x) => [x, x * x], 0, end)));
  if (volume) paths.push(path(curve((x) => [x, -x * x], 0, end)));
  return {
    extent: Math.max(end, end * end, 0.5) * 1.16,
    paths,
    marks: [point(origin, 'O'), point([end, 0], 'b')],
    results: [
      `${volume ? 'y＝x² を x 軸のまわりに回転' : '曲線 y＝x² と x 軸の間'}　0 ≤ x ≤ ${format(end)}`,
      `${n} 分割、幅 ${format(dx)}。左端で測った${volume ? '円柱' : '長方形'}の和 ≈ ${format(q.left)}、右端の和 ≈ ${format(q.right)}。`,
      `分割数を無限に増やした極限　${volume ? '∫₀ᵇ πx⁴ dx＝πb⁵/5' : '∫₀ᵇ x² dx＝b³/3'} ≈ ${format(q.limit)}`,
    ],
  };
}
function complexScene(s: State): Scene {
  const Z: XY = [s.x, s.y],
    end = complexProduct(Z, s.k, s.theta),
    current = complexProduct(Z, s.k, s.theta, s.progress / 100),
    r = Math.hypot(...Z);
  return {
    extent: Math.max(3, r, r * s.k) * 1.24,
    paths: [
      path(
        curve((t) => complexProduct(Z, s.k, s.theta, t), 0, 1),
        'guide'
      ),
      path([origin, Z], 'main', true),
      path([origin, current], 'second', true),
    ],
    marks: [point(Z, 'z', 'z'), point(current, 'P'), point(origin, 'O')],
    results: [
      `z＝${complexText(Z)}　w＝${complexText(polarPoint(s.k, s.theta))}　wz＝${complexText(end)}`,
      `倍率 |w|＝${format(s.k)}、回転角の設定 ${format(s.theta)}°。現在 P＝${coord(current)}`,
      s.k * r === 0
        ? '積が 0 なので、その偏角は定まりません。'
        : '偏角は 360° の整数倍を加えても同じ点。破線は回転と拡大縮小の途中の軌跡です。',
    ],
  };
}
function complexText([x, y]: XY) {
  return format(x) + (Number(y.toFixed(4)) < 0 ? ' − ' : ' ＋ ') + format(Math.abs(y)) + 'i';
}
const planes: Experiment = {
  name: '円と直線の方程式',
  controls: planeControls,
  scene: equationScene,
  move: moveEquation,
};
export const seniorExperiments: Record<LabKind, Experiment> = {
  trig: {
    name: '単位円と三角比',
    controls: [range('angle', '角度 θ（度）', 45, -180, 180)],
    scene: trigScene,
    move: (s, _id, p) => {
      if (Math.hypot(...p) > 0.0001) s.angle = Math.round(degree(Math.atan2(p[1], p[0])));
    },
  },
  triangle: {
    name: '二辺と間の角',
    controls: [
      number('base', '辺 AB', 3, 0, 6),
      number('side', '辺 AC', 2.5, 0, 6),
      range('angle', '角 A（度）', 60, 0, 180),
    ],
    scene: triangleScene,
    move: (s, id, p) => {
      if (id === 'B') {
        s.base = clamp(round(p[0]), 0, 6);
        return;
      }
      s.side = clamp(round(Math.hypot(...p)), 0, 6);
      s.angle = clamp(Math.round(degree(Math.atan2(Math.max(0, p[1]), p[0]))), 0, 180);
    },
  },
  line: planes,
  circle: planes,
  vector: {
    name: '平面ベクトル',
    controls: [
      number('ux', 'u の x 成分', 3, -6, 6),
      number('uy', 'u の y 成分', 1, -6, 6),
      number('vx', 'v の x 成分', -1, -6, 6),
      number('vy', 'v の y 成分', 2, -6, 6),
    ],
    scene: vectorScene,
    move: (s, id, p) => {
      s[id + 'x'] = clamp(round(p[0]), -6, 6);
      s[id + 'y'] = clamp(round(p[1]), -6, 6);
    },
  },
  conic: {
    name: '二次曲線と焦点',
    controls: [
      select('mode', '曲線', ['楕円', '放物線', '双曲線']),
      number('a', 'a（放物線では焦点距離）', 2, 0.5, 4),
      number('b', 'b（楕円・双曲線）', 1, 0.5, 4),
      range('t', '曲線上を移動', 120, 0, 360),
    ],
    scene: conicScene,
  },
  space: {
    name: '空間ベクトルの正射影',
    controls: [
      number('x', 'x 成分', 3, -5, 5),
      number('y', 'y 成分', 2, -5, 5),
      number('z', 'z 成分', 2, -5, 5),
      range('view', '観察方向（度）', -35, -180, 180),
    ],
    scene: spaceScene,
  },
  integral: {
    name: '微分と積分の極限',
    controls: [
      select('mode', '対象', [
        '面積（長方形）',
        '回転体の体積（円柱）',
        '割線から接線へ',
        '符号付き面積',
      ]),
      number('end', '区間の右端・接点の x 座標 b', 1.5, 0, 2),
      range('n', '分割数 n（割線の間隔 1/n）', 5, 1, 48),
    ],
    scene: integralScene,
  },
  complex: {
    name: '複素数を掛けたときの回転と拡大',
    controls: [
      number('x', 'z の実部', 2, -4, 4),
      number('y', 'z の虚部', 1, -4, 4),
      number('k', '掛ける数の絶対値', 1.25, 0, 2, 0.05),
      range('theta', '掛ける数の偏角（度）', 90, -180, 180),
      range('progress', '回転と拡大の進み具合（％）', 100, 0, 100),
    ],
    scene: complexScene,
    move: (s, _id, p) => {
      s.x = clamp(round(p[0]), -4, 4);
      s.y = clamp(round(p[1]), -4, 4);
    },
  },
};
let instance = 0;
function controlsMarkup(items: Control[], id: string) {
  return items
    .map((c) => {
      const field = `${id}-${c.key}`;
      const input = c.choices
        ? `<select data-key="${c.key}" id="${field}">${c.choices.map((name, i) => `<option value="${i}">${name}</option>`).join('')}</select>`
        : `<input data-key="${c.key}" id="${field}" type="${c.range ? 'range' : 'number'}" min="${c.min}" max="${c.max}" step="${c.range ? c.step : 'any'}" value="${c.initial}">`;
      return `<div class="sen-lab-control"><label for="${field}">${c.label}${c.range ? ` <output data-value="${c.key}">${c.initial}</output>` : ''}</label>${input}</div>`;
    })
    .join('');
}
const box = 320,
  half = box / 2;
function projection(scene: Scene, kind: LabKind, s: State) {
  let center: XY = [0, 0];
  if (kind === 'integral')
    center = s.mode === 2 ? [s.end, s.end * s.end] : [s.end / 2, s.mode === 0 ? (s.end * s.end) / 2 : 0];
  const scale = kind === 'integral' && s.mode === 0 ? box / scene.extent : half / scene.extent;
  return {
    toSvg: (p: XY): XY => [half + (p[0] - center[0]) * scale, half - (p[1] - center[1]) * scale],
    fromSvg: (p: XY): XY => [center[0] + (p[0] - half) / scale, center[1] - (p[1] - half) / scale],
    scale,
  };
}
function svgContents(scene: Scene, kind: LabKind, s: State, id: string) {
  const { toSvg, scale } = projection(scene, kind, s);
  const digits = (n: number) => n.toFixed(2),
    pair = (p: XY) => toSvg(p).map(digits).join(',');
  const axes: string[] = [];
  if (!['space', 'triangle'].includes(kind)) {
    const [ox, oy] = toSvg(origin);
    axes.push(
      `<path class="sen-axis" d="M0 ${oy} H320 M${ox} 0 V320"/><text x="305" y="${clamp(oy - 7, 15, 311)}">x</text><text x="${clamp(ox + 8, 5, 304)}" y="15">y</text>`
    );
    const magnitude = 10 ** Math.floor(Math.log10(scene.extent)),
      t = scene.extent / magnitude;
    const interval = magnitude * (t > 5 ? 2 : t > 2 ? 1 : 0.5);
    for (let i = -9; i <= 9; i++) {
      if (i === 0) continue;
      const [x, y] = toSvg([i * interval, i * interval]);
      if (x > 4 && x < 316) axes.push(`<path class="sen-axis" d="M${x} ${oy - 3} v6"/>`);
      if (y > 4 && y < 316) axes.push(`<path class="sen-axis" d="M${ox - 3} ${y} h6"/>`);
    }
    if (ox + scale * interval < 292)
      axes.push(
        `<text class="sen-tick" x="${ox + scale * interval}" y="${clamp(oy + 15, 15, 309)}">${format(interval)}</text>`
      );
  }
  const markers = ['main', 'second'].map(
    (role) =>
      `<marker id="${id}-${role}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path class="sen-head-${role}" d="M0 0 L10 5 L0 10z"/></marker>`
  );
  const lines = scene.paths.map(
    (v) =>
      `<polyline class="sen-${v.role}" points="${v.points.map(pair).join(' ')}" ${v.arrow ? `marker-end="url(#${id}-${v.role})"` : ''}/>`
  );
  // Plain reference points paint behind movable points so overlapping handles stay usable.
  const marks = [...scene.marks].sort((a, b) => Number(!!a.handle) - Number(!!b.handle));
  const placed: XY[] = [];
  const dots = marks.map((m) => {
    const [x, y] = toSvg(m.at),
      handle = m.handle;
    let label: XY = [clamp(x + 8, 4, 285), clamp(y - 8, 14, 311)];
    for (
      let i = 0;
      placed.some((p) => Math.abs(p[0] - label[0]) < 14 && Math.abs(p[1] - label[1]) < 13) && i < 4;
      i++
    ) {
      label = [clamp(x + 8, 4, 285), clamp(y + 15 + 14 * i, 14, 311)];
    }
    placed.push(label);
    const interactive = handle
      ? ` tabindex="0" role="button" data-handle="${handle}" aria-label="点 ${m.name} を移動。矢印キーで調整"`
      : '';
    return `<g${interactive}>${handle ? `<circle class="sen-hit" cx="${x}" cy="${y}" r="24"/>` : ''}<circle class="sen-mark" cx="${x}" cy="${y}" r="${handle ? 4.7 : 2.5}"/><text x="${label[0]}" y="${label[1]}">${svgEscape(m.name)}</text></g>`;
  });
  return `<defs>${markers.join('')}</defs>${axes.join('')}${lines.join('')}${dots.join('')}`;
}
export function mountSeniorLab(host: HTMLElement, kind: LabKind): () => void {
  const spec = seniorExperiments[kind],
    state: State = Object.fromEntries(spec.controls.map((c) => [c.key, c.initial])),
    id = 'sen-lab-' + ++instance;
  const events = new AbortController(),
    options = { signal: events.signal };
  let scene = spec.scene(state),
    animation = 0,
    drag: { id: string; pointer: number; extent: number; offset: XY; convert: (p: XY) => XY } | undefined;
  host.innerHTML = `<section class="sen-lab" aria-labelledby="${id}-title"><h3 id="${id}-title">${spec.name}</h3><div class="sen-lab-layout"><div class="sen-lab-diagram"><svg viewBox="0 0 ${box} ${box}" role="group" aria-label="${spec.name} の操作図"></svg><div class="sen-lab-readings" aria-live="polite" aria-atomic="true"></div></div><div class="sen-lab-controls">${controlsMarkup(spec.controls, id)}${kind === 'complex' ? '<button type="button" data-play>回転と拡大を再生</button>' : ''}</div></div></section>`;
  const svg = host.querySelector('svg')!,
    readings = host.querySelector<HTMLElement>('.sen-lab-readings')!,
    play = host.querySelector<HTMLButtonElement>('[data-play]'),
    fields = Array.from(host.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-key]'));
  const resize = new ResizeObserver(() => {
    const matrix = svg.getScreenCTM();
    if (matrix && matrix.a > 0) svg.style.setProperty('--screen-hit-radius', (24 / matrix.a) + 'px');
  });
  resize.observe(svg);
  function update(active?: Element | null) {
    const focus = svg.contains(document.activeElement)
      ? document.activeElement?.getAttribute('data-handle')
      : null;
    scene = spec.scene(state);
    if (drag) scene.extent = drag.extent;
    svg.innerHTML = svgContents(scene, kind, state, id);
    readings.innerHTML = scene.results.map((t) => '<p>' + svgEscape(t) + '</p>').join('');
    for (const f of fields) {
      const key = f.dataset.key!,
        value = Number(state[key].toFixed(8));
      if (f !== active) {
        f.value = String(value);
        f.removeAttribute('aria-invalid');
      }
      const output = host.querySelector<HTMLOutputElement>(`[data-value="${key}"]`);
      if (output) output.value = String(value);
      if (kind === 'conic' && key === 'b') f.disabled = state.mode === 1;
    }
    if (focus) svg.querySelector<SVGElement>(`[data-handle="${focus}"]`)?.focus({ preventScroll: true });
  }
  function stopAnimation() {
    if (animation) cancelAnimationFrame(animation);
    animation = 0;
    if (play) play.textContent = '回転と拡大を再生';
  }
  for (const f of fields)
    f.addEventListener(
      'input',
      () => {
        const key = f.dataset.key!,
          c = spec.controls.find((item) => item.key === key)!;
        const v = Number(f.value);
        if (f.value.trim() === '' || !Number.isFinite(v) || v < c.min || v > c.max) {
          f.setAttribute('aria-invalid', 'true');
          readings.textContent = `${c.label}には ${c.min} から ${c.max} の数を入力してください。`;
          return;
        }
        f.removeAttribute('aria-invalid');
        stopAnimation();
        if ((kind === 'circle' || kind === 'line') && ['a', 'b', 'c'].includes(key)) {
          delete state.lx;
          delete state.mx;
        }
        state[key] = v;
        update(f);
      },
      options
    );
  function rememberAnchor(handle: string) {
    if ((kind !== 'circle' && kind !== 'line') || (handle !== 'L' && handle !== 'M')) return;
    const other = scene.marks.find((m) => m.handle === (handle === 'L' ? 'M' : 'L'));
    if (other) [state.fixedX, state.fixedY] = other.at;
  }
  function moved(handle: string, p: XY) {
    if (!spec.move) return;
    stopAnimation();
    spec.move(state, handle, p);
    update();
  }
  // Mobile browsers may start panning the enclosing SVG during a handle drag.
  // Preserve native scrolling everywhere else, including the graph background.
  svg.addEventListener(
    'touchstart',
    (e) => {
      if (e.cancelable && (e.target as Element).closest('[data-handle]')) e.preventDefault();
    },
    { ...options, passive: false }
  );
  svg.addEventListener(
    'pointerdown',
    (e) => {
      const handle = (e.target as Element).closest('[data-handle]')?.getAttribute('data-handle');
      if (!handle || !spec.move || drag || e.button !== 0) return;
      const matrix = svg.getScreenCTM();
      if (!matrix) return;
      const { fromSvg } = projection(scene, kind, state);
      const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
      const [x, y] = fromSvg([point.x, point.y]);
      // A finger can cover several points. Choose the nearest and preserve where it was held.
      const distance = (m: Mark) => Math.hypot(m.at[0] - x, m.at[1] - y);
      const movable = scene.marks.filter((m): m is Mark & { handle: string } => !!m.handle);
      const start = movable.find((m) => m.handle === handle);
      if (!start) return;
      const target = movable.reduce((near, m) => distance(m) < distance(near) ? m : near, start);
      e.preventDefault();
      rememberAnchor(target.handle);
      // Freeze the viewport transform at grab time, even when dragging changes the graph extent.
      drag = {
        id: target.handle,
        pointer: e.pointerId,
        extent: scene.extent,
        offset: [target.at[0] - x, target.at[1] - y],
        convert: fromSvg,
      };
      svg.setPointerCapture(e.pointerId);
    },
    options
  );
  svg.addEventListener(
    'pointermove',
    (e) => {
      if (!drag || drag.pointer !== e.pointerId) return;
      const matrix = svg.getScreenCTM();
      if (!matrix) return;
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
      const [x, y] = drag.convert([p.x, p.y]);
      moved(drag.id, [x + drag.offset[0], y + drag.offset[1]]);
    },
    options
  );
  const finish = (e: PointerEvent) => {
    if (drag?.pointer === e.pointerId) {
      drag = undefined;
      update();
    }
  };
  svg.addEventListener('pointerup', finish, options);
  svg.addEventListener('pointercancel', finish, options);
  svg.addEventListener('lostpointercapture', finish, options);
  svg.addEventListener(
    'keydown',
    (e) => {
      const handle = (e.target as Element).closest('[data-handle]')?.getAttribute('data-handle');
      const steps: Record<string, XY> = {
        ArrowUp: [0, 1],
        ArrowDown: [0, -1],
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
      };
      if (!handle || !steps[e.key]) return;
      const m = scene.marks.find((m) => m.handle === handle);
      if (!m) return;
      e.preventDefault();
      rememberAnchor(handle);
      if (kind === 'trig') {
        state.angle = clamp(
          state.angle + (['ArrowUp', 'ArrowRight'].includes(e.key) ? 1 : -1) * (e.shiftKey ? 10 : 1),
          -180,
          180
        );
        update();
        return;
      }
      const delta = scaled(steps[e.key], e.shiftKey ? 1 : 0.2);
      moved(handle, [m.at[0] + delta[0], m.at[1] + delta[1]]);
    },
    options
  );
  play?.addEventListener(
    'click',
    () => {
      if (animation) {
        stopAnimation();
        return;
      }
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        state.progress = 100;
        update();
        return;
      }
      const start = performance.now();
      state.progress = 0;
      play.textContent = '再生を止める';
      function tick(now: number) {
        state.progress = Math.min(100, Math.round((now - start) / 18));
        update();
        if (state.progress < 100) animation = requestAnimationFrame(tick);
        else stopAnimation();
      }
      animation = requestAnimationFrame(tick);
    },
    options
  );
  update();
  return () => {
    events.abort();
    resize.disconnect();
    stopAnimation();
    if (drag && svg.hasPointerCapture(drag.pointer)) svg.releasePointerCapture(drag.pointer);
    host.replaceChildren();
  };
}
