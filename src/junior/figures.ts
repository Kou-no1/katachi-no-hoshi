import { svgEscape } from '../geometry/diagram';
import {arrowTip,coordinateTicks,type Axes} from '../geometry/coordinate-overlay';
export type XY = [number, number];
export interface Figure {
  description: string;
  points: Record<string, XY>;
  outline: string[];
  guides: string[];
  labels: string;
  focus: string[];
  axes?: Axes;
  arrows?: string[];
  curves: { points: XY[]; guide?: boolean; axis?:boolean; region?:'open'|'closed' }[];
}
export function figure(
  description: string,
  points: Record<string, XY>,
  outline: string[],
  guides: string[] = [],
  labels = Object.keys(points).join(''),
  focus: string[] = []
): Figure {
  return { description, points, outline, guides, labels, focus, curves: [] };
}
export function arc(center: XY, rx: number, ry: number, from = 0, to = 360): XY[] {
  return Array.from({ length: 49 }, (_, i) => {
    const a = ((from + ((to - from) * i) / 48) * Math.PI) / 180;
    return [center[0] + rx * Math.cos(a), center[1] + ry * Math.sin(a)];
  });
}
export function polar(degree: number, radius = 1, center: XY = [0, 0]): XY {
  const rad = (degree * Math.PI) / 180;
  return [center[0] + radius * Math.cos(rad), center[1] + radius * Math.sin(rad)];
}
export function triangle(b: number, h: number, x = 0): Figure {
  return figure(
    '三角形ABC',
    { A: [x, h], B: [0, 0], C: [b, 0], H: [x, 0] },
    ['ABCA'],
    ['AH'],
    'ABC',
    ['BC', 'AH']
  );
}
export function block(w: number, d: number, h: number): Figure {
  const dx = d * 0.52,
    dy = d * 0.38;
  return figure(
    'ABCD が底面、EFGH が上面。AE、BF、CG、DH は底面に垂直。',
    {
      A: [0, 0],
      B: [w, 0],
      C: [w + dx, dy],
      D: [dx, dy],
      E: [0, h],
      F: [w, h],
      G: [w + dx, dy + h],
      H: [dx, dy + h],
    },
    ['ABC', 'AEFB', 'EFGHE', 'CG', 'AD', 'DC', 'DH'],
    [],
    'ABCDEFGH'
  );
}
export function cylinder(r: number, h: number, cone = false): Figure {
  const points: Record<string, XY> = {
    O: [0, 0],
    A: [r, 0],
    P: [0, h],
    L: [-r, 0],
    T: [r, h],
    S: [-r, h],
  };
  const f = figure(
    cone ? '円錐の底面の中心は O、頂点は P。' : '円柱の底面の中心は O、上面の中心は P。',
    points,
    cone ? ['LPA'] : ['LS', 'AT'],
    ['OA', 'OP'],
    'OAP',
    ['OA', 'OP']
  );
  f.curves.push({ points: arc([0, 0], r, r * 0.21) });
  if (!cone) f.curves.push({ points: arc([0, h], r, r * 0.21) });
  return f;
}
export function pair(scale = 1, flipped = false, h = 3, base = 4): Figure {
  const offset = base * 1.2 + 1,
    sign = flipped ? -1 : 1;
  const xx = flipped ? offset + base * scale : offset;
  return figure(
    '三角形ABC と三角形DEF',
    {
      A: [0, 0],
      B: [base, 0],
      C: [0.7, h],
      D: [xx, 0],
      E: [xx + sign * scale * base, 0],
      F: [xx + sign * scale * 0.7, scale * h],
    },
    ['ABCA', 'DEFD'],
    ['AB', 'DE'],
    'ABCDEF',
    ['AC', 'DF']
  );
}
export function circleFigure(theta: number, showSecond = false): Figure {
  const points: Record<string, XY> = {
    O: [0, 0],
    A: polar(90 + theta / 2),
    B: polar(90 - theta / 2),
    P: polar(245),
    Q: polar(297),
  };
  const f = figure(
    '円Oに A、B、P がある。P は小さい弧ABの外にある。',
    points,
    showSecond ? ['APB', 'AQB'] : ['APB'],
    ['AOB'],
    showSecond ? 'OABPQ' : 'OABP',
    ['OA', 'OB']
  );
  f.curves.push({ points: arc([0, 0], 1, 1) });
  return f;
}
export function drawFigure(f: Figure, step = 0): string {
  const world = [...Object.values(f.points), ...f.curves.flatMap((c) => c.points)];
  const xs = world.map((p) => p[0]),
    ys = world.map((p) => p[1]);
  const xmin = Math.min(...xs),
    xmax = Math.max(...xs),
    ymin = Math.min(...ys),
    ymax = Math.max(...ys);
  const scale = Math.min(258 / Math.max(xmax - xmin, 0.01), 143 / Math.max(ymax - ymin, 0.01));
  const sx = (x: number) => 160 + (x - (xmin + xmax) / 2) * scale,
    sy = (y: number) => 101 - (y - (ymin + ymax) / 2) * scale;
  const points = (p: XY[]) => p.map(([x, y]) => sx(x).toFixed(2) + ',' + sy(y).toFixed(2)).join(' ');
  function trace(p: XY[], cls: string) {
    return '<polyline class="' + cls + '" points="' + points(p) + '"/>';
  }
  const line = (names: string, cls: string) =>
    trace(
      [...names].map((n) => f.points[n]),
      cls
    );
  const base = f.outline.map((path) => line(path, 'jr-stroke')).join('');
  const curves = f.curves
    .filter((c) => !c.guide || step > 0)
    .map((c) => trace(c.points, c.axis?'hs-axis':c.region?'hs-region '+c.region:c.guide ? 'jr-guide' : 'jr-stroke'))
    .join('');
  const guides = step > 0 ? f.guides.map((path) => line(path, 'jr-guide')).join('') : '';
  const focus = step === 2 ? f.focus.map((path) => line(path, 'jr-focus')).join('') : '';
  const labels = [...f.labels]
    .map((name, i) => {
      const [x, y] = f.points[name],
        posX = sx(x),
        posY = sy(y);
      const nearTop = posY < 100;
      const offY = nearTop ? -8 : 16;
      const offX = posX < 157 ? -7 : posX > 163 ? 7 : i % 2 ? 5 : -5;
      return (
        '<circle class="jr-point" cx="' +
        posX +
        '" cy="' +
        posY +
        '" r="2.8"/><text x="' +
        (posX + offX) +
        '" y="' +
        (posY + offY) +
        '">' +
        svgEscape(name) +
        '</text>'
      );
    })
    .join('');
  return (
    '<svg class="jr-figure" viewBox="0 0 320 204" role="img" aria-label="' +
    svgEscape(f.description) +
    '"><title>' +
    svgEscape(f.description) +
    '</title>' +
    (f.axes ? curves + base : base + curves) +
    (f.axes ? coordinateTicks(f.axes,sx,sy,Object.values(f.points)) : '') +
    (f.arrows ?? []).map(path=>arrowTip(f.points[path[0]],f.points[path[1]],sx,sy)).join('') +
    guides +
    focus +
    labels +
    '</svg>'
  );
}
