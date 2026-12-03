import type { Diagram, DiagramEdge } from '../geometry/diagram';
import { blankDiagram } from '../geometry/diagram';
import { polygonArea, rotatePoint } from '../geometry/puzzle';
import { canonicalSeed, elementaryTask } from './catalog';

export interface AnswerOption {
  id: string;
  text: string;
}
export interface Problem {
  diagram: Diagram;
  prompt: string;
  hint: string;
  explanation: string;
  answer: number | string[];
  options: AnswerOption[];
  kind: 'number' | 'single' | 'multi';
  unit: string;
  highlight: string[];
  guide: DiagramEdge[];
}
export function matchesAnswer(problem: Problem, input: string | readonly string[]): boolean {
  if (typeof problem.answer === 'number') {
    if (typeof input !== 'string') return false;
    const s = input.normalize('NFKC').trim();
    return /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(s) && Math.abs(Number(s) - problem.answer) < 1e-7;
  }
  if (typeof input === 'string') return false;
  const ids = new Set(input);
  return (
    ids.size === input.length &&
    ids.size === problem.answer.length &&
    problem.answer.every((c) => ids.has(c))
  );
}
export function answerText(problem: Problem): string {
  const answer = problem.answer;
  if (typeof answer === 'number') return answer + ' ' + problem.unit;
  return problem.options
    .filter((option) => answer.includes(option.id))
    .map((option) => option.text)
    .join('、');
}

