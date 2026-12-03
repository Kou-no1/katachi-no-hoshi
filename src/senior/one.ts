import { arc, figure, polar, type Figure, type XY } from '../junior/figures';
import { juniorSeed } from '../junior/catalog';
import type { LabKind, SeniorFamily, SeniorQuestion } from './types';

function family(
  key: string,
  title: string,
  topic: string,
  prerequisites: string[],
  lab: LabKind,
  generate: (s: number) => SeniorQuestion
): SeniorFamily {
  return {
    id: 'hs1-' + key,
    title,
    topic,
    prerequisites,
    lab,
    make: (seed) => generate(juniorSeed(seed)),
  };
}
function question(
  given: string,
  ask: string,
  fig: Figure,
  answer: string | number,
  hint: string,
  reason: string,
  unit?: string
): SeniorQuestion {
  return {
    given,
    ask,
    figure: fig,
    answer: { kind: 'scalar', value: String(answer) },
    hint,
    reason,
    unit,
  };
}
const triples = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
  [4, 3, 5],
  [12, 5, 13],
  [15, 8, 17],
  [24, 7, 25],
];
function right(adjacent: number, opposite: number) {
  return figure(
    'B が直角の三角形 ABC。AB は水平、BC は鉛直。',
    {
      A: [0, 0],
      B: [adjacent, 0],
      C: [adjacent, opposite],
    },
    ['ABCA'],
    [],
    'ABC',
    ['AB', 'BC']
  );
}
function unitCircle(angle: number) {
  const P = polar(angle),
    O: XY = [0, 0],
    H: XY = [P[0], 0];
  const f = figure(
    '原点 O の単位円。正の x 軸 OX から反時計回りに OP まで角を測る。H は P の垂足。',
    {
      O,
      P,
      H,
      X: [1.16, 0],
      L: [-1.16, 0],
      U: [0, 1.16],
      D: [0, -1.16],
    },
    ['LX', 'DU', 'OP', 'PH'],
    [],
    'OPHX',
    ['OH', 'PH']
  );
  f.curves.push({ points: arc(O, 1, 1) }, { points: arc(O, 0.22, 0.22, 0, angle) });
  return f;
}
function includedAngle(ab: number, ac: number, degrees: number) {
  return figure(
    '三角形 ABC の A で、辺 AB と AC が与えられた角で交わる。',
    {
      A: [0, 0],
      B: [ab, 0],
      C: polar(degrees, ac),
    },
    ['ABCA'],
    [],
    'ABC',
    ['AB', 'AC']
  );
}
const special = [
  { d: 30, sin: '1/2', cos: '√3/2', tan: '√3/3' },
  { d: 45, sin: '√2/2', cos: '√2/2', tan: '1' },
  { d: 60, sin: '√3/2', cos: '1/2', tan: '√3' },
] as const;
const trig = '三角比';
const metric = '図形の計量';

