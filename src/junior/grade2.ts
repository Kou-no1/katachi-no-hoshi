import { figure, pair, polar, triangle, type XY } from './figures';
import { choice, num, type Factory } from './types';
function parallels(a: number) {
  const angle = (a * Math.PI) / 180,
    dx = Math.cos(angle),
    dy = Math.sin(angle);
  return figure(
    'AB と CD を斜めの直線 PQ が横切り、上で O、下で X と交わる。',
    {
      A: [-2.4, dy],
      B: [2.8, dy],
      C: [-2.4, -dy],
      D: [2.8, -dy],
      O: [dx, dy],
      X: [-dx, -dy],
      P: [2 * dx, 2 * dy],
      Q: [-2 * dx, -2 * dy],
    },
    ['AB', 'CD', 'PQ'],
    ['OB', 'XP'],
    'ABCDOXPQ',
    ['XO', 'XD']
  );
}
function fromAngles(left: number, right: number) {
  const t = Math.PI / 180,
    x = Math.tan(right * t) / (Math.tan(left * t) + Math.tan(right * t));
  return triangle(1, x * Math.tan(left * t), x);
}
export const grade2: Record<string, Factory> = {
  vertical({ tier, k }) {
    const a = 32 + k * 4,
      b = 180 - a;
    const f = figure(
      '二直線AB、CDが O で交わる。A と B、C と D がそれぞれ反対の方向。',
      { O: [0, 0], A: [2, 0], B: [-2, 0], C: polar(a, 2), D: polar(180 + a, 2) },
      ['AB', 'CD'],
      ['OC', 'OA'],
      'ABCDO',
      ['OB', 'OD']
    );
    const given = [
      '∠AOC=' + a + '°。',
      '∠AOD=' + b + '°。',
      '∠AOC と ∠BOD の和は ' + 2 * a + '°。',
      '∠AOD は ∠AOC より ' + (b - a) + '°大きい。',
    ][tier];
    return num(
      f,
      given,
      '∠BOD は？',
      a,
      '°',
      '対頂角は等しい',
      'となり合う角の和は180°。',
      '∠BOD=∠AOC。' +
        [
          '向かい合う角は等しい。',
          '180−' + b + '=' + a + '°。',
          '等しい2角の和を2で割る。',
          '180°から差を引いて半分にする。',
        ][tier]
    );
  },
  'corresponding-angles'({ tier, k, seed }) {
    const a = 32 + 3 * k;
    const f = parallels(a);
    if (tier < 2)
      return choice(
        f,
        'AB∥CD。直線PQが O、X で交わる。',
        tier === 0 ? '∠BOP と同位角になるのは？' : '∠AOX と錯角になるのは？',
        '∠DXO',
        ['∠CXO', '∠BOX'],
        '平行線を横切る直線',
        '同位角は同じ側で同じ向き、錯角は内側の互い違い。',
        tier === 0
          ? 'どちらも各交点から右へ進む辺と、Pの方へ進む辺にはさまれる。'
          : '内側の角で、横切る直線の反対側にある。',
        seed
      );
    return num(
      f,
      'AB∥CD。' + (tier === 2 ? '∠AOX=' + a + '°。' : '∠CXO=' + (180 - a) + '°。'),
      '∠DXO は？',
      a,
      '°',
      '錯角と一直線',
      'X を頂点とする角を確認する。',
      tier === 2 ? '錯角が等しいので ' + a + '°。' : '∠CXO と ∠DXO は合わせて180°。'
    );
  },
  'parallel-angles'({ tier, k, seed }) {
    const a = 40 + 2 * k;
    const f = parallels(a);
    if (tier === 0 || tier === 2)
      return choice(
        f,
        '直線ABとCDを直線PQが横切る。AB と CD の平行を示したい。',
        tier === 0 ? 'どの二つの角が等しければよい？' : 'どの二つの角の和が180°ならよい？',
        tier === 0 ? '∠BOP と ∠DXO' : '∠BOX と ∠DXO',
        tier === 0 ? ['∠BOP と ∠AOX', '∠CXO と ∠DXQ'] : ['∠AOP と ∠BOP', '∠CXO と ∠DXO'],
        '平行を判定する条件',
        '一つの交点だけで決まることと、二つの交点を結ぶ条件を分ける。',
        tier === 0
          ? '同位角が等しければ二直線は平行。'
          : '同じ側の内角の和が180°なら、となりの角を使って錯角が等しいとわかる。',
        seed
      );
    return num(
      f,
      '∠BOP=' + a + '°。AB と CD が平行になるようにする。',
      tier === 1 ? '∠DXO は？' : '∠CXO は？',
      tier === 1 ? a : 180 - a,
      '°',
      '同位角の逆',
      '一方の交点の角をもう一方へ移す。',
      '∠DXO=' + a + '°。∠CXO と ∠DXO の和は180°。'
    );
  },
  'triangle-angles'({ tier, k }) {
    const b = 42 + k,
      c = 48 + k,
      a = 180 - b - c;
    const f = fromAngles(b, c);
    f.points.D = [1.6, 0];
    f.outline.push('CD');
    f.labels = 'ABCD';
    f.guides = ['AC', 'BC'];
    f.focus = ['CA', 'CD'];
    const given = [
      '∠ABC=' + b + '°、∠ACB=' + c + '°。',
      '∠A=' + a + '°、∠B=' + b + '°。',
      'BC を C の先の D へ延長し、∠ACD=' + (a + b) + '°、∠A=' + a + '°。',
      'BC を D へ延長し、∠ACD=' + (a + b) + '°。∠A は ∠B より ' + (a - b) + '°大きい。',
    ][tier];
    return num(
      f,
      given,
      ['∠A は？', '外角 ∠ACD は？', '∠B は？', '∠B は？'][tier],
      [a, a + b, b, b][tier],
      '°',
      '外角と内角',
      '外角はそれととなり合わない二つの内角の和。',
      '∠ACD=∠A+∠B。∠A+∠B+∠C=180°。' + (tier === 3 ? '和から差を引いて2で割る。' : '')
    );
  },
  polygon({ tier, k, flip }) {
    const n = tier === 3 ? (flip ? 8 : 12) : tier === 2 ? (flip ? 8 : 6) : 5 + (k % 4);
    const names = 'ABCDEFGHIJKL'.slice(0, n);
    const coords = Object.fromEntries([...names].map((c, i) => [c, polar(90 - (360 * i) / n)]));
    const f = figure(
      '正' + n + '角形。Aから対角線を引いて三角形に分ける。',
      coords,
      [names + 'A'],
      [...names.slice(2, -1)].map((c) => 'A' + c),
      names
    );
    const sum = 180 * (n - 2);
    const q = [
      '内角の和は？',
      '一つの頂点から対角線を引くと何個の三角形に分かれる？',
      '一つの外角は？',
      '何角形？',
    ][tier];
    return num(
      f,
      tier === 3 ? '正多角形の一つの外角は ' + 360 / n + '°。' : '正' + n + '角形。',
      q,
      [sum, n - 2, 360 / n, n][tier],
      ['°', '個', '°', '角形'][tier],
      '三角形に分ける',
      '外角を一周分集めると360°。',
      '一つの頂点から分けると三角形は ' +
        (n - 2) +
        '個。内角の和は ' +
        sum +
        '°。正多角形の一つの外角は 360°÷' +
        n +
        '。'
    );
  },
  correspondence({ tier, k, flip, seed }) {
    const f = pair(1, flip || tier > 0, 2 + k * 0.12);
    const given = '△ABC≡△DEF。合同の記号は、対応する頂点を順番に書いている。';
    return choice(
      f,
      given,
      [
        '点Bと対応する頂点は？',
        '辺CAと対応する辺は？',
        '∠ACBと対応する角は？',
        '△BCAと対応する順序は？',
      ][tier],
      ['E', 'FD', '∠DFE', '△EFD'][tier],
      [
        ['D', 'F'],
        ['DE', 'EF'],
        ['∠DEF', '∠EDF'],
        ['△FED', '△DFE'],
      ][tier],
      '対応する順番',
      'A↔D、B↔E、C↔F と一つずつ重ねる。',
      '対応順を書いた合同式をたどると、辺の両端と角の真ん中の頂点が確かめられる。',
      seed
    );
  },
  congruence({ tier, k, flip, seed }) {
    const f = pair(1, flip, 2 + k * 0.15);
    const sets = [
      'AB=DE、BC=EF、CA=FD。',
      'AB=DE、AC=DF、∠BAC=∠EDF。',
      'AB=DE、∠A=∠D、∠B=∠E。',
      '∠A=∠D、∠B=∠E、∠C=∠F。',
    ];
    const opts = [
      '3組の辺',
      '2組の辺とその間の角',
      '1組の辺とその両端の角',
      'この条件だけでは合同は決まらない',
    ];
    return choice(
      f,
      '△ABC と △DEF に ' + sets[tier],
      '与えられた条件からどれがいえる？',
      opts[tier],
      opts.filter((_, i) => i !== tier),
      '合同を決める条件',
      '等しい角が、与えられた2辺にはさまれているかたしかめる。',
      tier === 3
        ? '3角が等しくても大きさを変えられる。辺の長さは決まらない。'
        : '対応する頂点の順をそろえると、' + opts[tier] + ' の合同条件になる。',
      seed
    );
  },
  isosceles({ tier, k }) {
    const base = 44 + k * 2,
      top = 180 - 2 * base;
    const f = fromAngles(base, base);
    f.guides = ['AB', 'AC'];
    f.focus = ['BA', 'CA'];
    return num(
      f,
      'AB=AC。' +
        [
          '∠B=' + base + '°。',
          '∠A=' + top + '°。',
          '∠B の外角は ' + (180 - base) + '°。',
          '頂角 ∠A の外角は ' + 2 * base + '°。',
        ][tier],
      ['∠C は？', '∠B は？', '頂角 ∠A は？', '∠C は？'][tier],
      [base, base, top, base][tier],
      '°',
      '等しい辺の向かいの角',
      '底角は同じ大きさ。',
      '∠B=∠C=' + base + '°。頂角は 180°−2×' + base + '°=' + top + '°。'
    );
  },
  'isosceles-converse'({ tier, k, seed }) {
    const base = 43 + 2 * k;
    const top = 180 - 2 * base;
    const f = fromAngles(base, base);
    f.guides = ['BC'];
    f.focus = ['AB', 'AC'];
    const given = [
      '∠B=∠C。',
      '∠A=' + top + '°、∠B=' + base + '°。',
      '∠B の外角と ∠C の外角は等しい。',
      '∠A の外角は ∠B の2倍。',
    ][tier];
    return choice(
      f,
      given,
      '必ず等しい辺は？',
      'AB と AC',
      ['AB と BC', 'AC と BC'],
      '等しい角の向かいの辺',
      'まず底角 B、C を比べる。',
      tier === 3
        ? '頂角の外角=∠B+∠C=2×∠B から ∠B=∠C。向かいの辺 AB=AC。'
        : '内角の和や外角を使うと ∠B=∠C。この二角に向かい合う辺が等しい。',
      seed
    );
  },
  'right-congruence'({ tier, k, flip, seed }) {
    const f = pair(1, flip, 3 + k * 0.1);
    f.points.C[0] = f.points.A[0];
    f.points.F[0] = f.points.D[0];
    const given = [
      '斜辺 BC=EF、∠B=∠E。',
      '斜辺 BC=EF、AB=DE。',
      '∠B=∠E だけが追加でわかる。',
      'AB=DE、AC=DF。',
    ][tier];
    const opts = ['斜辺と一つの鋭角', '斜辺と他の一辺', '大きさが決まらない', '2組の辺とその間の角'];
    return choice(
      f,
      '∠A=∠D=90°。' + given,
      '使える根拠は？',
      opts[tier],
      opts.filter((_, i) => i !== tier),
      '直角三角形の合同',
      '斜辺は直角の向かい側。',
      '与えられた長さ・角を対応順に並べる。' +
        (tier === 2 ? '角だけで大きさは決められない。' : '条件は「' + opts[tier] + '」。'),
      seed
    );
  },
  parallelogram({ tier, k, seed }) {
    const f = figure(
      '四角形ABCDの対角線の交点は O。',
      { A: [0, 0], B: [4, 0], C: [5, 2], D: [1, 2], O: [2.5, 1] },
      ['ABCDA'],
      ['AC', 'BD'],
      'ABCDO',
      ['AO', 'OC']
    );
    if (tier === 0 || tier === 1) {
      const a = 3 + k;
      return num(
        f,
        'ABCD は平行四辺形。' + (tier === 0 ? 'AB=' + a + ' cm。' : 'AC=' + 2 * a + ' cm。'),
        tier === 0 ? 'CD の長さは？' : 'AO の長さは？',
        a,
        'cm',
        '対辺と対角線',
        '対角線は互いに中点で交わる。',
        tier === 0 ? '向かい合う辺は等しい。' : 'AO=OC なので AC の半分。'
      );
    }
    const cond = tier === 2 ? 'AO=OC、BO=OD。' : 'AB∥CD、AB=CD。';
    return choice(
      f,
      '凸四角形ABCDで ' + cond,
      'この条件から必ずいえることは？',
      '平行四辺形である',
      ['長方形である', 'すべての辺が等しい'],
      '平行四辺形の成立条件',
      '直角や隣り合う辺の等しさは与えられていない。',
      tier === 2
        ? '対角線が互いの中点で交わる四角形は平行四辺形。'
        : '一組の対辺が平行でその長さが等しい四角形は平行四辺形。',
      seed
    );
  },
  proof({ tier, k, seed }) {
    const f = figure(
      '平行四辺形ABCDを対角線ACで二つに分ける。',
      { A: [0, 0], B: [4 + k * 0.1, 0], C: [5 + k * 0.1, 2], D: [1, 2] },
      ['ABCDA', 'AC'],
      ['AB', 'CD'],
      'ABCD',
      ['BC', 'DA']
    );
    const right = ['AC=CA', '∠BAC=∠DCA', '△CDA', '1組の辺とその両端の角'][tier];
    const wrong = [
      ['AB=BC', 'AC=BD'],
      ['∠BAC=∠DAC', '∠BAC=∠CDA'],
      ['△DAC', '△CAD'],
      ['3組の角', '2組の辺だけ'],
    ][tier];
    return choice(
      f,
      'AB∥CD、BC∥DA。対角線ACを引く。',
      [
        '二つの三角形に共通な辺の等式は？',
        'AB∥CD と AC の錯角は？',
        '△ABC と合同な三角形を対応順に書くと？',
        '二組の錯角と共通辺から使える合同条件は？',
      ][tier],
      right,
      wrong,
      '仮定から根拠を順につなぐ',
      'AC の両端で二組の錯角を探す。',
      'AB∥CD、BC∥DA の錯角がそれぞれ等しく、AC は共通。したがって △ABC≡△CDA。',
      seed
    );
  },
  shear({ tier, k }) {
    const b = 4 + 2 * k,
      h = 2 + k;
    const f = triangle(b, h, b * 0.25);
    f.points.D = [b * 1.35, h];
    f.outline.push('BD', 'DC');
    f.guides = ['AD', 'AH'];
    f.labels = 'ABCD';
    f.focus = ['BC', 'AD'];
    const area = (b * h) / 2;
    return num(
      f,
      'AD∥BC。' +
        [
          'BC=' + b + ' cm、AD と BC の距離は ' + h + ' cm。',
          '△ABC=' + area + ' cm²。',
          '△DBC=' + area + ' cm²、BC=' + b + ' cm。',
          '△ABC と △DBC の面積の和は ' + 2 * area + ' cm²。',
        ][tier],
      ['△DBCの面積は？', '△DBCの面積は？', '平行線ADとBCの距離は？', '△ABCの面積は？'][tier],
      [area, area, h, area][tier],
      tier === 2 ? 'cm' : 'cm²',
      '同じ底辺と同じ高さ',
      '頂点AとDは底辺BCに平行な一直線上にある。',
      '△ABC と △DBC は底辺BCが共通で高さも同じ。ともに面積は底辺×高さ÷2。'
    );
  },
};
