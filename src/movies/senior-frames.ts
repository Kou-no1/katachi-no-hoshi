import type { SeniorId } from './senior';
import { drawingPaint } from '../geometry/paints';

/** All model coordinates are Cartesian. Only the final projection in Plot flips y. */
type Point = [number, number];
const { ink, paper, blueWash: wash, annotation: orange, muted } = drawingPaint;
// Saturated strokes distinguish plotted quantities against the common paper and wash.
const blue = '#265e92',
  purple = '#674783';
const O: Point = [0, 0];
const rad = (deg: number) => (deg * Math.PI) / 180;
const fixed = (n: number, digits = 2) => String(Number(n.toFixed(digits)));
const fmtPoint = (p: Point) => p.map((x) => fixed(x, 3)).join(',');
const polar = (r: number, a: number): Point => [r * Math.cos(a), r * Math.sin(a)];
const lerp = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const shift = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]];
const length = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function text(x: number, y: number, label: string, size = 12, fill = ink, anchor = 'middle') {
  return `<text x="${fixed(x)}" y="${fixed(y)}" text-anchor="${anchor}" font-family="system-ui,sans-serif" font-weight="600" font-size="${size}" fill="${fill}" stroke="${paper}" stroke-width="2" paint-order="stroke">${label}</text>`;
}

class Plot {
  constructor(
    public x = 150,
    public y = 102,
    public scale = 24,
  ) {}
  screen([x, y]: Point): Point {
    return [this.x + x * this.scale, this.y - y * this.scale];
  }
  line(a: Point, b: Point, color = ink, dash = false, width = 2) {
    return `<path d="M${fmtPoint(this.screen(a))}L${fmtPoint(this.screen(b))}" fill="none" stroke="${color}" stroke-width="${width}"${dash ? ' stroke-dasharray="4 3"' : ''}/>`;
  }
  arrow(a: Point, b: Point, color = blue) {
    const [x, y] = this.screen(b),
      [sx, sy] = this.screen(a);
    const angle = Math.atan2(y - sy, x - sx);
    const wing = (d: number): Point => [x - 7 * Math.cos(angle + d), y - 7 * Math.sin(angle + d)];
    return (
      this.line(a, b, color, false, 2.8) +
      `<path d="M${fmtPoint(wing(-0.45))}L${x},${y}L${fmtPoint(wing(0.45))}" fill="none" stroke="${color}" stroke-width="2.8"/>`
    );
  }
  axes(x1: number, x2: number, y1: number, y2: number, labels: [string, string] = ['x', 'y']) {
    const xr = this.screen([x2, 0]),
      yt = this.screen([0, y2]);
    return (
      this.line([x1, 0], [x2, 0], muted, false, 1) +
      this.line([0, y1], [0, y2], muted, false, 1) +
      text(xr[0] - 3, xr[1] + 15, labels[0], 11) +
      text(yt[0] - 10, yt[1] + 8, labels[1], 11)
    );
  }
  label(a: Point, label: string, dx = 0, dy = -8, color = ink) {
    const [x, y] = this.screen(a);
    return text(x + dx, y + dy, label, 12, color);
  }
  point(a: Point, label = '', dx = 0, dy = -8) {
    const [x, y] = this.screen(a);
    return (
      `<circle cx="${fixed(x, 3)}" cy="${fixed(y, 3)}" r="3.2" fill="${orange}" stroke="${paper}" stroke-width="1"/>` +
      (label ? this.label(a, label, dx, dy) : '')
    );
  }
  circle(o: Point, r: number, color = ink) {
    const [x, y] = this.screen(o);
    return `<circle cx="${fixed(x)}" cy="${fixed(y)}" r="${fixed(r * this.scale, 3)}" fill="none" stroke="${color}" stroke-width="1.8"/>`;
  }
  poly(points: Point[], fill = 'none', stroke = ink) {
    return `<polygon points="${points.map((p) => fmtPoint(this.screen(p))).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="1.7"/>`;
  }
  curve(f: (u: number) => Point, from: number, to: number, color = blue, steps = 60) {
    const points = Array.from({ length: steps + 1 }, (_, i) =>
      fmtPoint(this.screen(f(from + ((to - from) * i) / steps))),
    );
    return `<polyline points="${points.join(' ')}" stroke="${color}" stroke-width="2.3" fill="none"/>`;
  }
}

