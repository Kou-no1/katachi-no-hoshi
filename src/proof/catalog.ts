import type { Diagram } from '../geometry/diagram';
import { fact as f, rule as r, type Fact, type Rule, type ProofTask } from './model';

export const PROOF_IDS = [
  'jr-proof',
  'jr-congruence',
  'jr-right-congruence',
  'jr-similarity-criteria',
  'jr-cyclic',
] as const;
type Coords = Record<string, [number, number]>;
function diagram(
  coords: Coords,
  chains: string[],
  angles: string[],
  seed: number,
  marked: string[] = []
): Diagram {
  const n = Number.isSafeInteger(seed) ? ((seed % 8) + 8) % 8 : 0;
  // Rotate without distorting either triangle; every other pose also reflects it.
  const theta = ((n >> 1) * Math.PI) / 7,
    flip = n % 2 ? -1 : 1;
  const transformed = Object.entries(coords).map(([id, [x, y]]) => ({
    id,
    x: x * flip * Math.cos(theta) - y * Math.sin(theta),
    y: x * flip * Math.sin(theta) + y * Math.cos(theta),
  }));
  const xs = transformed.map((p) => p.x),
    ys = transformed.map((p) => p.y);
  const minX = Math.min(...xs),
    maxX = Math.max(...xs),
    minY = Math.min(...ys),
    maxY = Math.max(...ys);
  const w = Math.min(278 / (maxX - minX), 148 / (maxY - minY));
  const points = transformed.map((p) => {
    const x = 166 + (p.x - (minX + maxX) / 2) * w,
      y = 100 + (p.y - (minY + maxY) / 2) * w;
    return {
      id: p.id,
      label: p.id,
      dot: true,
      x,
      y,
      labelOffset: [x < 166 ? -10 : 10, y < 100 ? -11 : 13] as [number, number],
    };
  });
  const edges: Diagram['edges'] = [];
  function edgeId(a: string, b: string) {
    return [a, b].sort().join('');
  }
  for (const chain of chains)
    for (let j = 1; j < chain.length; j++) {
      const a = chain[j - 1],
        b = chain[j],
        id = edgeId(a, b);
      if (!edges.some((e) => e.id === id))
        edges.push({ id, a, b, ticks: marked.includes(id) ? 1 : undefined });
    }
  return {
    description: '証明でつかう図。頂点・辺・角の名前を選ぶと、その図形に関する事実が分かります。',
    viewport: [0, 0, 332, 204],
    points,
    edges,
    angles: angles.map((s) => {
      const name = s.replace('!', '');
      return { id: name, from: name[0], at: name[1], to: name[2], right: s.endsWith('!'), arcs: 0 };
    }),
    regions: [],
  };
}
type TaskData = Omit<ProofTask, 'diagram' | 'id'>;
function para(seed: number): [Diagram, TaskData] {
  const facts = [
    f('parallel1', 'AB ∥ CD', ['AB', 'CD']),
    f('parallel2', 'BC ∥ DA', ['BC', 'AD']),
    f('shared', 'AC は二つの三角形に共通', ['AC']),
    f('angle1', '∠BAC = ∠DCA', ['BAC', 'DCA']),
    f('angle2', '∠BCA = ∠DAC', ['BCA', 'DAC']),
    f('cong', '△ABC ≡ △CDA', ['A', 'B', 'C', 'D']),
    f('goal', 'AB = CD', ['AB', 'CD']),
  ];
  const rules = [
    r('alt1', '平行線の錯角（AB と CD）', ['parallel1'], 'angle1'),
    r('alt2', '平行線の錯角（BC と AD）', ['parallel2'], 'angle2'),
    r('asa', '一辺とその両端の角がそれぞれ等しい', ['angle1', 'angle2', 'shared'], 'cong', [
      'ABC',
      'CDA',
    ]),
    r('cor', '合同な図形の対応する辺', ['cong'], 'goal'),
  ];
  return [
    diagram(
      { A: [0, 0], B: [5, 0], C: [6, -3], D: [1, -3] },
      ['ABCDA', 'AC'],
      ['BAC', 'DCA', 'BCA', 'DAC'],
      seed
    ),
    {
      title: '平行な辺から、等しい辺へ',
      prompt: 'AB ∥ CD、BC ∥ AD の四角形で、対角線 AC を使って AB = CD を示そう。',
      plain: '二つの三角形を重ねると、どの辺とどの辺がぴったり合うかな。',
      facts,
      givens: ['parallel1', 'parallel2', 'shared'],
      goal: 'goal',
      rules,
      route: ['alt1', 'alt2', 'asa', 'cor'],
      pairSelection: ['BAC', 'DCA'],
      focusText: 'AC が AB、CD と交わってできる、等しい錯角を二つ選ぼう。',
      vertex: {
        ask: '△ABC の頂点 B と重なる △CDA の頂点は？',
        choices: ['C', 'D', 'A'],
        answer: 'D',
      },
      theorem: {
        ask: '共通な辺と、その両端の錯角を使える合同条件は？',
        choices: ['一辺とその両端の角', '二辺とその間の角', '三辺'],
        answer: '一辺とその両端の角',
      },
    },
  ];
}
function twins(seed: number, right: boolean): [Diagram, TaskData] {
  const coords: Coords = right
    ? { A: [0, 0], B: [3, 0], C: [0, -4], D: [8, 0], F: [5, 0], E: [8, -4] }
    : { A: [0, 0], B: [3, 0], C: [1, -2], D: [8, 0], F: [5, 0], E: [7, -2] };
  const facts: Fact[] = [
    f('leg', 'AB = DF', ['AB', 'DF']),
    f('hyp', 'BC = FE', ['BC', 'EF']),
    f('other', 'AC = DE', ['AC', 'DE']),
    f('angle', '∠BAC = ∠FDE', ['BAC', 'FDE']),
    f('cong', '△ABC ≡ △DFE', ['A', 'B', 'C', 'D', 'F', 'E']),
    f('goal', '∠ABC = ∠DFE', ['ABC', 'DFE']),
  ];
  const rules: Rule[] = [
    r('sss', '三辺がそれぞれ等しい', ['leg', 'hyp', 'other'], 'cong', ['ABC', 'DFE']),
    r('sas', '二辺とその間の角がそれぞれ等しい', ['leg', 'other', 'angle'], 'cong', ['ABC', 'DFE']),
    r('cor', '合同な図形の対応する角', ['cong'], 'goal'),
  ];
  if (right) {
    facts.push(f('right', '∠BAC と ∠FDE は、ともに直角', ['BAC', 'FDE']));
    rules.push(
      r('rhs', '直角三角形の斜辺と他の一辺', ['right', 'hyp', 'leg'], 'cong', ['ABC', 'DFE']),
      r('pyth', '三平方の定理と長さの正の平方根', ['right', 'hyp', 'leg'], 'other'),
      r('ninety', '二つの直角はともに90°', ['right'], 'angle')
    );
  }
  return [
    diagram(
      coords,
      ['ABCA', 'DFED'],
      ['BAC' + (right ? '!' : ''), 'FDE' + (right ? '!' : ''), 'ABC', 'DFE'],
      seed,
      ['AB', 'DF']
    ),
    {
      title: right ? '斜辺と一辺から角を示す' : '二通りの条件で合同を示す',
      prompt: right
        ? 'A、D が直角の三角形 ABC、DFE で、斜辺 BC = FE、AB = DF。∠ABC = ∠DFE を示そう。'
        : '△ABC と △DFE について、三組の辺と ∠BAC = ∠FDE が与えられています。∠ABC = ∠DFE を示そう。',
      plain: '印のある辺を合わせて、二つの三角形の対応を調べよう。',
      facts,
      givens: right ? ['leg', 'hyp', 'right'] : ['leg', 'hyp', 'other', 'angle'],
      goal: 'goal',
      rules,
      route: right ? ['rhs', 'cor'] : ['sss', 'cor'],
      pairSelection: ['AB', 'DF'],
      focusText: '一本の短い印で、等しいと示されている辺を二つ選ぼう。',
      vertex: {
        ask: '△ABC の頂点 C に対応する △DFE の頂点は？',
        choices: ['D', 'F', 'E'],
        answer: 'E',
      },
      theorem: right
        ? {
            ask: 'この直角三角形で、斜辺と一本の脚をそのまま使える条件は？',
            choices: ['斜辺と他の一辺', '直角だけ', '斜辺だけ'],
            answer: '斜辺と他の一辺',
          }
        : {
            ask: '角の条件を使わず、与えられた辺だけで示すには？',
            choices: ['三辺がそれぞれ等しい', '三つの角が等しい', '一辺が等しい'],
            answer: '三辺がそれぞれ等しい',
          },
    },
  ];
}
function similar(seed: number): [Diagram, TaskData] {
  const facts = [
    f('rays', 'D は辺 AB 上、E は辺 AC 上にある', ['A', 'D', 'E']),
    f('parallel', 'DE ∥ BC', ['DE', 'BC']),
    f('ratio', 'AD : AB = AE : AC', ['AD', 'AB', 'AE', 'AC']),
    f('common', '∠DAE = ∠BAC', ['BAC']),
    f('angle', '∠ADE = ∠ABC', ['ADE', 'ABC']),
    f('similar', '△ADE ∽ △ABC', ['A', 'D', 'E', 'B', 'C']),
    f('goal', 'DE : BC = AD : AB', ['DE', 'BC', 'AD', 'AB']),
  ];
  return [
    diagram(
      { A: [0, -4], B: [-2, 0], C: [5, 0], D: [-1, -2], E: [2.5, -2] },
      ['ABCA', 'DE', 'AD', 'AE'],
      ['BAC', 'ADE', 'ABC'],
      seed
    ),
    {
      title: '平行線で取り出す相似な三角形',
      prompt:
        'D は AB 上、E は AC 上、DE ∥ BC。AD : AB = AE : AC も与えられています。DE : BC = AD : AB を示そう。',
      plain: '小さい三角形と大きい三角形で、同じ位置にある辺の倍率を調べよう。',
      facts,
      givens: ['rays', 'parallel', 'ratio'],
      goal: 'goal',
      rules: [
        r('ray', '同じ二本の半直線が作る角', ['rays'], 'common'),
        r('angle', '平行線の同位角', ['parallel', 'rays'], 'angle'),
        r('aa', '二組の角がそれぞれ等しい', ['common', 'angle'], 'similar', ['ADE', 'ABC']),
        r('ratio-sas', '二組の辺の比が等しく、その間の角も等しい', ['ratio', 'common'], 'similar', ['ADE', 'ABC']),
        r('cor', '相似な図形の対応する辺の比', ['similar'], 'goal'),
      ],
      route: ['ray', 'angle', 'aa', 'cor'],
      pairSelection: ['ABC', 'ADE'],
      focusText: '辺 AB を横切る平行線 DE、BC によってできる、等しい同位角を二つ選ぼう。',
      vertex: {
        ask: '小さい三角形の頂点 E に対応する、大きい三角形の頂点は？',
        choices: ['A', 'B', 'C'],
        answer: 'C',
      },
      theorem: {
        ask: '角だけを使って相似を示す条件は？',
        choices: ['二組の角がそれぞれ等しい', '一組の角が等しい', '三組の辺がそれぞれ等しい'],
        answer: '二組の角がそれぞれ等しい',
      },
    },
  ];
}
function cyclic(seed: number): [Diagram, TaskData] {
  const facts = [
    f('right1', 'AC ⟂ BC', ['AC', 'BC', 'ACB']),
    f('right2', 'AD ⟂ BD', ['AD', 'BD', 'ADB']),
    f('side', 'C と D は直線 AB の同じ側にある', ['C', 'D', 'AB']),
    f('a', '∠ACB = 90°', ['ACB']),
    f('b', '∠ADB = 90°', ['ADB']),
    f('equal', '∠ACB = ∠ADB', ['ACB', 'ADB']),
    f('circleC', 'C は直径 AB の円上にある', ['A', 'B', 'C']),
    f('circleD', 'D は直径 AB の円上にある', ['A', 'B', 'D']),
    f('goal', 'A、B、C、D は同一円周上にある', ['A', 'B', 'C', 'D']),
  ];
  return [
    diagram(
      { A: [0, 0], B: [10, 0], C: [2, -4], D: [8, -4] },
      ['AB', 'ACB', 'ADB'],
      ['ACB!', 'ADB!'],
      seed
    ),
    {
      title: '円を描く前に四点が円にのることを示す',
      prompt: 'C と D は AB の同じ側にあり、AC ⟂ BC、AD ⟂ BD。四点が同一円周上にあることを示そう。',
      plain: 'まだ円は描かれていないよ。同じ二点 A、B を見る二つの角を比べよう。',
      facts,
      givens: ['right1', 'right2', 'side'],
      goal: 'goal',
      rules: [
        r('angleC', '垂直な AC と BC が作る角', ['right1'], 'a'),
        r('angleD', '垂直な AD と BD が作る角', ['right2'], 'b'),
        r('equals', 'どちらも90°である', ['a', 'b'], 'equal'),
        r('inverse', '円周角の定理の逆', ['side', 'equal'], 'goal'),
        r('thalesC', '直角の頂点 C は、斜辺 AB を直径とする円上にある', ['a'], 'circleC'),
        r('thalesD', '直角の頂点 D は、斜辺 AB を直径とする円上にある', ['b'], 'circleD'),
        r('diameter', '直径 AB をもつ円は一つ', ['circleC', 'circleD'], 'goal'),
      ],
      route: ['angleC', 'angleD', 'equals', 'inverse'],
      pairSelection: ['ACB', 'ADB'],
      focusText: '同じ二点 A、B を見込み、直角になる二つの角を選ぼう。',
      vertex: {
        ask: 'C を頂点とする直角と同じ線分 AB を見込む、もう一つの直角の頂点は？',
        choices: ['A', 'B', 'D'],
        answer: 'D',
      },
      theorem: {
        ask: '二つの円周角の候補が等しいことから、四点が同じ円にのることを示すには？',
        choices: ['円周角の定理の逆', '三角形の合同条件', '中点連結定理'],
        answer: '円周角の定理の逆',
      },
    },
  ];
}
export function makeProof(id: string, seed = 0): ProofTask {
  if (!(PROOF_IDS as readonly string[]).includes(id)) throw new RangeError('Unknown proof activity');
  const [diagram, data] =
    id === 'jr-proof'
      ? para(seed)
      : id === 'jr-cyclic'
        ? cyclic(seed)
        : id === 'jr-similarity-criteria'
          ? similar(seed)
          : twins(seed, id === 'jr-right-congruence');
  return { id, diagram, ...data };
}