type XY = [number, number];
function plot(d: Diagram, id: string, x: number, y: number, label?: string, offset?: XY) {
  d.points.push({ id, x, y, label, labelOffset: offset });
}
function figure(
  d: Diagram,
  ids: string[],
  coords: XY[],
  name = 'shape',
  fill: 'paper' | 'figure' | 'gold' | 'blank' = 'figure',
  labels = false
) {
  const cx = coords.reduce((a, p) => a + p[0], 0) / coords.length;
  const cy = coords.reduce((a, p) => a + p[1], 0) / coords.length;
  coords.forEach(([x, y], i) => {
    const length = Math.hypot(x - cx, y - cy) || 1;
    plot(d, ids[i], x, y, labels ? ids[i] : undefined, [
      (16 * (x - cx)) / length,
      (16 * (y - cy)) / length,
    ]);
  });
  d.regions.push({ id: name, points: ids, fill });
}
const letters = (n: number) => Array.from({ length: n }, (_, i) => String.fromCharCode(65 + i));
function outline(d: Diagram, ids: string[], coords: XY[], name?: string) {
  figure(d, ids, coords, name, 'figure', true);
}
function edge(d: Diagram, id: string, a: string, b: string, props: Partial<DiagramEdge> = {}) {
  d.edges.push({ id, a, b, ...props });
}
function start(description: string): Problem {
  return {
    diagram: blankDiagram(description),
    prompt: '',
    hint: '',
    explanation: '',
    kind: 'number',
    answer: 0,
    options: [],
    unit: '',
    highlight: [],
    guide: [],
  };
}
function select(p: Problem, choices: AnswerOption[], correct: string[], multi = false) {
  p.kind = multi ? 'multi' : 'single';
  p.options = choices;
  p.answer = correct;
}
const named = (ids: string[]) => ids.map((id) => ({ id, text: id }));
function cells(d: Diagram, cols: number, rows: number, missingCols = 0, missingRows = 0) {
  const s = Math.min(240 / cols, 154 / rows, 44),
    x = (420 - cols * s) / 2,
    y = (260 - rows * s) / 2;
  for (let i = 0; i <= cols; i++)
    for (let j = 0; j <= rows; j++) plot(d, 'c' + i + '-' + j, x + i * s, y + j * s);
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const empty = i >= cols - missingCols && j < missingRows;
      const pts = [
        'c' + i + '-' + j,
        'c' + (i + 1) + '-' + j,
        'c' + (i + 1) + '-' + (j + 1),
        'c' + i + '-' + (j + 1),
      ];
      d.regions.push({ id: 'tile' + i + '-' + j, points: pts, fill: empty ? 'paper' : 'figure' });
    }
}
function countTiles(i: number, missing: boolean) {
  const cols = missing ? 4 + (i % 3) : 3 + (i % 4),
    rows = missing ? 3 + Math.floor(i / 3) : 2 + Math.floor(i / 4);
  const w = 1 + (i % 3),
    h = 1 + Math.floor(i / 3);
  const p = start(
    'よこ ' +
      cols +
      ' マス、たて ' +
      rows +
      ' マス。' +
      (missing
        ? 'みぎうえに、よこ ' + w + '、たて ' + h + ' マスの しろい すきま。'
        : '１マスは たて・よこ 1 cm。')
  );
  cells(p.diagram, cols, rows, missing ? w : 0, missing ? h : 0);
  p.answer = missing ? w * h : cols * rows;
  p.unit = missing ? 'まい' : 'cm²';
  p.prompt = missing
    ? 'しろい すきまに １マスの タイルを あと なんまい おくと、しかくに もどる？'
    : '１マスは たて・よこ 1 cm。長方形の 面積は いくつ？';
  p.hint = missing
    ? 'しろい マスを １だんずつ かぞえよう。'
    : '１れつの マスの 数と、れつの 数を しらべよう。';
  p.explanation = missing
    ? 'しろい マスは １だんに ' + w + ' こ。それが ' + h + ' だんで ' + p.answer + ' まい。'
    : cols + ' × ' + rows + ' = ' + p.answer + ' cm²。';
  return p;
}
function splitShape(i: number) {
  const p = start('A、B、C、D が じゅんに ならんだ しかく。');
  const corners: XY[] = [
    [92, 200],
    [78 + i * 4, 64],
    [295 - i * 3, 50],
    [330, 190],
  ];
  outline(p.diagram, letters(4), corners);
  const source = letters(4)[i % 4],
    target = letters(4)[(i + 2) % 4];
  p.prompt = source + ' から どの てんへ まっすぐ むすぶと、さんかくが ふたつ できる？';
  select(p, named(letters(4).filter((c) => c !== source)), [target]);
  p.hint = 'となりの てんを むすぶと、もとの へりと かさなるよ。';
  p.explanation =
    source + ' と ' + target + ' を むすぶと、せんの りょうがわに さんかくが ひとつずつ できる。';
  p.guide = [{ id: 'cut', a: source, b: target, dashed: true }];
  p.highlight = ['cut'];
  return p;
}
function hiddenTriangles(i: number) {
  const n = 3 + i;
  const p = start(
    '１つの てっぺんから、まっすぐな そこに ならんだ ' + n + ' こ の 点へ すべて 線を 引いた 図。'
  );
  plot(p.diagram, 'top', 171, 35);
  for (let j = 0; j < n; j++) {
    plot(p.diagram, 'b' + j, 53 + (315 * j) / (n - 1), 213);
    edge(p.diagram, 'ray' + j, 'top', 'b' + j);
  }
  edge(p.diagram, 'base', 'b0', 'b' + (n - 1));
  p.prompt = 'かいてある せんだけを つかうと、三角形は ぜんぶで いくつ？ 大きい 三角形も さがそう。';
  p.hint = 'そこの 左はしを ひとつ きめて、右はしを じゅんに かえてみよう。';
  p.answer = (n * (n - 1)) / 2;
  p.unit = 'こ';
  p.explanation =
    Array.from({ length: n - 1 }, (_, j) => String(n - 1 - j)).join(' ＋ ') +
    ' ＝ ' +
    p.answer +
    ' こ。そこの ふたつの はしを えらぶと 三角形が ひとつ きまる。';
  p.highlight = ['ray0', 'ray' + (n - 1), 'base'];
  return p;
}
function shapeCorners(i: number) {
  const sideCounts = [
    [3, 4, 5],
    [4, 3, 5],
    [5, 4, 3],
    [3, 5, 4],
    [5, 3, 4],
  ][i];
  const target = i % 2 === 0 ? 3 : 4;
  const p = start(
    sideCounts.map((n, j) => String.fromCharCode(65 + j) + ' は かどが ' + n + ' こ。').join(' ')
  );
  const names = letters(3);
  sideCounts.forEach((n, k) => {
    const cx = 78 + k * 132;
    const coords: XY[] = Array.from({ length: n }, (_, j) => [
      cx + 48 * Math.cos((j * 2 * Math.PI) / n + 0.27 * i),
      136 + 51 * Math.sin((j * 2 * Math.PI) / n + 0.27 * i),
    ]);
    figure(
      p.diagram,
      coords.map((_, j) => names[k] + j),
      coords,
      names[k]
    );
    p.diagram.labels!.push({ x: cx, y: 212, text: names[k] });
  });
  p.prompt = target === 3 ? '三角形は どれ？' : '四角形は どれ？';
  p.hint = 'ひとつの かどから １しゅう たどって、かどを かぞえよう。';
  const right = names[sideCounts.indexOf(target)];
  select(p, named(names), [right]);
  p.explanation = right + ' は まっすぐな 辺が ' + target + ' 本、かどが ' + target + ' こ。';
  return p;
}
function equalTriangle(i: number, angles: boolean) {
  const apex = i % 3,
    rotation = ([0, 18, -22, 130, 153, 166, 78][i] * Math.PI) / 180;
  const equilateral = i === 5;
  const width = equilateral ? 120 : 116 + 4 * i,
    h = equilateral ? (width * Math.sqrt(3)) / 2 : 135 - 3 * i;
  const local: XY[] = [
    [0, (-h * 2) / 3],
    [width / 2, h / 3],
    [-width / 2, h / 3],
  ];
  const coords = letters(3).map((_, j) => {
    const [x, y] = local[(j - apex + 3) % 3];
    return [
      210 + x * Math.cos(rotation) - y * Math.sin(rotation),
      138 + x * Math.sin(rotation) + y * Math.cos(rotation),
    ] as XY;
  });
  const ids = letters(3),
    base = ids.filter((_, j) => j !== apex);
  const p = start(
    equilateral
      ? '三角形 ABC の ３本の 辺には どれも 同じ １本の しるし。'
      : '点 ' +
          ids[apex] +
          ' から ほかの ふたつの 頂点への 辺に、同じ １本の しるし。のこりの 辺は 長さが 違う。'
  );
  outline(p.diagram, ids, coords);
  const left = Math.min(...coords.map(([x]) => x)) - 29,
    top = Math.min(...coords.map(([, y]) => y)) - 29;
  p.diagram.viewport = [
    left,
    top,
    Math.max(...coords.map(([x]) => x)) + 29 - left,
    Math.max(...coords.map(([, y]) => y)) + 29 - top,
  ];
  const edgeNames = ['AB', 'BC', 'CA'];
  edgeNames.forEach((name) =>
    edge(p.diagram, name, name[0], name[1], { ticks: equilateral || name.includes(ids[apex]) ? 1 : 2 })
  );
  const matchingEdges = edgeNames.filter((name) => equilateral || name.includes(ids[apex]));
  if (angles) {
    const reference = base[0];
    ids.forEach((id, j) =>
      p.diagram.angles.push({
        id: 'angle' + id,
        at: id,
        from: ids[(j + 1) % 3],
        to: ids[(j + 2) % 3],
        arcs: id === reference ? 1 : 0,
      })
    );
    p.prompt =
      '角 ' +
      reference +
      ' と 同じ 大きさの、ほかの 角を すべて えらぼう。辺の 同じ しるしは 同じ 長さ。';
    const other = ids.filter((id) => id !== reference);
    select(
      p,
      other.map((id) => ({ id: 'angle' + id, text: '角 ' + id })),
      other.filter((id) => equilateral || id !== ids[apex]).map((id) => 'angle' + id),
      true
    );
    p.explanation = equilateral
      ? '３つの 辺が 同じ 長さの 正三角形は、３つの 角も 同じ 大きさ。'
      : '同じ 長さの 辺の むかいに ある 角 ' + base.join(' と 角 ') + ' は 同じ 大きさ。';
  } else {
    p.prompt = '１本の しるしが ついた 同じ 長さの 辺を、すべて えらぼう。';
    select(p, named(edgeNames), matchingEdges, true);
    p.explanation =
      matchingEdges.join('、') +
      ' に 同じ しるしが ある。' +
      (equilateral ? '３つの 辺が 同じ 長さの 正三角形。' : '２つの 辺が 同じ 長さの 二等辺三角形。');
  }
  p.hint = angles
    ? '同じ 長さの 辺が、どの 角の むかいに あるか たどろう。'
    : '辺の とちゅうの しるしの 本数を くらべよう。';
  p.highlight = [...matchingEdges];
  if (angles)
    p.highlight.push(...ids.filter((id) => equilateral || id !== ids[apex]).map((id) => 'angle' + id));
  return p;
}
function circleProblem(i: number, area: boolean) {
  const r = 2 + i,
    diam = 2 * r,
    givenDiameter = i % 2 === 1;
  const p = start(
    '中心 O を 通る まっすぐな 線の はし A、B は 円の 上。' +
      (givenDiameter ? 'AB は ' + diam : 'OA は ' + r) +
      ' cm。'
  );
  const a = ((i % 4) * Math.PI) / 7;
  const dx = 81 * Math.cos(a),
    dy = 81 * Math.sin(a);
  plot(p.diagram, 'O', 210, 130, 'O', [-12, 15]);
  plot(p.diagram, 'A', 210 - dx, 130 - dy, 'A', [-12, -10]);
  plot(p.diagram, 'B', 210 + dx, 130 + dy, 'B', [12, 12]);
  p.diagram.circles = [{ center: 'O', radius: 81 }];
  p.diagram.viewport = [89, 16, 242, 228];
  edge(p.diagram, 'diam', 'A', 'B');
  edge(p.diagram, 'radius', 'A', 'O', { ticks: 1 });
  edge(p.diagram, 'other-radius', 'O', 'B', { ticks: 1 });
  const label = givenDiameter ? '直径 AB は ' + diam + ' cm。' : '半径 OA は ' + r + ' cm。';
  p.prompt =
    label +
    (area
      ? '円周率を 3.14 として、円の 面積を 求めよう。'
      : givenDiameter
        ? '半径は 何 cm？'
        : '直径は 何 cm？');
  p.answer = area ? Math.round(r * r * 314) / 100 : givenDiameter ? r : diam;
  p.unit = area ? 'cm²' : 'cm';
  p.hint = area ? '円の 面積は 半径 × 半径 × 円周率。' : '中心で 分けると、直径は 半径ふたつぶん。';
  p.explanation =
    (givenDiameter ? diam + ' ÷ 2 = ' + r + ' cm。' : '') +
    (area
      ? r + ' × ' + r + ' × 3.14 = ' + p.answer + ' cm²。'
      : givenDiameter
        ? '半径は ' + r + ' cm。'
        : r + ' × 2 = ' + diam + ' cm。');
  p.highlight = area || givenDiameter ? ['radius'] : ['diam'];
  return p;
}