// Independent model functions are shared by the renderer and numeric regression checks.
export function rotatingChord(t: number) {
  const angle = (t * Math.PI) / 2,
    u = Math.cos(angle),
    v = Math.sin(angle);
  // Circle x²+y²=9, inner point (-1,0). Solve (-1+su)²+(sv)²=9.
  const root = Math.sqrt(u * u + 8);
  const near = root - u,
    far = root + u;
  return { near, far, a: [-1 - near * u, -near * v] as Point, b: [-1 + far * u, far * v] as Point };
}
export function leftSquareSum(n: number) {
  return ((n - 1) * (2 * n - 1)) / (6 * n * n);
}

export function seniorDrawing(id: SeniorId, t: number, chapter: number): string {
  const formula = (s: string) =>
    chapter < 3 ? '' : '<g data-film-formula>' + text(150, 207, s, 15) + '</g>';
  switch (id) {
    case 'hs1-ratio': {
      const k = 1 + t,
        g = new Plot(39, 165, 23),
        top: Point = [4 * k, 3 * k];
      return (
        g.poly([O, [4, 0], [4, 3]], 'none', muted) +
        g.poly([O, [4 * k, 0], top], 'none', blue) +
        g.point(top) +
        g.label([2 * k, 0], fixed(4 * k), 0, 15) +
        g.label([4 * k, 1.5 * k], fixed(3 * k), 18, 0) +
        g.label([2 * k, 1.5 * k], fixed(5 * k), -8, -6) +
        formula(`sin θ = ${fixed(3 * k)} / ${fixed(5 * k)} = 3/5`)
      );
    }
    case 'hs2-unit-circle':
    case 'hsc-dot': {
      const dot = id === 'hsc-dot',
        g = new Plot(dot ? 123 : 150, 106, dot ? 57 : 74);
      const deg = 30 + 120 * t,
        a = polar(1, rad(deg)),
        foot: Point = [a[0], 0];
      let diagram =
        g.axes(-1.55, dot ? 2.5 : 1.55, -1.1, 1.28) +
        g.circle(O, 1, muted) +
        g.curve((s) => polar(0.28, s), 0, rad(deg), purple, 24) +
        g.line(a, foot, orange, true) +
        g.arrow(O, a, blue) +
        g.point(a);
      diagram += dot ? g.arrow(O, [2, 0], ink) : g.line(O, foot, orange, false, 3);
      diagram += g.label(a, fixed(deg, 0) + '°', a[0] >= 0 ? 17 : -17, -6);
      return (
        diagram +
        formula(
          dot ? `a · b = 2 cos θ ≈ ${fixed(2 * a[0])}` : `(cos θ, sin θ) ≈ (${fixed(a[0])}, ${fixed(a[1])})`,
        )
      );
    }
    case 'hs1-sine-rule':
    case 'hsa-tangent-chord': {
      const tangent = id === 'hsa-tangent-chord',
        g = new Plot(150, 104, 69);
      const a = polar(1, rad(-90)),
        b = polar(1, rad(-30)),
        c = polar(1, rad(67 + 85 * t));
      return (
        g.circle(O, 1) +
        g.poly([a, b, c]) +
        g.line(a, b, orange, false, 3) +
        g.line(O, a, muted, true) +
        g.line(O, b, muted, true) +
        (tangent ? g.line([-1.72, -1], [1.72, -1], blue) : g.point(O, 'O', -10, -4)) +
        g.point(a, 'A', 0, 15) +
        g.point(b, 'B', 13, 5) +
        g.point(c, 'P', 0, -7) +
        formula(tangent ? '∠APB = 30°　接線と弦の角 = 30°' : 'AB / sin ∠APB = 1 / sin 30° = 2R')
      );
    }
    case 'hs1-area':
    case 'hs1-cosine-rule': {
      const area = id === 'hs1-area',
        g = new Plot(68, 161, 36),
        theta = rad((area ? 30 : 60) + (area ? 60 : 30) * t);
      const a = polar(3, theta),
        foot: Point = [a[0], 0],
        base: Point = [4, 0],
        value = area ? 2 * a[1] : length(base, a);
      return (
        g.poly([O, base, a], wash) +
        g.line(a, foot, orange, true) +
        g.curve((s) => polar(0.49, s), 0, theta, purple, 24) +
        g.label(O, fixed((theta * 180) / Math.PI, 0) + '°', 26, -10) +
        g.label([2, 0], '4', 0, 15) +
        g.label(lerp(O, a, 0.55), '3', -10, 0) +
        formula(
          area
            ? 'S = ½ × 4 × 3 sin θ ≈ ' + fixed(value)
            : 'c² = 4² + 3² − 24 cos θ ≈ ' + fixed(value * value),
        )
      );
    }
    case 'hsa-centroid': {
      const k = chapter === 4 ? 1 : chapter === 5 ? 3 : Math.min(4, Math.floor(5 * t));
      // 3-4-5 halves of an isosceles triangle. The A-excircle lies below BC.
      const g = k === 4 ? new Plot(150, 69, 9) : k === 2 ? new Plot(150, 119, 25) : new Plot(150, 155, 29);
      const a: Point = [0, 4],
        b: Point = [-3, 0],
        c: Point = [3, 0];
      let drawing = g.poly([a, b, c]) + g.point(a, 'A') + g.point(b, 'B', -10, 6) + g.point(c, 'C', 10, 6);
      const centers: Point[] = [
        [0, 4 / 3],
        [0, 1.5],
        [0, 7 / 8],
        [0, 9 / 4],
        [0, -6],
      ];
      const names = ['重心 G', '内心 I', '外心 O', '垂心 H', '傍心 J'];
      const center = centers[k];
      if (k === 0) drawing += g.line(b, lerp(a, c, 0.5), blue) + g.line(c, lerp(a, b, 0.5), blue);
      if (k === 1 || k === 4)
        drawing +=
          g.line(b, center, blue) + g.line(c, center, blue) + g.circle(center, k === 1 ? 1.5 : 6, orange);
      if (k === 2)
        drawing +=
          g.circle(center, 25 / 8, blue) +
          g.line(center, lerp(a, c, 0.5), orange, true) +
          g.line(center, lerp(a, b, 0.5), orange, true);
      if (k === 3) drawing += g.line(b, [0.84, 2.88], blue) + g.line(c, [-0.84, 2.88], blue);
      if (k === 4) drawing += g.line(b, [-7, -16 / 3], muted, true) + g.line(c, [7, -16 / 3], muted, true);
      return drawing + g.line(a, center, purple, true) + g.point(center) + formula(names[k]);
    }
    case 'hsa-ceva': {
      const g = new Plot(50, 161, 31),
        a: Point = [2, 4],
        b: Point = [0, 0],
        c: Point = [6, 0],
        d = lerp(b, c, 0.5);
      return (
        g.poly([a, b, c]) +
        g.line(b, lerp(a, c, 0.5), muted) +
        g.line(c, lerp(a, b, 0.5), muted) +
        g.line(a, lerp(a, d, t), orange, false, 3) +
        g.point(a, 'A') +
        g.point(b, 'B', -8, 12) +
        g.point(c, 'C', 8, 12) +
        g.point(d, 'D', 0, 14) +
        g.point([8 / 3, 4 / 3], 'G', 12, 3) +
        formula('BD/DC × CE/EA × AF/FB = 1') +
        g.point(lerp(a, c, 0.5), 'E', 13, 0) +
        g.point(lerp(a, b, 0.5), 'F', -12, 0)
      );
    }
    case 'hsa-menelaus': {
      // Use BD/DC = 1, CE/EA = 3, AF/FB = 1/3, with E external: E=(0,-2).
      const g = new Plot(95, 131, 22),
        a: Point = [0, 0],
        b: Point = [4, 0],
        c: Point = [0, 4],
        d: Point = [2, 2],
        e: Point = [0, -2],
        f: Point = [1, 0];
      return (
        g.poly([a, b, c]) +
        g.line(a, e, muted, true) +
        g.line(e, lerp(e, [2.5, 3], t), orange, false, 3) +
        g.point(a, 'A', -12, 0) +
        g.point(b, 'B', 11, 8) +
        g.point(c, 'C', 0, -6) +
        g.point(d, 'D', 10, -4) +
        g.point(e, 'E', -12, 0) +
        g.point(f, 'F', 8, 14) +
        formula('BD/DC × CE/EA × AF/FB = 1 × 3 × ⅓')
      );
    }
    case 'hsa-power-chords': {
      const g = new Plot(150, 103, 25),
        { near, far, a, b } = rotatingChord(t),
        pivot: Point = [-1, 0];
      return (
        g.circle(O, 3) +
        g.line([-3, 0], [3, 0], muted, true) +
        g.line(a, b, blue) +
        g.point(pivot, 'P', -10, -4) +
        g.point(a, 'A', 0, 14) +
        g.point(b, 'B', 8, -4) +
        formula(`PA × PB ≈ ${fixed(near)} × ${fixed(far)}　(積 = 8)`)
      );
    }
    case 'hs2-line': {
      const g = new Plot(110, 140, 27),
        m = t,
        b: Point = [2, 1 + 2 * m];
      return (
        g.axes(-2.6, 4.5, -1, 4.4) +
        g.line([-2, 1 - 2 * m], [3, 1 + 3 * m], blue) +
        g.line([0, 1], [2, 1], orange, true) +
        g.line([2, 1], b, orange, true) +
        g.point([0, 1], '(0,1)', -21, -7) +
        g.point(b, '(2,' + fixed(b[1]) + ')', 17, -6) +
        formula('y = ' + fixed(m) + 'x + 1')
      );
    }
    case 'hs2-circle': {
      const g = new Plot(133, 117, 26),
        a: Point = [t, t],
        b = shift(a, polar(2, rad(35)));
      return (
        g.axes(-3.5, 4.3, -2.4, 3.5) +
        g.circle(a, 2, blue) +
        g.point(a, 'C', -9, 12) +
        g.line(a, b, orange) +
        g.point(b, 'P', 10, -5) +
        formula(`(x − ${fixed(t)})² + (y − ${fixed(t)})² = 4`)
      );
    }
    case 'hs2-locus': {
      const g = new Plot(150, 100, 29),
        a: Point = [-2, 0],
        b: Point = [2, 0],
        q: Point = [0, -2 + 4 * t];
      return (
        g.axes(-3.6, 3.6, -2.6, 2.7) +
        g.line([0, -2.6], [0, 2.7], blue) +
        g.line(q, a, orange) +
        g.line(q, b, purple, true) +
        g.point(a, 'A', 0, 16) +
        g.point(b, 'B', 0, 16) +
        g.point(q, 'P', 12, -4) +
        formula('PA = PB ≈ ' + fixed(length(q, a)) + '　　x = 0')
      );
    }
    case 'hs2-region': {
      const g = new Plot(114, 135, 21),
        q: Point = [2 * t, 2 * t];
      return (
        g.poly(
          [
            [-3, -2],
            [4, -2],
            [-2, 4],
            [-3, 4],
          ],
          wash,
          'none',
        ) +
        g.axes(-3, 4.5, -2, 4) +
        g.line([-2, 4], [4, -2], blue) +
        g.point(q, 'P', 10, -8) +
        g.label([1.6, 0.4], 'x + y = 2', 32, 10) +
        formula('x + y = ' + fixed(4 * t) + (4 * t <= 2 ? ' ≤ 2　内側・境界' : ' > 2　外側'))
      );
    }
    case 'hs2-graph': {
      const l = new Plot(56, 110, 35),
        g = new Plot(111, 110, 25.7),
        a = 2 * Math.PI * t,
        q = polar(1, a);
      return (
        l.circle(O, 1) +
        l.axes(-1.24, 1.24, -1.4, 1.4) +
        l.line(O, q, blue) +
        l.point(q) +
        g.axes(0, 6.7, -1.6, 1.6, ['θ', 'sin θ']) +
        g.curve((x) => [x, Math.sin(x)], 0, a, blue) +
        g.point([a, Math.sin(a)]) +
        g.label([Math.PI, 0], 'π', 0, 14) +
        g.label([2 * Math.PI, 0], '2π', 0, 14) +
        formula(`θ = ${fixed(360 * t, 0)}°　　sin θ ≈ ${fixed(q[1])}`)
      );
    }
    case 'hs3-tangent': {
      const g = new Plot(107, 155, 32),
        h = 1 - t,
        a: Point = [1, 1],
        b: Point = [1 + h, (1 + h) ** 2],
        m = 2 + h;
      return (
        g.axes(-2.2, 3.2, -0.8, 4.4) +
        g.curve((x) => [x, x * x], -2, 2.08) +
        g.line([0.22, 1 - 0.78 * m], [2.03, 1 + 1.03 * m], orange) +
        g.point(a, 'A', -12, -5) +
        (t < 1 ? g.point(b, 'B', 13, 0) : '') +
        formula(t < 1 ? 'h = ' + fixed(h) + '　割線の傾き = ' + fixed(m) : 'h → 0　　接線 y = 2x − 1')
      );
    }
    case 'hs3-integral': {
      const g = new Plot(72, 157, 119),
        n = 2 + Math.floor(14 * t);
      const rects = Array.from({ length: n }, (_, i) => {
        const x = i / n,
          h = x * x;
        return g.poly(
          [
            [x, 0],
            [(i + 1) / n, 0],
            [(i + 1) / n, h],
            [x, h],
          ],
          wash,
          blue,
        );
      }).join('');
      return (
        rects +
        g.axes(-0.15, 1.38, -0.1, 1.18) +
        g.curve((x) => [x, x * x], 0, 1, orange) +
        g.label([1, 0], '1', 0, 14) +
        formula(`n = ${n}　左端の和 ≈ ${fixed(leftSquareSum(n), 4)}　面積 = ⅓`)
      );
    }
    case 'hs3-revolution': {
      const n = 2 + Math.floor(10 * t),
        g = new Plot(45, 105, 1);
      let discs = '';
      for (let i = 1; i <= n; i++) {
        const u = i / n,
          left = (190 * (i - 1)) / n,
          right = 190 * u,
          radius = 67 * u;
        discs +=
          g.line([left, radius], [right, radius], blue, false, 1) +
          g.line([left, -radius], [right, -radius], blue, false, 1) +
          `<ellipse cx="${45 + right}" cy="105" rx="${12 * u}" ry="${radius}" fill="none" stroke="${i === n ? orange : blue}" stroke-width="1.3"/>`;
      }
      const upper = (Math.PI * (n + 1) * (2 * n + 1)) / (6 * n * n);
      return (
        g.line([0, 0], [190, 67]) +
        g.line([0, 0], [190, -67]) +
        g.line([-9, 0], [215, 0], muted, true) +
        discs +
        formula(chapter >= 5 ? 'V = ∫₀¹ πx² dx = π/3' : `円板 ${n} 枚　右端の和 ≈ ${fixed(upper, 3)}`)
      );
    }
    case 'hsc-add': {
      const g = new Plot(112, 145, 31),
        a: Point = [2, 1],
        b: Point = [-1, 2],
        tail = lerp(O, a, t);
      return (
        g.axes(-2.4, 3.6, -0.8, 3.8) +
        g.arrow(O, a) +
        g.arrow(tail, shift(tail, b), orange) +
        g.label(lerp(O, a, 0.55), 'a', 2, 14) +
        g.label(shift(tail, lerp(O, b, 0.55)), 'b', 10, 0) +
        (t === 1 ? g.arrow(O, [1, 3], purple) + g.label([0.5, 1.5], 'a+b', -13, -3) : '') +
        formula('(2, 1) + (−1, 2) = (1, 3)')
      );
    }
    case 'hsc-space': {
      const g = new Plot(78, 144, 27),
        proj = (x: number, y: number, z: number): Point => [x + y * 0.75, z + y * 0.48];
      const a = proj(2, 0, 0),
        b = proj(2, 1, 0),
        c = proj(2, 1, 3),
        k = 3 * t;
      return (
        g.line(O, proj(3.8, 0, 0), muted) +
        g.label(proj(3.8, 0, 0), 'x', 6, 4) +
        g.line(O, proj(0, 3.1, 0), muted) +
        g.label(proj(0, 3.1, 0), 'y') +
        g.line(O, proj(0, 0, 4.2), muted) +
        g.label(proj(0, 0, 4.2), 'z') +
        g.line(O, lerp(O, a, Math.min(1, k)), blue) +
        (k > 1 ? g.line(a, lerp(a, b, Math.min(1, k - 1)), orange) : '') +
        (k > 2 ? g.line(b, lerp(b, c, k - 2), purple) : '') +
        (k === 3 ? g.arrow(O, c, ink) + g.point(c, 'P') : '') +
        formula('OP² = 2² + 1² + 3² = 14')
      );
    }
    case 'hsc-ellipse': {
      const g = new Plot(150, 100, 30),
        theta = ((1 - t) * Math.PI) / 2;
      const at = (a: number): Point => [3 * Math.cos(a), Math.sqrt(5) * Math.sin(a)],
        q = at(theta),
        a: Point = [-2, 0],
        b: Point = [2, 0];
      return (
        g.curve(at, 0, 2 * Math.PI, blue, 100) +
        g.line(a, q, orange) +
        g.line(q, b, purple, true) +
        g.point(a, 'F₁', 0, 17) +
        g.point(b, 'F₂', 0, 17) +
        g.point(q, 'P', 10, -7) +
        formula('PF₁ + PF₂ ≈ ' + fixed(length(a, q)) + ' + ' + fixed(length(b, q)) + ' = 6')
      );
    }
    case 'hsc-parabola': {
      const g = new Plot(150, 125, 30),
        x = -2 + 4 * t,
        q: Point = [x, (x * x) / 4],
        f: Point = [0, 1],
        foot: Point = [x, -1];
      return (
        g.axes(-3.5, 3.6, -1.5, 3.5) +
        g.curve((u) => [u, (u * u) / 4], -3.2, 3.2) +
        g.line([-3.5, -1], [3.5, -1], ink) +
        g.label([3.2, -1], '準線', 0, 15) +
        g.line(q, f, orange) +
        g.line(q, foot, purple, true) +
        g.point(f, 'F', -10, -6) +
        g.point(q, 'P', 9, -8) +
        g.point(foot, 'H', -10, 15) +
        formula(`PF = PH = ${fixed(q[1] + 1)}　　x² = 4y`)
      );
    }
    case 'hsc-hyperbola': {
      const g = new Plot(150, 108, 24),
        at = (u: number, sign: number): Point => [sign * Math.cosh(u), Math.sqrt(3) * Math.sinh(u)];
      const q = at(t * 1.15, 1),
        a: Point = [-2, 0],
        b: Point = [2, 0];
      return (
        g.axes(-4, 4, -2.9, 3.15) +
        g.curve((u) => at(u, 1), -1.25, 1.25) +
        g.curve((u) => at(u, -1), -1.25, 1.25) +
        g.line(a, q, orange) +
        g.line(b, q, purple, true) +
        g.point(a, 'F₁', -7, 16) +
        g.point(b, 'F₂', 8, 16) +
        g.point(q, 'P', 10, -5) +
        g.point(at(t * 1.15, -1)) +
        formula('|PF₁ − PF₂| ≈ |' + fixed(length(a, q)) + ' − ' + fixed(length(b, q)) + '| = 2')
      );
    }
    case 'hsc-complex-product': {
      const g = new Plot(140, 115, 32),
        a: Point = [2, 1],
        theta = Math.atan2(1, 2),
        q = polar(Math.sqrt(5), theta + (t * Math.PI) / 2);
      return (
        g.axes(-3, 3.5, -1.7, 3, ['Re', 'Im']) +
        g.curve((u) => polar(Math.sqrt(5), u), theta, theta + (t * Math.PI) / 2, orange) +
        g.line(O, a, muted, true) +
        g.arrow(O, q, blue) +
        g.point(q) +
        formula(t === 1 ? 'i(2 + i) = −1 + 2i' : '回転 ' + fixed(t * 90, 0) + '°　　|z| = √5')
      );
    }
  }
}