export const one: SeniorFamily[] = [
  family('ratio', '拡大しても変わらない辺の比', trig, ['jr-similar', 'jr-pythagoras'], 'trig', (s) => {
    const [x, y, z] = triples[s],
      k = 2 + (s % 3);
    const f = figure(
      'DE と BC が平行な入れ子の直角三角形 ADE、ABC。',
      {
        A: [0, 0],
        D: [x, 0],
        E: [x, y],
        B: [k * x, 0],
        C: [k * x, k * y],
      },
      ['ABCA', 'DE'],
      [],
      'ABCDE',
      ['DE', 'BC']
    );
    return question(
      `∠ADE＝∠ABC＝90°。AD＝${x}、DE＝${y}、AE＝${z}。三角形 ABC は ADE を A を中心に ${k} 倍したもの。`,
      '大きい三角形の BC/AC を求めよう。',
      f,
      `${y}/${z}`,
      '拡大すると分子と分母はそれぞれ何倍になるだろう。',
      `BC/AC＝${k * y}/${k * z}＝${y}/${z}。同じ鋭角に対する「対辺/斜辺」は大きさによらず、これが sin A。`
    );
  }),
  family('sine', '傾いたはしごの到達点', trig, ['hs1-ratio'], 'trig', (s) => {
    const [x, y, z] = triples[s],
      k = (s % 3) + 1;
    return question(
      `水平な地面 AB と鉛直な壁 BC に長さ ${k * z} m のはしご AC をかけた。地面との角を A とし、sin A＝${y}/${z}。`,
      'はしごの先 C は地面から何 m の高さにある？',
      right(x * k, y * k),
      k * y,
      '角 A の向かいが高さ BC、斜辺がはしご AC。',
      `sin A＝BC/AC より BC＝${k * z}×${y}/${z}＝${k * y} m。`,
      'm'
    );
  }),
  family('cosine', '斜面を水平に投影する', trig, ['hs1-ratio'], 'trig', (s) => {
    const [x, y, z] = triples[s],
      k = (s % 4) + 1;
    return question(
      `斜面 AC の長さは ${k * z} m。水平線 AB との角 A について cos A＝${x}/${z}。C から AB に下ろした垂線の足は B。`,
      '斜面の水平距離 AB は何 m？',
      right(k * x, k * y),
      k * x,
      '水平距離は角 A にはさまれた直角辺。',
      `cos A＝AB/AC。したがって AB＝${k * z}×${x}/${z}＝${k * x} m。`,
      'm'
    );
  }),
  family('tangent', '勾配から坂の水平距離を逆算する', trig, ['hs1-ratio'], 'trig', (s) => {
    const x = 4 + s,
      y = 1 + (s % 3),
      k = 2 + (s % 4);
    return question(
      `坂 AC の高低差 BC は ${y * k} m。地面 AB となす角 A について tan A＝${y}/${x}。`,
      '水平距離 AB は何 m？',
      right(x * k, y * k),
      x * k,
      'tan A は「高低差÷水平距離」。',
      `tan A＝BC/AB より AB＝${y * k}÷(${y}/${x})＝${x * k} m。`,
      'm'
    );
  }),
  family(
    'special-angle',
    '特別な角の三角比を辺から求める',
    trig,
    ['jr-special-right', 'hs1-ratio'],
    'trig',
    (s) => {
      const v = special[s % 3],
        fn = (['sin', 'cos', 'tan'] as const)[Math.floor(s / 3)];
      const [x, y] = polar(v.d);
      return question(
        `B が直角、∠A＝${v.d}° の三角形 ABC。`,
        `${fn} A の正確な値を求めよう。`,
        right(x, y),
        v[fn],
        v.d === 45 ? '直角二等辺三角形の辺の比を使おう。' : '正三角形を高さで二分し、辺の比を使おう。',
        `角に隣り合う直角辺、対辺、斜辺の比は ${v.d === 30 ? '√3：1：2' : v.d === 60 ? '1：√3：2' : '1：1：√2'}。したがって ${fn} A＝${v[fn]}。`
      );
    }
  ),
  family('obtuse', '鈍角で三角比の符号を決める', trig, ['hs1-special-angle'], 'trig', (s) => {
    const v = special[s % 3],
      d = 180 - v.d,
      fn = (['cos', 'sin', 'tan'] as const)[Math.floor(s / 3)];
    const result = (fn === 'sin' ? '' : '-') + v[fn];
    return question(
      `単位円で ∠XOP＝${d}°。OX は x 軸の正の向き。`,
      `${fn} ${d}° の正確な値を求めよう。`,
      unitCircle(d),
      result,
      'P を y 軸に関して折り返すと、第1象限のどの角に重なる？',
      `基準となる鋭角は ${v.d}°。第2象限では x＜0、y＞0。${fn === 'sin' ? 'sin は y 座標' : fn === 'cos' ? 'cos は x 座標' : 'tan は y/x'}なので ${fn} ${d}°＝${result}。`
    );
  }),
  family(
    'identity',
    '一つの三角比から残りを復元する',
    trig,
    ['hs1-sine', 'hs1-obtuse', 'jr-pythagoras'],
    'trig',
    (s) => {
      const [x, y, z] = triples[s],
        obtuse = s % 2 === 1,
        sign = obtuse ? '-' : '';
      const a = (Math.atan2(y, obtuse ? -x : x) * 180) / Math.PI;
      return question(
        `θ は${obtuse ? '鈍角' : '鋭角'}で sin θ＝${y}/${z}。`,
        'cos θ の正確な値を求めよう。',
        unitCircle(a),
        `${sign}${x}/${z}`,
        '単位円の半径から sin²θ＋cos²θ＝1。最後に符号を選ぼう。',
        `cos²θ＝1−(${y}/${z})²＝${x * x}/${z * z}。θ は${obtuse ? '鈍角なので負' : '鋭角なので正'}を選び、cos θ＝${sign}${x}/${z}。`
      );
    }
  ),
  family(
    'complement',
    '余角で見る辺を交換する',
    trig,
    ['jr-triangle-angles', 'hs1-cosine'],
    'trig',
    (s) => {
      const [x, y, z] = triples[s],
        flip = s % 2 === 1;
      const fn = flip ? 'sin' : 'cos',
        other = flip ? 'cos' : 'sin',
        n = flip ? y : x;
      return question(
        `B が直角の三角形 ABC。${fn} A＝${n}/${z}。`,
        `${other} C を求めよう。`,
        right(x, y),
        `${n}/${z}`,
        'A と C の和は 90°。同じ辺を二つの角から見てみよう。',
        `斜辺は共通の AC。辺 ${flip ? 'BC' : 'AB'} は角 A の${flip ? '対辺' : '隣辺'}で、角 C の${flip ? '隣辺' : '対辺'}。よって ${other} C＝${fn} A＝${n}/${z}。`
      );
    }
  ),
  family('sine-rule', '二つの角から向かいの辺を移す', metric, ['hs1-special-angle'], 'triangle', (s) => {
    const a = s % 2 ? 30 : 45,
      b = s % 2 ? 45 : 60,
      scale = 2 + s,
      sinA = special.find((v) => v.d === a)!.sin,
      sinB = special.find((v) => v.d === b)!.sin;
    const rad = Math.PI / 180,
      x = (scale * Math.sin(b * rad)) / Math.sin(a * rad);
    const ab = (scale * Math.sin((180 - a - b) * rad)) / Math.sin(a * rad);
    return question(
      `三角形 ABC で ∠A＝${a}°、∠B＝${b}°、BC＝${scale}。`,
      '辺 CA の長さを求めよう。',
      includedAngle(ab, x, a),
      `${scale}*(${sinB})/(${sinA})`,
      'それぞれの角と向かいの辺を組にしよう。',
      `正弦定理から CA/sin B＝BC/sin A。CA＝${scale}×(${sinB})÷(${sinA})。`
    );
  }),
  family(
    'circumradius',
    '三角形から外接円の半径を復元する',
    metric,
    ['hs1-sine-rule', 'jr-inscribed'],
    'circle',
    (s) => {
      const a = [30, 45, 60, 120][s % 4],
        radius = 2 + s,
        side = a === 30 ? String(radius) : `${radius}√${a === 45 ? '2' : '3'}`;
      const O: XY = [0, 0],
        B = polar(-a, radius),
        C = polar(a, radius),
        A = polar(180, radius);
      const f = figure(
        'A、B、C を通る円の中心 O と弦 BC。',
        { A, B, C, O },
        ['ABCA'],
        ['OB', 'OC'],
        'ABCO',
        ['BC']
      );
      f.curves.push({ points: arc(O, radius, radius) });
      return question(
        `円に内接する三角形 ABC で ∠A＝${a}°、BC＝${side.replaceAll('*', '×')}。`,
        '外接円の半径を求めよう。',
        f,
        radius,
        '正弦定理の BC/sin A は何を表す？',
        `BC/sin A は外接円の直径 2R。R＝BC/(2 sin A)＝${radius}。`
      );
    }
  ),
  family(
    'cosine-rule',
    '二辺とその間の角から対辺を測る',
    metric,
    ['hs1-cosine', 'jr-pythagoras'],
    'triangle',
    (s) => {
      const ab = 3 + s,
        ac = 4 + (s % 4),
        a = s % 2 ? 120 : 60,
        square = ab * ab + ac * ac + (a === 60 ? -1 : 1) * ab * ac;
      return question(
        `三角形 ABC で AB＝${ab}、AC＝${ac}、∠A＝${a}°。`,
        '辺 BC の長さを正確に求めよう。',
        includedAngle(ab, ac, a),
        `√${square}`,
        '対辺の二乗に余弦定理を使おう。鈍角では cos A の符号にも注意。',
        `BC²＝AB²＋AC²−2AB・AC cos A＝${square}。長さは正なので BC＝√${square}。`
      );
    }
  ),
  family(
    'area',
    '高さが示されていない三角形の面積',
    metric,
    ['hs1-sine', 'el-triangle-area'],
    'triangle',
    (s) => {
      const u = 4 + s,
        v = 3 + (s % 4),
        a = [30, 45, 60, 120][s % 4],
        sn = special.find((t) => t.d === Math.min(a, 180 - a))!.sin;
      const f = includedAngle(u, v, a);
      f.points.H = [f.points.C[0], 0];
      f.guides.push('CH', 'HB');
      return question(
        `AB＝${u}、AC＝${v}、∠A＝${a}°。`,
        '三角形 ABC の面積を求めよう。',
        f,
        `${u * v}*(${sn})/2`,
        'C から直線 AB に下ろした高さを sin A で表そう。',
        `高さは AC sin A。面積は (1/2)×${u}×${v}×(${sn})。`
      );
    }
  ),
  family(
    'measurement',
    '三辺の実測値から土地の面積を求める',
    metric,
    ['hs1-cosine-rule', 'hs1-area'],
    'triangle',
    (s) => {
      const k = 1 + Math.floor(s / 2),
        [ab, ac, bc, area] = s % 2 ? [13, 15, 14, 84] : [5, 5, 6, 12];
      const a = (Math.acos((ab * ab + ac * ac - bc * bc) / (2 * ab * ac)) * 180) / Math.PI;
      const half = ((ab + ac + bc) * k) / 2;
      return question(
        `三角形の土地の境界を測ると AB＝${ab * k} m、AC＝${ac * k} m、BC＝${bc * k} m。`,
        'この土地の面積は何 m²？',
        includedAngle(ab * k, ac * k, a),
        area * k * k,
        '半周長 s を求め、ヘロンの公式 √(s(s−a)(s−b)(s−c)) を使える。',
        `半周長は ${half} m。面積は √(${half}×${half - ab * k}×${half - ac * k}×${half - bc * k})＝${area * k * k} m²。`,
        'm²'
      );
    }
  ),
  family(
    'survey',
    '二つの観測点から塔の高さを求める',
    metric,
    ['hs1-tangent', 'jr-similar'],
    'triangle',
    (s) => {
      const far = 3 + (s % 3),
        near = 1 + (s % 2),
        height = 3 + s,
        d = height * (far - near);
      const f = figure(
        '遠い観測点 A、近い観測点 B、塔の足 O がこの順で水平に並ぶ。T は塔の先。',
        {
          A: [-far * height, 0],
          B: [-near * height, 0],
          O: [0, 0],
          T: [0, height],
        },
        ['AOT', 'AT', 'BT'],
        [],
        'ABOT',
        ['AT', 'BT']
      );
      return question(
        `水平な地面に A、B、塔の足 O がこの順に並び、AB＝${d} m。地面から塔の先 T を見上げる角の tan は A で 1/${far}、B で 1/${near}。`,
        '塔の高さ OT は何 m？',
        f,
        height,
        '高さを h とおくと、AO と BO はそれぞれ h の何倍？',
        `AO＝${far}h、BO＝${near}h だから (${far}−${near})h＝${d}。h＝${height} m。`,
        'm'
      );
    }
  ),
];