function divideFloor(i: number) {
  const p = start(
    '右上の 四角が かけた Ｌの形。A は へこんだ かどから 左に、B は 下に、C は 左下の かどに のびる 線。'
  );
  const x = 136 + 15 * i,
    y = 94 + 8 * i;
  const ids = ['TL', 'TM', 'N', 'MR', 'BR', 'BL'];
  figure(p.diagram, ids, [
    [62, 45],
    [x, 45],
    [x, y],
    [352, y],
    [352, 222],
    [62, 222],
  ]);
  plot(p.diagram, 'W', 62, y);
  plot(p.diagram, 'S', x, 222);
  // Cycle the displayed names so the learner must check the drawn relation.
  const order = ['A', 'B', 'C'].map((_, j) => ['A', 'B', 'C'][(j + i) % 3]);
  edge(p.diagram, order[0], 'N', 'W', { dashed: true, label: order[0], labelOffset: [0, -13] });
  edge(p.diagram, order[1], 'N', 'S', { dashed: true, label: order[1], labelOffset: [14, 0] });
  edge(p.diagram, order[2], 'N', 'BL', { dashed: true, label: order[2], labelOffset: [0, 14] });
  p.diagram.description =
    '右上が かけた Ｌの形。へこんだ かどから、' +
    order[0] +
    ' は 左へ、' +
    order[1] +
    ' は 下へ、' +
    order[2] +
    ' は 左下の かどへ のびる。';
  select(p, named(letters(3)), [order[0], order[1]], true);
  p.prompt = '１本だけで ふたつの 長方形に 分けられる 線を、すべて えらぼう。';
  p.hint = 'ほかの 点線を かくして、１本だけで 切った あとの ふたつの 形を たどろう。';
  p.explanation =
    order[0] +
    ' でも ' +
    order[1] +
    ' でも ふたつの 長方形に 分かれる。' +
    order[2] +
    ' で 切ると ななめの 辺が のこる。';
  p.highlight = [order[0], order[1]];
  return p;
}
type AreaKind = 'parallelogram' | 'triangle' | 'trapezoid' | 'rhombus';
function polygonAreaProblem(i: number, kind: AreaKind) {
  const base = 5 + (i % 5) + Math.floor(i / 5),
    depth = 3 + Math.floor(i / 3),
    top = 2 + Math.floor(i / 2);
  const shift = 1 + (i % 2);
  const math: XY[] =
    kind === 'parallelogram'
      ? [
          [0, 0],
          [base, 0],
          [base + shift, depth],
          [shift, depth],
        ]
      : kind === 'triangle'
        ? [
            [0, 0],
            [base, 0],
            [shift, depth],
          ]
        : kind === 'trapezoid'
          ? [
              [0, 0],
              [base + 3, 0],
              [top + 1, depth],
              [1, depth],
            ]
          : [
              [0, -depth],
              [base, 0],
              [0, depth],
              [-base, 0],
            ];
  const xmax = Math.max(...math.map((p) => p[0])),
    xmin = Math.min(...math.map((p) => p[0]));
  const ymax = Math.max(...math.map((p) => p[1])),
    ymin = Math.min(...math.map((p) => p[1]));
  const scale = Math.min(269 / (xmax - xmin), 152 / (ymax - ymin));
  const screen = ([x, y]: XY): XY => [
    210 + (x - (xmax + xmin) / 2) * scale,
    132 - (y - (ymax + ymin) / 2) * scale,
  ];
  const p = start('');
  const ids = letters(math.length);
  figure(p.diagram, ids, math.map(screen));
  p.unit = 'cm²';
  p.answer = polygonArea(math.map(([x, y]) => ({ x, y })));
  let facts: string;
  if (kind === 'rhombus') {
    edge(p.diagram, 'd1', 'A', 'C', { dashed: true });
    edge(p.diagram, 'd2', 'B', 'D', { dashed: true });
    const x = 2 * base,
      y = 2 * depth;
    facts = 'ひし形の ふたつの 対角線は ' + x + ' cm と ' + y + ' cm。';
    p.hint =
      '対角線を たてと よこに した 長方形を 考えよう。ひし形の 外に できる 三角形と 内がわを くらべよう。';
    p.explanation =
      x + ' × ' + y + ' ÷ 2 ＝ ' + p.answer + ' cm²。対角線を たてと よこに した 長方形の 半分。';
    const bounds = [
      [-base, -depth],
      [base, -depth],
      [base, depth],
      [-base, depth],
    ] as XY[];
    bounds.forEach((b, j) => {
      const [x, y] = screen(b);
      plot(p.diagram, 'box' + j, x, y);
    });
    p.guide = bounds.map((_, j) => ({
      id: 'frame' + j,
      a: 'box' + j,
      b: 'box' + ((j + 1) % 4),
      dashed: true,
    }));
  } else {
    const high = kind === 'triangle' ? 'C' : 'D',
      highPt = math[ids.indexOf(high)];
    const [x, y] = screen([highPt[0], 0]);
    plot(p.diagram, 'H', x, y);
    edge(p.diagram, 'height', 'H', high, { dashed: true, label: depth + ' cm', labelOffset: [25, 0] });
    p.diagram.angles.push({ id: 'right', from: high, at: 'H', to: 'B', right: true });
    edge(p.diagram, 'bottom', 'A', 'B', {
      label: (kind === 'trapezoid' ? base + 3 : base) + ' cm',
      labelOffset: [0, 16],
    });
    if (kind === 'trapezoid')
      edge(p.diagram, 'top', 'C', 'D', { label: top + ' cm', labelOffset: [0, -16] });
    const name = kind === 'triangle' ? '三角形' : kind === 'parallelogram' ? '平行四辺形' : '台形';
    facts =
      name +
      'の ' +
      (kind === 'trapezoid'
        ? '平行な 辺は ' + (base + 3) + ' cm と ' + top + ' cm'
        : '底辺は ' + base + ' cm') +
      '、高さは ' +
      depth +
      ' cm。';
    p.hint =
      kind === 'triangle'
        ? '同じ 三角形を もう１まい つないで、平行四辺形に してみよう。'
        : kind === 'parallelogram'
          ? 'はしの 三角形を 切って 反対に おくと、どんな 長方形に なる？'
          : 'もう１まいを 半回転して ならべると、ふたつの 平行な 辺の 長さを 足した 平行四辺形が できる。';
    p.explanation =
      kind === 'triangle'
        ? base + ' × ' + depth + ' ÷ 2 ＝ ' + p.answer + ' cm²。ふたつぶんの 面積を ２で わる。'
        : kind === 'parallelogram'
          ? base + ' × ' + depth + ' ＝ ' + p.answer + ' cm²。はしを うつした 長方形も 高さは 同じ。'
          : '（' + (base + 3) + ' ＋ ' + top + '）× ' + depth + ' ÷ 2 ＝ ' + p.answer + ' cm²。';
    p.highlight = ['height', 'bottom', ...(kind === 'trapezoid' ? ['top'] : [])];
  }
  p.diagram.description = facts;
  p.prompt = facts + '面積を 求めよう。';
  return p;
}
function matchVertex(i: number) {
  const p = start('');
  const src = [
    [0, -54],
    [-46, 42],
    [49, 21],
  ] as XY[];
  const order = i % 3,
    angle = (i % 2 ? 115 : -65) + Math.floor(i / 2) * 12;
  const a = letters(3),
    b = ['P', 'Q', 'R'];
  outline(
    p.diagram,
    a,
    src.map(([x, y]) => [100 + x, 139 + y])
  );
  const correspondence = src.map((_, j) => b[(j + order) % 3]);
  outline(
    p.diagram,
    correspondence,
    src.map(([x, y]) => {
      const v = rotatePoint({ x, y }, angle);
      return [301 + v.x, 139 + v.y];
    }),
    'copy'
  );
  a.forEach((id, j) => {
    edge(p.diagram, 'left' + j, id, a[(j + 1) % 3], { ticks: (j + 1) as 1 | 2 | 3 });
    edge(p.diagram, 'right' + j, correspondence[j], correspondence[(j + 1) % 3], {
      ticks: (j + 1) as 1 | 2 | 3,
    });
  });
  const which = (i + Math.floor(i / 3)) % 3,
    reply = correspondence[which];
  p.diagram.description =
    '左は 三角形 ABC。AB の しるしは １本、BC は ２本、CA は ３本。右は ' +
    correspondence.join('') +
    ' の じゅんに 同じ しるし。';
  p.prompt = '向きが 違う 合同な 三角形です。頂点 ' + a[which] + ' に 対応する 右の 頂点は どれ？';
  p.hint = '頂点に あつまる ふたつの 辺の しるしを、右の 図でも さがそう。';
  select(p, named(b), [reply]);
  p.highlight = [a[which], reply];
  p.explanation =
    a[which] +
    ' と ' +
    reply +
    ' には 同じ しるしの 辺が あつまる。だから この ふたつが 対応する 頂点。';
  return p;
}
function symmetry(i: number) {
  const pointSym = i % 2 === 1;
  const direction = Math.floor(i / 2) % 2 ? 'horizontal' : 'vertical';
  const p = start('');
  const center = { x: 210, y: 132 },
    coords: XY[] = [
      [-62, -53],
      [62, -53],
      [62, 53],
      [-62, 53],
    ];
  const startIndex = (i + Math.floor(i / 4)) % 4,
    source = coords[startIndex];
  const reflected = coords.findIndex(
    ([x, y]) =>
      x === (pointSym || direction === 'vertical' ? -source[0] : source[0]) &&
      y === (pointSym || direction === 'horizontal' ? -source[1] : source[1])
  );
  plot(p.diagram, 'O', center.x, center.y, 'O', [11, 12]);
  plot(p.diagram, 'L', direction === 'vertical' ? 210 : 75, direction === 'vertical' ? 30 : 132);
  plot(p.diagram, 'M', direction === 'vertical' ? 210 : 345, direction === 'vertical' ? 230 : 132);
  if (!pointSym) edge(p.diagram, 'axis', 'L', 'M', { dashed: true });
  coords.forEach(([x, y], j) =>
    plot(p.diagram, letters(4)[j], center.x + x, center.y + y, letters(4)[j], [
      j === 0 || j === 3 ? -15 : 15,
      0,
    ])
  );
  const origin = letters(4)[startIndex],
    answer = letters(4)[reflected];
  const mode = pointSym
    ? '点 O を 中心に 半回転すると'
    : direction === 'vertical'
      ? 'たての 点線を おりめに すると'
      : 'よこの 点線を おりめに すると';
  p.diagram.description =
    '長方形の 左上から 時計まわりに A、B、C、D。O は まんなか。' +
    mode +
    ' 場所の かわりかたを くらべる。';
  p.prompt = mode + '、点 ' + origin + ' が うつる 点は どれ？';
  p.hint = pointSym
    ? 'O を はさんで まっすぐ むこうに、同じ 長さだけ 進もう。'
    : 'おりめに 垂直に、同じ 長さだけ むこうへ すすもう。';
  select(p, named(letters(4).filter((id) => id !== origin)), [answer]);
  p.guide = [{ id: 'move', a: origin, b: answer, dashed: true }];
  p.highlight = ['move', origin, answer];
  p.explanation =
    origin +
    ' と ' +
    answer +
    ' は ' +
    (pointSym
      ? '中心 O からの 長さが 同じで、O を はさんで まっすぐ ならぶ。'
      : 'おりめからの 長さが 同じで、おりめに 垂直に ならぶ。');
  return p;
}
function enlargement(i: number) {
  const w = 2 + (i % 3),
    h = 2 + Math.floor(i / 3),
    factor = 2 + (i % 2);
  const p = start(
    'よこ ' + w + ' cm、たて ' + h + ' cm の 長方形。たて・よこを それぞれ ' + factor + ' 倍に する。'
  );
  const step = Math.min(170 / (w * factor), 133 / (h * factor)),
    smallW = step * w,
    smallH = step * h;
  figure(
    p.diagram,
    letters(4),
    [
      [65, 185],
      [65 + smallW, 185],
      [65 + smallW, 185 - smallH],
      [65, 185 - smallH],
    ],
    'before'
  );
  const left = 207,
    bottom = 195;
  figure(
    p.diagram,
    ['P', 'Q', 'R', 'S'],
    [
      [left, bottom],
      [left + factor * smallW, bottom],
      [left + factor * smallW, bottom - factor * smallH],
      [left, bottom - factor * smallH],
    ],
    'after',
    'gold'
  );
  for (let j = 1; j < factor; j++) {
    plot(p.diagram, 'hL' + j, left, bottom - j * smallH);
    plot(p.diagram, 'hR' + j, left + factor * smallW, bottom - j * smallH);
    plot(p.diagram, 'vB' + j, left + j * smallW, bottom);
    plot(p.diagram, 'vT' + j, left + j * smallW, bottom - factor * smallH);
    p.guide.push(
      { id: 'row' + j, a: 'hL' + j, b: 'hR' + j, dashed: true },
      { id: 'col' + j, a: 'vB' + j, b: 'vT' + j, dashed: true }
    );
  }
  p.prompt =
    'よこ ' +
    w +
    ' cm、たて ' +
    h +
    ' cm の 長方形を、長さで ' +
    factor +
    ' 倍に 拡大します。大きい 長方形の 面積は？';
  p.hint = 'たても よこも 同じ 倍に なるよ。もとの 長方形は いくつぶん 入るかな。';
  p.answer = w * h * factor * factor;
  p.unit = 'cm²';
  p.explanation =
    '（' +
    w +
    ' × ' +
    factor +
    '）×（' +
    h +
    ' × ' +
    factor +
    '）＝ ' +
    p.answer +
    ' cm²。面積は ' +
    factor * factor +
    ' 倍。';
  return p;
}
function volume(i: number, triangle: boolean) {
  const w = 3 + (i % 4),
    h = 2 + Math.floor(i / 3),
    depth = 2 + Math.floor(i / 2);
  const p = start('');
  // Orthographic oblique drawing with one common screen scale per dimension.
  const scale = Math.min(170 / w, 114 / h, 72 / (depth * 0.65));
  const at = (x: number, y: number, z: number): XY => [
    84 + scale * (x + 0.65 * z),
    203 - scale * (y + 0.48 * z),
  ];
  const base: XY[] = triangle
    ? [
        [0, 0],
        [w, 0],
        [0, h],
      ]
    : [
        [0, 0],
        [w, 0],
        [w, h],
        [0, h],
      ];
  const front = letters(base.length),
    back = base.map((_, j) => 'v' + j);
  figure(
    p.diagram,
    back,
    base.map(([x, y]) => at(x, y, depth)),
    'back',
    'paper'
  );
  figure(
    p.diagram,
    front,
    base.map(([x, y]) => at(x, y, 0)),
    'base',
    'gold'
  );
  for (let j = 0; j < base.length; j++)
    edge(p.diagram, 'rib' + j, front[j], back[j], { dashed: j === 0 });
  edge(p.diagram, 'w', front[0], front[1], { label: w + ' cm', labelOffset: [0, 15] });
  edge(p.diagram, 'h', front[0], front.at(-1)!, { label: h + ' cm', labelOffset: [-28, 0] });
  edge(p.diagram, 'd', front[1], back[1], { label: depth + ' cm', labelOffset: [24, 9] });
  p.diagram.angles.push({ id: 'right', at: front[0], from: front[1], to: front.at(-1)!, right: true });
  const area = (w * h) / (triangle ? 2 : 1);
  p.diagram.description = triangle
    ? '手前の 底面は、直角を はさむ 辺が ' + w + ' cm と ' + h + ' cm の 直角三角形。'
    : '手前の 面は ' + w + ' cm と ' + h + ' cm の 長方形。';
  p.diagram.description += ' 手前から 奥までの 高さは ' + depth + ' cm。';
  p.prompt = p.diagram.description + (triangle ? 'この 三角柱の' : 'この 直方体の') + '体積は？';
  p.hint = '手前の 面を 底面として その 広さを もとめ、手前から 奥までの 高さを かけよう。';
  p.answer = area * depth;
  p.unit = 'cm³';
  p.highlight = ['base', 'd'];
  p.explanation =
    '底面の 面積は ' +
    w +
    ' × ' +
    h +
    (triangle ? ' ÷ 2' : '') +
    ' ＝ ' +
    area +
    ' cm²。体積は ' +
    area +
    ' × ' +
    depth +
    ' ＝ ' +
    p.answer +
    ' cm³。';
  return p;
}
export function makeProblem(id: string, seed: string | number = 0): Problem {
  const task = elementaryTask(id);
  const i = seed === 'example' ? task.variantCount : Number(canonicalSeed(id, seed));
  switch (id) {
    case 'el-split-shape':
      return splitShape(i);
    case 'el-missing-tiles':
      return countTiles(i, true);
    case 'el-hidden-triangles':
      return hiddenTriangles(i);
    case 'el-shape-corners':
      return shapeCorners(i);
    case 'el-equal-sides':
      return equalTriangle(i, false);
    case 'el-equal-angles':
      return equalTriangle(i, true);
    case 'el-diameter':
      return circleProblem(i, false);
    case 'el-circle-area':
      return circleProblem(i, true);
    case 'el-rectangle-area':
      return countTiles(i, false);
    case 'el-split-floor':
      return divideFloor(i);
    case 'el-parallelogram-area':
      return polygonAreaProblem(i, 'parallelogram');
    case 'el-triangle-area':
      return polygonAreaProblem(i, 'triangle');
    case 'el-trapezoid-area':
      return polygonAreaProblem(i, 'trapezoid');
    case 'el-rhombus-area':
      return polygonAreaProblem(i, 'rhombus');
    case 'el-corresponding-vertex':
      return matchVertex(i);
    case 'el-symmetry':
      return symmetry(i);
    case 'el-scale-area':
      return enlargement(i);
    case 'el-prism-volume':
      return volume(i, true);
    case 'el-cuboid-volume':
      return volume(i, false);
    default:
      throw Error('No generator for ' + id);
  }
}
