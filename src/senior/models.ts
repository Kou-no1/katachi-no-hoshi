import { arc, figure, type Figure, type XY } from '../junior/figures';
import type { Answer, LabKind, SeniorFamily, SeniorQuestion } from './types';

export const scalar = (n: number | string): Answer => ({ kind: 'scalar', value: String(n) });
export const tuple = (...v: (number | string)[]): Answer => ({ kind: 'tuple', values: v.map(String) });
export const roots = (...v: (number | string)[]): Answer => ({ kind: 'set', values: v.map(String) });
export const choice = (value: string, ...others: string[]): Answer => ({
  kind: 'choice',
  value,
  choices: [...others, value],
});
export const question = (
  given: string,
  ask: string,
  f: Figure,
  answer: Answer,
  hint: string,
  reason: string
): SeniorQuestion => ({ given, ask, figure: f, answer, hint, reason });
export function family(
  id: string,
  title: string,
  topic: string,
  lab: LabKind,
  parent: string | string[],
  make: SeniorFamily['make'],
  assessment: SeniorFamily['assessment'] = 'graded'
): SeniorFamily {
  return {
    id,
    title,
    topic,
    lab,
    prerequisites: Array.isArray(parent) ? parent : [parent],
    make,
    assessment,
  };
}
export function plane(
  description: string,
  points: Record<string, XY>,
  paths: string[] = [],
  curves: XY[][] = []
): Figure {
  const f = figure(description, points, paths);
  const world = [...Object.values(points), ...curves.flat()];
  const extent = (i: 0 | 1) => [
    Math.min(0, ...world.map((p) => p[i])) - 0.6,
    Math.max(0, ...world.map((p) => p[i])) + 0.6,
  ];
  const [left, right] = extent(0),
    [bottom, top] = extent(1);
  f.axes = { x: [left, right], y: [bottom, top] };
  f.curves = [
    {
      axis: true,
      points: [
        [left, 0],
        [right, 0],
      ],
    },
    {
      axis: true,
      points: [
        [0, bottom],
        [0, top],
      ],
    },
    ...curves.map((points) => ({ points })),
  ];
  return f;
}
export const plot = (fn: (x: number) => number, a: number, b: number): XY[] =>
  Array.from({ length: 65 }, (_, i) => {
    const x = a + ((b - a) * i) / 64;
    return [x, fn(x)];
  });
export function ring(x: number, y: number, r: number, p: Record<string, XY> = {}, paths: string[] = []) {
  return plane('円の中心 O と座標軸', { O: [x, y], ...p }, paths, [arc([x, y], r, r)]);
}
export const linePlot = (slope: number, intercept: number) =>
  plane(
    '一次関数のグラフ',
    { B: [0, intercept], P: [2, 2 * slope + intercept] },
    [],
    [plot((x) => slope * x + intercept, -2, 3)]
  );
export const wave = (a: number, b = 1) =>
  plane(
    '横軸が角、縦軸が正弦の値のグラフ',
    {},
    [],
    [plot((x) => a * Math.sin(b * x), 0, (2 * Math.PI) / b)]
  );
