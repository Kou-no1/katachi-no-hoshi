import { arc, block, cylinder, figure, polar, type Figure, type XY } from './figures';
import { choice, num, type Factory } from './types';
function sector(radius: number, angle: number): Figure {
  const f = figure(
    'O が中心、OA と OB が半径。小さいほうのおうぎ形。',
    { O: [0, 0], A: [radius, 0], B: polar(angle, radius) },
    ['AOB'],
    [],
    'OAB',
    ['OA', 'OB']
  );
  f.curves.push({ points: arc([0, 0], radius, radius, 0, angle) });
  f.curves.push({ points: arc([0, 0], radius, radius, angle, 360), guide: true });
  return f;
}
export const grade1: Record<string, Factory> = {
  move({ tier, k, seed }) {
    const x = 1 + (k % 3),
      y = 3 + (k % 2);
    const initial: XY = [x, y],
      dest: XY =
        tier === 0 ? [x + 2, y - 1] : tier === 1 ? [-x, y] : tier === 2 ? [-y, x] : [-y + 2, x - 1];
    const origin: XY = [0, 0],
      low = Math.min(-2, ...initial, ...dest) - 1,
      hi = Math.max(...initial, ...dest) + 1;
    const f = figure(
      '横軸が x、縦軸が y。O が原点。A が移動前の点。',
      { O: origin, A: initial, B: dest, X: [hi, 0], Y: [0, hi], L: [low, 0], D: [0, low] },
      ['LX', 'DY'],
      ['OA', 'OB'],
      'OAXY',
      ['OB']
    );
    const action = [
      '右へ2、下へ1だけ平行移動',
      'y軸を軸に対称移動',
      '原点を中心に反時計回りに90°回転',
      '原点を中心に反時計回りに90°回転したあと、右へ2、下へ1だけ平行移動',
    ][tier];
    return choice(
      f,
      'A の座標は (' + x + ', ' + y + ')。' + action + 'する。',
      '移った点の座標は？',
      '(' + dest.join(', ') + ')',
      ['(' + (dest[0] + 1) + ', ' + dest[1] + ')', '(' + dest[0] + ', ' + (dest[1] + 1) + ')'],
      '移動の前後の座標',
      '右は x が増え、上は y が増える。',
      action + 'すると、座標は (' + dest.join(', ') + ')。',
      seed
    );
  },
  bisector({ tier, k }) {
    const a = 2 + k,
      h = 2 * a;
    const f = figure(
      'M は AB の中点。P を通る直線は M で AB に垂直。',
      { A: [-a, 0], B: [a, 0], M: [0, 0], P: [0, h], Q: [0, -a] },
      ['AB', 'PQ'],
      ['AP', 'BP'],
      'ABMP',
      ['AP', 'BP']
    );
    const side = 5 * a;
    f.points.P = [0, Math.sqrt(side * side - a * a)];
    const given = '直線PMは線分ABの垂直二等分線で、P はその上にある。';
    if (tier === 0)
      return num(
        f,
        given + 'PA=' + side + ' cm。',
        'PB の長さは？',
        side,
        'cm',
        '両端から等距離',
        'P から A、B を結ぼう。',
        '垂直二等分線上の点は A、B から等距離。PB=PA。'
      );
    if (tier === 1)
      return num(
        f,
        given + 'AB=' + 2 * a + ' cm。',
        'AM の長さは？',
        a,
        'cm',
        '中点で二等分',
        'AM と MB を比べよう。',
        'M は中点だから AM=AB÷2=' + a + ' cm。'
      );
    if (tier === 2)
      return num(
        f,
        given + 'PA+PB=' + 2 * side + ' cm。',
        'PA の長さは？',
        side,
        'cm',
        '等しい長さの和',
        'PA=PB を式に入れよう。',
        'PA+PB は PA の2倍。半分にすると ' + side + ' cm。'
      );
    return num(
      f,
      given + '三角形PABの周の長さは ' + (2 * side + 2 * a) + ' cm、AB=' + 2 * a + ' cm。',
      'PB の長さは？',
      side,
      'cm',
      '底辺を除いた和',
      '周の長さから AB を引く。',
      '残りは PA+PB。同じ長さなので2で割る。'
    );
  },
  'bisect-angle'({ tier, k }) {
    const half = 18 + 3 * k;
    const f = figure(
      'OC は角AOBの内側の二等分線。',
      { O: [0, 0], A: [4, 0], B: polar(half * 2, 4), C: polar(half, 4) },
      ['AOB'],
      ['OC'],
      'OABC',
      ['OA', 'OC', 'OB']
    );
    const condition = 'OC は ∠AOB の二等分線。';
    const given = [
      condition + '∠AOB=' + 2 * half + '°。',
      condition + '∠COB=' + half + '°。',
      condition + 'OA の延長線と OB の作る外角は ' + (180 - 2 * half) + '°。',
      condition + 'OA を O の先へ延長した半直線と OC のなす角は ' + (180 - half) + '°。',
    ][tier];
    const answer = tier === 1 || tier === 3 ? half * 2 : half;
    return num(
      f,
      given,
      tier === 1 || tier === 3 ? '∠AOB の大きさは？' : '∠AOC の大きさは？',
      answer,
      '°',
      '角を等しく二つに分ける',
      '一直線の角は180°。OC の両側は同じ角。',
      '∠AOC=∠COB=' + half + '°。したがって ∠AOB=' + 2 * half + '°。'
    );
  },
  perpendicular({ tier, k, seed }) {
    const h = 2 + k;
    const f = figure(
      'P は直線ABの外にあり、H は垂線の足。',
      { P: [0, h], H: [0, 0], A: [-h, 0], B: [2 * h, 0] },
      ['AB', 'PA', 'PB'],
      ['PH'],
      'PHAB',
      ['PH']
    );
    if (tier === 0 || tier === 2)
      return choice(
        f,
        'PH は直線ABに垂直。A、H、B は異なる点。',
        tier === 0 ? 'P と直線ABの距離を表す線分は？' : 'PA、PB、PH のうち、最も短い線分は？',
        'PH',
        ['PA', 'PB'],
        '垂線が最短',
        '点 P から直線へまっすぐ下ろす。',
        '直線と直角に交わる PH が最短。斜めの PA、PB はこれより長い。',
        seed
      );
    return num(
      f,
      'PH は直線ABに垂直。PH=' + h + ' cm、AB=' + 3 * h + ' cm。',
      tier === 1 ? 'P と直線ABの距離は？' : '三角形PABの面積は？',
      tier === 1 ? h : 1.5 * h * h,
      tier === 1 ? 'cm' : 'cm²',
      '垂線の長さが高さ',
      'AB を底辺に置く。',
      tier === 1 ? '距離は垂線 PH の長さ。' : '面積は AB×PH÷2。'
    );
  },
  tangent({ tier, k, seed }) {
    const r = 2 + k;
    const f = figure(
      '円Oと直線PTは T で接する。',
      { O: [0, 0], T: [r, 0], P: [r, r * 1.55], Q: [r, -r * 1.55], R: [-r, 0] },
      ['QP'],
      ['OT'],
      'OTP',
      ['OT', 'TP']
    );
    f.curves.push({ points: arc([0, 0], r, r) });
    if (tier === 0)
      return num(
        f,
        'T は接点。T と中心 O を結ぶ。',
        '∠OTP は何度？',
        90,
        '°',
        '接線と半径',
        '接点で接線と半径が交わる。',
        '接線は接点を通る半径に垂直なので90°。'
      );
    if (tier === 1)
      return num(
        f,
        '円の半径は ' + r + ' cm。直線PTは T で円に接する。',
        'O と直線PTの距離は？',
        r,
        'cm',
        '垂線の長さ',
        'OT は半径で、接線に垂直。',
        '中心から接線までの距離は半径 ' + r + ' cm。'
      );
    if (tier === 2) {
      const angle = 22 + k * 2;
      f.points.P = [r, r * Math.tan((angle * Math.PI) / 180)];
      f.outline.push('OP');
      return num(
        f,
        'T は接点。∠TOP=' + angle + '°。',
        '∠OPT は？',
        90 - angle,
        '°',
        '直角三角形',
        '三角形OTPの角の和は180°。',
        '180−90−' + angle + '=' + (90 - angle) + '°。'
      );
    }
    return choice(
      f,
      'T は円O上にある。T を通る直線が接線であることを確かめる。',
      'どの条件があれば十分？',
      '直線が OT に垂直',
      ['直線が O を通る', '直線が OT に平行'],
      '接線になる条件',
      '半径の端で直角をつくる。',
      '円周上の点Tで半径OTに垂直な直線は接線。',
      seed
    );
  },
  'sector-arc'({ tier, k, flip }) {
    const r = 6 * (k + 1),
      a = flip ? 90 : 120,
      coef = (2 * r * a) / 360;
    const f = sector(r, a);
    const given =
      tier === 1
        ? '半径 ' + r + ' cm、弧の長さ ' + coef + 'π cm。'
        : tier === 2
          ? '中心角 ' + a + '°、弧の長さ ' + coef + 'π cm。'
          : '半径 ' + r + ' cm、中心角 ' + a + '°。';
    const g = [
      '弧の長さは何π cm？',
      '中心角は？',
      '半径は？',
      'この弧を底面の円周とする円錐の底面の半径は？',
    ][tier];
    return num(
      f,
      given,
      g,
      [coef, a, r, coef / 2][tier],
      ['π cm', '°', 'cm', 'cm'][tier],
      '全円に占める角の割合',
      '円周は2πr。中心角が360°のうちどれだけかを考える。',
      '弧の長さ=2π×' +
        r +
        '×' +
        a +
        '/360=' +
        coef +
        'π cm。' +
        (tier === 3 ? '底面の半径は弧の長さを2πで割る。' : '')
    );
  },
  'sector-area'({ tier, k, flip }) {
    const r = 6 * (k + 1),
      a = flip ? 60 : 90,
      coef = (r * r * a) / 360;
    const f = sector(r, a);
    const given =
      tier === 1
        ? '半径 ' + r + ' cm、面積 ' + coef + 'π cm²。'
        : tier === 2
          ? '中心角 ' + a + '°、面積 ' + coef + 'π cm²。'
          : '半径 ' + r + ' cm、中心角 ' + a + '°。';
    return num(
      f,
      given,
      [
        'おうぎ形の面積は何π cm²？',
        '中心角は？',
        '半径は？',
        '円からこのおうぎ形を除いた面積は何π cm²？',
      ][tier],
      [coef, a, r, r * r - coef][tier],
      ['π cm²', '°', 'cm', 'π cm²'][tier],
      '円の面積を角度で分ける',
      '円全体は πr²。',
      '面積=π×' +
        r +
        '²×' +
        a +
        '/360=' +
        coef +
        'π cm²。' +
        (tier === 3 ? '円全体の面積から引く。' : '')
    );
  },
  'line-plane'({ tier, k, seed }) {
    const f = block(3 + k, 3, 3);
    const [q, right, ...wrong] = [
      ['辺AE と平面ABCDの関係は？', '垂直', '平行', '面内にある'],
      ['辺AB とねじれの位置にある直線は？', '直線CG', '直線EF', '直線BC'],
      ['直線AB と平行で、交わらない平面は？', '平面EFGH', '平面BCGF', '平面ABFE'],
      ['平面ABFE と平面BCGF の交線は？', '直線BF', '直線AC', '直線EG'],
    ][tier];
    f.guides = [['AE'], ['CG'], ['EF', 'GH'], ['BF']][tier];
    return choice(
      f,
      '直方体の上下は ABCD、EFGH。AE、BF、CG、DH が上下を結ぶ。',
      q,
      right,
      wrong,
      '点・直線・平面を区別',
      '同じ平面の上にのせられるか見よう。',
      [
        'AE は底面上で交わる AB、AD の両方に垂直。',
        '直線ABとCGは交わらず、平行でもない。',
        '直線ABは上面のEFと平行で、上面と交わらない。',
        '二つの面が共有する点B、Fを通る直線が交線。',
      ][tier],
      seed
    );
  },
  projection({ tier, k, seed }) {
    const r = 2 + (k % 2),
      h = 3 * r,
      f = cylinder(r, h, tier % 2 !== 0);
    const cone = tier % 2 !== 0;
    return choice(
      f,
      (cone ? '円錐' : '円柱') + 'を、底面を水平に置いて見る。',
      tier < 2 ? '真上から見た外形は？' : '真正面から水平に見た外形は？',
      tier < 2 ? '円' : cone ? '二等辺三角形' : '長方形',
      tier < 2 ? ['三角形', '長方形'] : cone ? ['円', '長方形'] : ['円', '三角形'],
      '視線の方向と投影',
      '真正面からは高さが見え、真上からは底面の形が見える。',
      tier < 2
        ? '真上からの外形は底面の円と重なる。'
        : cone
          ? '頂点と底面の左右の端が結ばれ、二等辺三角形に見える。'
          : '円柱の高さと直径が長方形の縦横になる。',
      seed
    );
  },
  prism({ tier, k, flip }) {
    if (flip) {
      const s = k + 1,
        a = 3 * s,
        b = 4 * s,
        c = 5 * s,
        h = s + 4,
        base = (a * b) / 2,
        perimeter = a + b + c;
      const f = figure(
        '直角三角形ABCとDEFを底面とし、ADが高さとなるまっすぐな三角柱。',
        {
          A: [0, 0],
          B: [a, 0],
          C: [b * 0.45, b * 0.32],
          D: [0, h],
          E: [a, h],
          F: [b * 0.45, h + b * 0.32],
        },
        ['ABCA', 'DEFD', 'AD', 'BE', 'CF'],
        ['AD', 'AB'],
        'ABCDEF',
        ['AC', 'AD']
      );
      const g =
        '底面は3辺が ' +
        a +
        '、' +
        b +
        '、' +
        c +
        ' cm の直角三角形。' +
        (tier === 2 ? '体積は ' + base * h + ' cm³。' : '柱の高さは ' + h + ' cm。');
      return num(
        f,
        g,
        ['体積は？', '表面積は？', '柱の高さは？', '側面積は？'][tier],
        [base * h, 2 * base + perimeter * h, h, perimeter * h][tier],
        ['cm³', 'cm²', 'cm', 'cm²'][tier],
        '底面と側面を分ける',
        '底面の直角をはさむ2辺を使って面積を求める。',
        '底面積=' + a + '×' + b + '÷2。体積は底面積×高さ。側面積は底面の周の長さ×高さ。'
      );
    }
    const w = 2 + k,
      d = w + 1,
      h = w + 3;
    const f = block(w, d, h);
    f.guides = ['AB', 'BC', 'BF'];
    const volume = w * d * h,
      surface = 2 * (w * d + w * h + d * h);
    const given =
      tier === 2
        ? '底面が ' + w + ' cm × ' + d + ' cm、体積が ' + volume + ' cm³ の直方体。'
        : '直方体の底面は ' + w + ' cm × ' + d + ' cm、高さは ' + h + ' cm。';
    return num(
      f,
      given,
      ['体積は？', '表面積は？', '高さは？', '上下の底面を除いた側面積は？'][tier],
      [volume, surface, h, 2 * h * (w + d)][tier],
      ['cm³', 'cm²', 'cm', 'cm²'][tier],
      '底面の積み重なり',
      '底面と側面を分けて考える。',
      '体積=底面積×高さ。側面積=底面の周の長さ×高さ。表面積は側面積に底面2枚を加える。'
    );
  },
  pyramid({ tier, k, flip }) {
    if (flip) {
      const s = k + 1,
        base = 6 * s,
        h = 4 * s,
        slant = 5 * s;
      const f = figure(
        '底面は正方形ABCD、頂点Pは中心Oの真上。Mは辺ABの中点。',
        {
          A: [0, 0],
          B: [base, 0],
          C: [base * 1.38, base * 0.3],
          D: [base * 0.38, base * 0.3],
          O: [base * 0.69, base * 0.15],
          P: [base * 0.69, base * 0.15 + h],
          M: [base * 0.5, 0],
        },
        ['ABCDA', 'APB', 'PC', 'PD'],
        ['PO', 'PM'],
        'ABCDOPM',
        ['PM', 'AB']
      );
      const baseArea = base ** 2,
        side = 2 * base * slant,
        vol = (baseArea * h) / 3;
      const g =
        '正四角錐の底面の一辺は ' +
        base +
        ' cm。' +
        (tier === 2
          ? '体積は ' + vol + ' cm³。'
          : '高さは ' + h + ' cm、側面の高さPMは ' + slant + ' cm。');
      return num(
        f,
        g,
        ['体積は？', '四つの側面の面積の和は？', '高さPOは？', '表面積は？'][tier],
        [vol, side, h, baseArea + side][tier],
        ['cm³', 'cm²', 'cm', 'cm²'][tier],
        '底面と四つの三角形',
        '体積にはPO、側面の面積にはPMを使う。',
        '体積=底面積×PO÷3。側面積=4×底辺AB×PM÷2。表面積は底面積に側面積を加える。'
      );
    }
    const s = k + 1,
      r = 3 * s,
      h = 4 * s,
      l = 5 * s;
    const f = cylinder(r, h, true);
    f.guides.push('PA');
    const given =
      tier === 2
        ? '円錐の底面の半径は ' + r + ' cm、体積は ' + (r * r * h) / 3 + 'π cm³。'
        : '円錐の半径は ' + r + ' cm、高さは ' + h + ' cm、母線は ' + l + ' cm。';
    return num(
      f,
      given,
      ['体積は何π cm³？', '側面積は何π cm²？', '高さは？', '表面積は何π cm²？'][tier],
      [(r * r * h) / 3, r * l, h, r * l + r * r][tier],
      ['π cm³', 'π cm²', 'cm', 'π cm²'][tier],
      '錐体の高さと母線',
      '体積には垂直な高さ、側面積には母線を使う。',
      '体積=πr²h/3。側面を広げたおうぎ形は半径が母線、弧が2πrだから、側面積=πr×母線。'
    );
  },
  sphere({ tier, k }) {
    const r = 3 * (k + 1);
    const f = figure('球の中心 O と半径 OA', { O: [0, 0], A: [r, 0] }, [], ['OA'], 'OA', ['OA']);
    f.curves.push({ points: arc([0, 0], r, r) }, { points: arc([0, 0], r, r * 0.18), guide: true });
    return num(
      f,
      tier === 2 ? '球の表面積は ' + 4 * r * r + 'π cm²。' : '球の半径は ' + r + ' cm。',
      [
        '表面積は何π cm²？',
        '体積は何π cm³？',
        '半径は？',
        '中心を通る平面で半分にした半球の表面積は何π cm²？',
      ][tier],
      [4 * r * r, (4 * r ** 3) / 3, r, 3 * r * r][tier],
      ['π cm²', 'π cm³', 'cm', 'π cm²'][tier],
      '球の公式と切り口',
      '半球には丸い切り口の面もある。',
      '球の表面積は4πr²、体積は4πr³/3。' + (tier === 3 ? '半球では曲面2πr²に切り口πr²を足す。' : '')
    );
  },
  revolution({ tier, k, seed }) {
    const a = 2 + k,
      b = a + 2;
    const f = figure(
      'AB を軸に平面図形を一回転。',
      { A: [0, 0], B: [0, b], C: [a, 0], D: [a, b] },
      [tier % 2 === 0 ? 'ACDBA' : 'ACBA'],
      ['AB'],
      'ABC' + (tier % 2 === 0 ? 'D' : ''),
      ['AB']
    );
    f.curves.push({ points: arc([0, 0], a, a * 0.18), guide: true });
    const given =
      (tier % 2 === 0 ? '長方形ACDB' : '直角三角形ACB') +
      'を AB のまわりに1回転。AB=' +
      b +
      ' cm、AC=' +
      a +
      ' cm、∠BAC=90°。';
    if (tier < 2)
      return choice(
        f,
        given,
        'できる立体は？',
        tier === 0 ? '円柱' : '円錐',
        tier === 0 ? ['円錐', '球'] : ['円柱', '球'],
        '回転軸と半径',
        'AC が回転して底面の円を描く。',
        tier === 0
          ? '軸からの距離が同じ辺CDが円柱の側面を描く。'
          : '斜辺CBが回って円錐の側面を描く。',
        seed
      );
    const vol = (a * a * b) / (tier === 3 ? 3 : 1);
    return num(
      f,
      given,
      tier === 3 ? '体積を aπ/3 cm³ と表すとき、a は？' : '体積は何π cm³？',
      tier === 3 ? a * a * b : vol,
      tier === 3 ? '' : 'π cm³',
      '回転でできた立体の体積',
      'AC が半径、AB が高さ。',
      tier === 3 ? '円錐の体積は π×AC²×AB÷3。' : '円柱の体積は π×AC²×AB。'
    );
  },
};
