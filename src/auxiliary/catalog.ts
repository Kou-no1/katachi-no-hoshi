import { activities } from './activities';
import { middle } from './middle';
import { advanced } from './advanced';
import { makeFigure } from './figures';
import type { AuxProblem } from './types';

const levels = [...activities, ...middle, ...advanced];
const topics = [
  '点と点を結ぶ',
  '隠れた図形',
  '面積を分ける',
  '高さと角度',
  '平行線と角',
  '合同',
  '相似',
  '直角三角形',
  '円の性質',
  '解法を組み合わせる',
];
const grades = ['小4', '小5', '小5', '小6', '中2', '中2', '中3', '中3', '中3', '中3'];
const prerequisites = [
  'el-split-floor',
  'el-hidden-triangles',
  'el-split-floor',
  'jr-perpendicular',
  'jr-corresponding-angles',
  'jr-correspondence',
  'jr-similar',
  'jr-pythagoras',
  'jr-inscribed',
  'jr-proof',
];
export const AUX_TASKS = levels.flatMap((items, l) =>
  items.map((spec, i) => ({
    id: 'aux-' + String(l + 1).padStart(2, '0') + '-' + String(i + 1).padStart(2, '0'),
    title: spec.title,
    grade: grades[l],
    topic: topics[l],
    level: l + 1,
    version: 1,
    variantCount: 8,
    prerequisiteIds: [prerequisites[l]],
  }))
);
const specs = new Map(AUX_TASKS.map((t, i) => [t.id, levels[t.level - 1][i % 6]]));
export function makeAuxProblem(id: string, rawSeed: number): AuxProblem {
  const spec = specs.get(id);
  if (!spec) throw new RangeError('Unknown auxiliary problem');
  const seed = ((Math.trunc(Number.isFinite(rawSeed) ? rawSeed : 0) % 8) + 8) % 8,
    unitScale = 1 + Math.floor(seed / 2);
  const expand = (s: string) =>
    s.replace(/\{([\d.]+)(²?)\}/g, (_, n, p) =>
      String(Number((Number(n) * unitScale ** (p ? 2 : 1)).toFixed(4)))
    );
  const solutions: AuxProblem['solutions'] = spec.lines.split('|').map((solution) => ({
    segments: solution.split(' ').map((pair) => [pair[0], pair[1]] as [string, string]),
    reason: spec.why,
  }));
  if (id === 'aux-04-02')
    solutions[0].heightBetween = [
      ['A', 'B'],
      ['D', 'C'],
    ];
  const anchors = [...new Set([...spec.points, ...solutions.flatMap((sol) => sol.segments.flat())])];
  const diagram = makeFigure(spec.fig, anchors, spec.drawn.split(' ').filter(Boolean), seed);
  const [fact, other] = spec.facts.split('|');
  const flip = (seed + AUX_TASKS.findIndex((t) => t.id === id)) % 2;
  const choices = (yes: string, no: string, reversed: number) => (reversed ? [no, yes] : [yes, no]);
  const discovered = (Math.floor(seed / 2) + Number(id.slice(-2))) % 2;
  const lines = solutions[0].segments.map((s) => s.join('と')).join('、');
  return {
    diagram,
    prompt: spec.ask,
    prediction: 'この問いを解くために、どんなことを調べる？',
    predictionOptions: choices(spec.idea, other + 'と考える', flip),
    predictionIndex: flip,
    hints: [
      spec.idea,
      '使える条件を確かめよう。' + expand(spec.given),
      '線の一例は、' + lines + 'を結ぶことです。',
    ],
    discovery: '引いた線から分かることはどれ？',
    discoveryOptions: choices(fact, other, discovered),
    discoveryIndex: discovered,
    answer: expand(spec.answer),
    unit: spec.unit === '角の名前' ? '' : spec.unit,
    ...(spec.answer === 'ACD' ? { choices: ['ACD', 'ADC', 'CAD'] } : {}),
    explanation: expand(spec.why),
    solutions,
    givens: [expand(spec.given)],
  };
}
