import { arc, figure, polar, type Figure, type XY } from '../junior/figures';
import { juniorSeed } from '../junior/catalog';
import type { Answer, LabKind, SeniorFamily, SeniorQuestion } from './types';

function family(
  key: string,
  title: string,
  topic: string,
  prerequisites: string[],
  lab: LabKind,
  generate: (s: number) => SeniorQuestion,
  workshop?: string
): SeniorFamily {
  return {
    id: 'hsa-' + key,
    title,
    topic,
    prerequisites,
    lab,
    workshop,
    make: (seed) => generate(juniorSeed(seed)),
  };
}
function question(
  given: string,
  ask: string,
  f: Figure,
  value: number | string | Answer,
  hint: string,
  reason: string,
  unit?: string
): SeniorQuestion {
  const answer: Answer = typeof value === 'object' ? value : { kind: 'scalar', value: String(value) };
  return { given, ask, figure: f, answer, hint, reason, unit };
}
function weighted(a: XY, b: XY, u: number, v: number): XY {
  return [(a[0] * u + b[0] * v) / (u + v), (a[1] * u + b[1] * v) / (u + v)];
}
function addCircle(f: Figure, o: XY, r: number) {
  f.curves.push({ points: arc(o, r, r) });
  return f;
}
const centers = '三角形の五心',
  ratios = '三角形と線分比',
  circles = '円の性質',
  solids = '空間図形';
const similarity = '#proof/jr-similarity-criteria',
  cyclic = '#proof/jr-cyclic';
const bisectors = '#task/aux-07-02',
  radii = '#task/aux-09-01';

function rightTriangle(s: number) {
  const k = 1 + Math.floor(s / 2),
    [b, c, a] = s % 2 ? [5, 12, 13] : [3, 4, 5];
  const A: XY = [0, 0],
    B: XY = [c * k, 0],
    C: XY = [0, b * k];
  return { A, B, C, b: b * k, c: c * k, a: a * k };
}
function transversal(s: number, external: boolean) {
  const u = 1 + (s % 3),
    v = u + 2 + (s % 2),
    w = 2 + (s % 4),
    k = 2 + Math.floor(s / 3);
  const A: XY = [0, k * (external ? v - u : u + v)],
    B: XY = [0, 0],
    C: XY = [(v + w) * k, 0];
  const D = weighted(B, C, v, w),
    E = weighted(C, A, w, u);
  const F = weighted(A, B, external ? -u : u, v);
  const f = figure(
    external
      ? '三角形 ABC の二辺を切り、辺 AB の延長と F で交わる直線 EDF。'
      : '三角形 ABC の内部で三本の線分 AD、BE、CF が一点で交わる。',
    { A, B, C, D, E, F },
    external ? ['ABCA', 'EF', 'BF'] : ['ABCA', 'AD', 'BE', 'CF'],
    [],
    'ABCDEF'
  );
  return { u, v, w, k, f };
}
function secantFigure(a: number, b: number, c: number, d: number) {
  const O: XY = [(a + b) / 2, 0],
    cos = (c + d) / (a + b),
    sin = Math.sqrt(1 - cos * cos);
  const f = figure(
    '円の外の点 P から二本の割線を引き、それぞれ A、B と C、D の順で円と交わる。',
    {
      P: [0, 0],
      A: [a, 0],
      B: [b, 0],
      C: [c * cos, c * sin],
      D: [d * cos, d * sin],
    },
    ['PB', 'PD'],
    ['AD', 'BC'],
    'PABCD'
  );
  return addCircle(f, O, (b - a) / 2);
}
function polyhedron(n: number, pyramid: boolean) {
  const names = 'ABCDEF'.slice(0, n),
    top = 'GHIJKL'.slice(0, n),
    points: Record<string, XY> = {};
  const paths = [names + names[0]];
  if (pyramid) points.P = [0, 2.1];
  else paths.push(top + top[0]);
  for (let i = 0; i < n; i++) {
    const [x, y] = polar((360 * i) / n + 17);
    points[names[i]] = [x, y * 0.42];
    if (!pyramid) points[top[i]] = [x + 0.12, y * 0.42 + 1.8];
    paths.push(names[i] + (pyramid ? 'P' : top[i]));
  }
  return figure(
    `底面が ${n} 角形の凸な${pyramid ? '角錐' : '角柱'}。すべての辺を表示。`,
    points,
    paths,
    [],
    ''
  );
}
export const geometryA: SeniorFamily[] = [
  family(
    'centroid',
    '中線をたどって重心の位置を決める',
    centers,
    ['jr-midsegment', 'jr-parallel-ratio'],
    'triangle',
    (s) => {
      const k = s + 1,
        m = 3 * k,
        A: XY = [k * 2, m],
        B: XY = [-k, 0],
        C: XY = [5 * k, 0];
      const M = weighted(B, C, 1, 1),
        N = weighted(A, C, 1, 1),
        G = weighted(A, M, 1, 2);
      const f = figure(
        '三角形 ABC の中線 AM と BN の交点 G。',
        { A, B, C, M, N, G },
        ['ABCA', 'AM', 'BN'],
        [],
        'ABCMNG',
        ['AG', 'GM']
      );
      return question(
        `M は BC の中点、N は AC の中点。中線 AM と BN の交点を G とし、AM＝${m}。`,
        'AG の長さはいくつ？',
        f,
        2 * k,
        '中点 M、N を結ぶと、MN は AB に平行で長さは半分。',
        `△ABG と △MNG は相似で、AG：GM＝AB：MN＝2：1。よって AG＝(2/3)×${m}＝${2 * k}。`
      );
    },
    '#task/aux-07-01'
  ),
  family(
    'incenter',
    '内心から三辺までの距離を使う',
    centers,
    ['jr-bisect-angle', 'el-triangle-area'],
    'triangle',
    (s) => {
      const { A, B, C, a, b, c } = rightTriangle(s),
        r = (b + c - a) / 2,
        I: XY = [r, r];
      const f = figure(
        '三角形 ABC の内接円。I は三つの角の二等分線の交点。',
        { A, B, C, I, H: [r, 0] },
        ['ABCA'],
        ['AI', 'BI', 'CI', 'IH'],
        'ABCI',
        ['IH']
      );
      addCircle(f, I, r);
      return question(
        `A が直角の三角形 ABC。AB＝${c}、AC＝${b}、BC＝${a}。内心を I とする。`,
        '内接円の半径を求めよう。',
        f,
        r,
        'I と三頂点を結ぶと、三つの三角形の高さをすべて内接円の半径 r にできる。',
        `面積は ${(b * c) / 2}。三つの面積を足すと (${a}＋${b}＋${c})r/2＝${(b * c) / 2} だから r＝${r}。`
      );
    }
  ),
  family(
    'circumcenter',
    '外心は三角形の外にもある',
    centers,
    ['jr-bisector', 'jr-coordinate-distance'],
    'circle',
    (s) => {
      const k = 1 + Math.floor(s / 2),
        y = (s % 2 ? 6 : 2) * k,
        oy = s % 2 ? 2 * k : -2 * k;
      const A: XY = [0, 0],
        B: XY = [8 * k, 0],
        C: XY = [2 * k, y],
        O: XY = [4 * k, oy];
      const f = figure(
        '三角形 ABC の外接円。AB の垂直二等分線は O を通る。',
        { A, B, C, O, M: [4 * k, 0] },
        ['ABCA'],
        ['OM', 'OA', 'OC'],
        'ABCO',
        ['OA', 'OB', 'OC']
      );
      addCircle(f, O, Math.hypot(...O));
      return question(
        `A(0,0)、B(${8 * k},0)、C(${2 * k},${y}) を通る円の中心を O とする。`,
        '外心 O の座標 (x,y) を求めよう。',
        f,
        { kind: 'tuple', values: [String(4 * k), String(oy)] },
        'OA＝OB から x が決まる。次に OA²＝OC² とおいて y を求めよう。',
        `AB の垂直二等分線は x＝${4 * k}。OA²＝OC² より (${4 * k})²＋y²＝(${2 * k})²＋(y−${y})²。これを解いて y＝${oy}。`
      );
    }
  ),
  family(
    'orthocenter',
    '二本の高さから垂心を決める',
    centers,
    ['jr-perpendicular', 'jr-similar'],
    'triangle',
    (s) => {
      const k = 1 + Math.floor(s / 2),
        b = 6 * k,
        x = (s % 2 ? 3 : 2) * k,
        y = (s % 2 ? 3 : 4) * k;
      // Keep the triangle acute, and H distinct from its vertices.
      const height = y + k,
        hy = (x * (b - x)) / height,
        H: XY = [x, hy],
        A: XY = [0, 0],
        B: XY = [b, 0],
        C: XY = [x, height];
      const t = (b * x) / (x * x + height * height),
        N: XY = [x * t, height * t];
      const f = figure(
        'C から AB、B から AC に下ろした垂線が H で交わる。',
        { A, B, C, H, M: [x, 0], N },
        ['ABCA', 'CM', 'BN'],
        [],
        'ABCH',
        ['CM', 'BN']
      );
      return question(
        `A(0,0)、B(${b},0)、C(${x},${height})。二本の高さの交点を H とする。`,
        '垂心 H の座標 (x,y) を求めよう。',
        f,
        { kind: 'tuple', values: [String(x), `${x * (b - x)}/${height}`] },
        'C を通る高さは縦の直線。B を通る高さは AC に垂直。',
        `H の x 座標は ${x}。AC の傾きは ${height}/${x} なので、B を通る高さの傾きは −${x}/${height}。よって y＝${x}×(${b}−${x})/${height}。`
      );
    }
  ),
  family(
    'excenter',
    '傍心と辺の延長で面積を分ける',
    centers,
    ['hsa-incenter', 'jr-bisect-angle'],
    'triangle',
    (s) => {
      const { A, B, C, a, b, c } = rightTriangle(s),
        r = (a + b + c) / 2,
        J: XY = [r, r];
      const f = figure(
        'A に対する傍接円は BC と辺 AB、AC の延長に接する。',
        { A, B, C, J, T: [r, 0], U: [0, r] },
        ['ABCA', 'BT', 'CU'],
        ['AJ', 'BJ', 'CJ', 'JT'],
        'ABCJ',
        ['BJ', 'CJ']
      );
      addCircle(f, J, r);
      return question(
        `∠A＝90°、AB＝${c}、AC＝${b}、BC＝${a}。辺 BC と辺 AB、AC の延長に接する傍接円の中心を J とする。`,
        'A に対する傍接円の半径を求めよう。',
        f,
        r,
        '△ABC の面積は △ABJ と △ACJ の面積の和から △BCJ の面積を引いたもの。',
        `直線 AB、AC、BC と J の距離はいずれも r。面積 ${(b * c) / 2}＝(${c}＋${b}−${a})r/2 より r＝${r}。`
      );
    }
  ),
  family(
    'bisector-ratio',
    '内角の二等分線で辺を分ける',
    ratios,
    ['jr-bisect-angle', 'jr-parallel-ratio'],
    'triangle',
    (s) => {
      const { A, B, C, a, b, c } = rightTriangle(s),
        D = weighted(B, C, b, c);
      const f = figure(
        '角 A の内角二等分線 AD が辺 BC を D で分ける。',
        { A, B, C, D },
        ['ABCA', 'AD'],
        [],
        'ABCD',
        ['BD', 'DC']
      );
      return question(
        `AB＝${c}、AC＝${b}、BC＝${a}。∠BAC の二等分線が BC と D で交わる。`,
        '長さ BD を求めよう。',
        f,
        `${a * c}/${b + c}`,
        'BD と DC の比を、角 A をはさむ二辺で表そう。',
        `BD：DC＝AB：AC＝${c}：${b}。したがって BD＝${a}×${c}/(${b}＋${c})。`
      );
    },
    bisectors
  ),
  family(
    'external-bisector',
    '外角の二等分線と外分',
    ratios,
    ['hsa-bisector-ratio', 'jr-similar'],
    'triangle',
    (s) => {
      const { A, B, C, a, b, c } = rightTriangle(s),
        D = weighted(B, C, -b, c);
      const f = figure(
        '外角の二等分線 AD と BC の延長の交点 D。B、C、D はこの順。',
        { A, B, C, D },
        ['ABCA', 'CD', 'AD'],
        [],
        'ABCD',
        ['CD']
      );
      return question(
        `AB＝${c}、AC＝${b}、BC＝${a}。頂点 A の外角の二等分線と辺 BC の延長が D で交わり、B、C、D はこの順に並ぶ。`,
        'CD の長さを求めよう。',
        f,
        `${a * b}/${c - b}`,
        '外分でも BD：DC＝AB：AC。BD と CD の差は BC。',
        `CD＝x とおくと (${a}＋x)：x＝${c}：${b}。よって x＝${a * b}/${c - b}。`
      );
    },
    similarity
  ),
  family(
    'ceva',
    '三本の線が一点を通る条件',
    ratios,
    ['jr-area-ratio', 'hsa-bisector-ratio'],
    'triangle',
    (s) => {
      const { u, v, w, k, f } = transversal(s, false);
      return question(
        `D、E、F はそれぞれ BC、CA、AB 上。AD、BE、CF は一点で交わる。BD：DC＝${w}：${v}、CE：EA＝${u}：${w}、AF＝${k * v}。`,
        'FB の長さを求めよう。',
        f,
        k * u,
        '三角形を一周する向きで BD/DC、CE/EA、AF/FB を掛ける。',
        `チェバの定理より (${w}/${v})×(${u}/${w})×(${k * v}/FB)＝1。FB＝${k * u}。`
      );
    },
    similarity
  ),
  family(
    'menelaus',
    '一直線上の三点と外分比',
    ratios,
    ['jr-parallel-ratio', 'hsa-external-bisector'],
    'triangle',
    (s) => {
      const { u, v, w, k, f } = transversal(s, true);
      return question(
        `D は辺 BC 上、E は辺 CA 上、F は AB の B 側の延長上にあり、D、E、F は一直線上。BD：DC＝${w}：${v}、CE：EA＝${u}：${w}、AB＝${k * (v - u)}。`,
        'BF の長さを求めよう。',
        f,
        k * u,
        '線分の長さを正で表すと、三つの比の積は 1。AF＝AB＋BF を使おう。',
        `メネラウスの定理から AF/FB＝${v}/${u}。AF−BF＝${k * (v - u)} なので BF＝${k * u}。`
      );
    },
    similarity
  ),
  family(
    'cyclic',
    '内接四角形の対角を弧から読む',
    circles,
    ['jr-inscribed', 'jr-cyclic'],
    'circle',
    (s) => {
      const angle = 48 + 7 * s,
        O: XY = [0, 0];
      const f = figure(
        'A、B、C、D がこの順に円周上に並ぶ。',
        { A: polar(0), B: polar(180 - angle), C: polar(180), D: polar(180 + angle), O },
        ['ABCDA'],
        ['BO', 'DO'],
        'ABCD',
        ['AB', 'AD']
      );
      addCircle(f, O, 1);
      return question(
        `四角形 ABCD は円に内接し、∠DAB＝${angle}°。`,
        '反対側の角 BCD は何度？',
        f,
        180 - angle,
        '∠DAB と ∠BCD が見込む二つの弧をつなげると、一周になる。',
        `円周角は対応する弧の中心角の半分。対角の和は 360°/2＝180° だから、∠BCD＝${180 - angle}°。`,
        '°'
      );
    },
    cyclic
  ),
  family(
    'tangent-chord',
    '接線と弦の角を円周角へ移す',
    circles,
    ['jr-tangent', 'jr-inscribed'],
    'circle',
    (s) => {
      const angle = 25 + s * 6,
        O: XY = [0, 0],
        A: XY = [1, 0],
        T: XY = [1, 1],
        B = polar(2 * angle),
        C = polar(210 + angle / 2);
      const f = figure(
        '円上の点 A での接線 AT と弦 AB。C は A から B への小弧の外にある。',
        { A, T, B, C, O },
        ['TA', 'ABCA'],
        ['OA', 'OB'],
        'ATBC',
        ['AT', 'AB']
      );
      addCircle(f, O, 1);
      return question(
        `AT は A での接線で、∠TAB＝${angle}°。C は小弧 AB の外の円周上にある。`,
        '∠ACB は何度？',
        f,
        angle,
        '中心 O と A、B を結ぶ。OA⊥AT と OA＝OB に注目。',
        `∠OAB＝90°−${angle}°。△OAB は二等辺なので、小弧 AB の中心角は ${2 * angle}°。これを見込む円周角は ${angle}°。`,
        '°'
      );
    },
    radii
  ),
  family(
    'power-chords',
    '交わる二弦の分割長',
    circles,
    ['jr-inscribed', 'jr-similarity-criteria'],
    'circle',
    (s) => {
      const k = s + 1,
        a = 2 * k,
        b = 6 * k,
        c = 3 * k,
        d = 4 * k,
        O: XY = [(b - a) / 2, (d - c) / 2];
      const f = figure(
        '円内の点 P で弦 AB と CD が交わる。',
        { A: [-a, 0], P: [0, 0], B: [b, 0], C: [0, -c], D: [0, d] },
        ['AB', 'CD'],
        ['AC', 'DB'],
        'APBCD',
        ['PA', 'PB']
      );
      addCircle(f, O, Math.hypot(a + O[0], O[1]));
      return question(
        `円内で弦 AB と CD が P で交わる。PA＝${a}、PB＝${b}、PC＝${c}。`,
        'PD の長さを求めよう。',
        f,
        d,
        '補助線 AC と DB を引き、対頂角と同じ弧に対する円周角を探そう。',
        `△APC∽△DPB なので PA/PD＝PC/PB。方べきの定理 PA・PB＝PC・PD から PD＝${d}。`
      );
    },
    cyclic
  ),
  family(
    'power-secant',
    '二本の割線と円の外の点',
    circles,
    ['hsa-power-chords', 'jr-similar'],
    'circle',
    (s) => {
      const k = 1 + s,
        a = 2 * k,
        b = 12 * k,
        c = 3 * k,
        d = 8 * k;
      return question(
        `円の外の P から引いた割線に P、A、B と P、C、D がこの順に並ぶ。PA＝${a}、AB＝${b - a}、PC＝${c}。`,
        '円の内部にある部分 CD の長さを求めよう。',
        secantFigure(a, b, c, d),
        d - c,
        '方べきに使う PB、PD は P から遠い交点までの全長。',
        `PB＝${b}。PA・PB＝PC・PD より PD＝${d}。このうち円内の部分は CD＝${d}−${c}＝${d - c}。`
      );
    },
    similarity
  ),
  family(
    'power-tangent',
    '接点までの距離を割線から求める',
    circles,
    ['hsa-power-secant', 'hsa-tangent-chord'],
    'circle',
    (s) => {
      const k = s + 1,
        O: XY = [5 * k, 0],
        T: XY = [(16 * k) / 5, (12 * k) / 5];
      const f = figure(
        'P から円に引いた接線 PT と、円を A、B の順に通る割線。',
        { P: [0, 0], A: [2 * k, 0], B: [8 * k, 0], O, T },
        ['PB', 'PT'],
        ['OT'],
        'PABT',
        ['PT']
      );
      addCircle(f, O, 3 * k);
      return question(
        `円の外の P から接線 PT と割線 PAB を引いた。PA＝${2 * k}、AB＝${6 * k}。`,
        '接線の長さ PT を求めよう。',
        f,
        4 * k,
        '二つの交点が接点に重なる場合の方べきを使おう。',
        `PT²＝PA・PB＝${2 * k}×${8 * k}＝${16 * k * k}。長さは正なので PT＝${4 * k}。`
      );
    },
    radii
  ),
  family(
    'circle-position',
    '半径と中心間距離から二円を分類する',
    circles,
    ['jr-coordinate-distance', 'jr-tangent'],
    'circle',
    (s) => {
      const labels = ['外部で離れる', '外接する', '2点で交わる', '内接する', '一方が他方の内部にある'];
      const k = 1 + Math.floor(s / 5),
        big = (5 + (s % 2)) * k,
        small = 2 * k,
        index = s % 5;
      const d = [big + small + k, big + small, big, big - small, big - small - k][index],
        O: XY = [0, 0],
        P: XY = [d, 0];
      const f = figure('中心が O と P の二つの円と、その中心を結んだ線分。', { O, P }, ['OP'], [], 'OP');
      addCircle(f, O, big);
      addCircle(f, P, small);
      const start = (s * 3 + 2) % 5,
        ordered = [...labels.slice(start), ...labels.slice(0, start)];
      return question(
        `二つの円の半径は ${big} と ${small}、中心間距離は ${d}。`,
        '二つの円の位置関係を選ぼう。',
        f,
        { kind: 'choice', value: labels[index], choices: ordered },
        '中心間距離を「半径の和」「半径の差」の両方と比較しよう。',
        `半径の和は ${big + small}、差は ${big - small}。距離 ${d} は${['和より大きい', '和に等しい', '差より大きく、和より小さい', '差に等しい', '差より小さい'][index]}ため、${labels[index]}。`
      );
    }
  ),
  family(
    'common-chord',
    '二円の共通弦の長さ',
    circles,
    ['jr-bisector', 'jr-pythagoras', 'hsa-circle-position'],
    'circle',
    (s) => {
      const k = 1 + Math.floor(s / 2),
        [x, z, h, r, t] = (s % 2 ? [7, 10, 24, 25, 26] : [5, 9, 12, 13, 15]).map((v) => v * k),
        d = x + z;
      const O: XY = [0, 0],
        P: XY = [d, 0],
        H: XY = [x, 0];
      const f = figure(
        '二円の交点 A、B を結ぶ共通弦と、中心を結ぶ直線 OP は H で直交。',
        { O, P, H, A: [x, h], B: [x, -h] },
        ['AB', 'OP'],
        ['OA', 'PA'],
        'OPABH',
        ['AH']
      );
      addCircle(f, O, r);
      addCircle(f, P, t);
      return question(
        `半径 ${r} の円 O と半径 ${t} の円 P は A、B で交わる。OP＝${d}。`,
        '共通弦 AB の長さを求めよう。',
        f,
        2 * h,
        'H を AB と OP の交点、OH＝x として二つの直角三角形で AH² を表そう。',
        `${r}²−x²＝${t}²−(${d}−x)² より x＝${x}。AH＝${h}。中心線は共通弦を二等分するから AB＝${2 * h}。`
      );
    },
    radii
  ),
  family(
    'euler-polyhedron',
    '凸多面体の頂点・辺・面を結ぶ',
    solids,
    ['jr-prism', 'jr-pyramid', 'jr-polygon'],
    'space',
    (s) => {
      const n = 3 + (s % 4),
        pyramid = s >= 4,
        vertices = pyramid ? n + 1 : 2 * n,
        faces = pyramid ? n + 1 : n + 2;
      return question(
        `図は凸な${n} 角${pyramid ? '錐' : '柱'}。頂点は ${vertices} 個、底面も含めて面は ${faces} 枚ある。`,
        'この多面体の辺は何本？',
        polyhedron(n, pyramid),
        vertices + faces - 2,
        '凸多面体のオイラーの公式 V−E＋F＝2 で、V は頂点数、F は面数。',
        `E＝V＋F−2＝${vertices}＋${faces}−2＝${vertices + faces - 2}。図でも${pyramid ? '底面の辺と頂点から底面に至る辺を数えられる' : '二つの底面の辺と、それらを結ぶ辺を数えられる'}。`,
        '本'
      );
    }
  ),
  family(
    'oblique-volume',
    '斜めの角錐の体積を測る',
    solids,
    ['jr-pyramid', 'jr-line-plane'],
    'space',
    (s) => {
      const l = 4 + s,
        w = 3 + (s % 3),
        h = 3 * (1 + (s % 4)),
        shift = w * 0.42;
      const H: XY = [l * 0.63 + shift / 2, shift * 0.35],
        P: XY = [H[0], H[1] + h];
      const f = figure(
        '長方形を底面に持つ角錐の斜投影。P の真下の H は底面内にあり、PH は底面に垂直。',
        {
          A: [0, 0],
          B: [l, 0],
          C: [l + shift, shift * 0.7],
          D: [shift, shift * 0.7],
          P,
          H,
        },
        ['ABCDA', 'AP', 'BP', 'CP', 'DP', 'PH'],
        [],
        'ABCDPH',
        ['PH']
      );
      return question(
        `角錐 P-ABCD の底面は AB＝${l} cm、BC＝${w} cm の長方形。底面の中心からずれた点 H が P の垂足で、PH＝${h} cm。`,
        'この角錐の体積は何 cm³？',
        f,
        (l * w * h) / 3,
        '底面に対する高さは、頂点から底面に下ろした垂線の長さ。',
        `底面積は ${l * w} cm²、高さは PH＝${h} cm。角錐の体積は底面積×高さ÷3＝${(l * w * h) / 3} cm³。`,
        'cm³'
      );
    }
  ),
];
