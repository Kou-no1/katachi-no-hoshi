import { arc, block, circleFigure, figure, pair, triangle, type XY } from './figures';
import { choice, num, type Factory } from './types';
function divided(b: number, h: number, t: number) {
  const ax = 0.22 * b;
  const d: XY = [ax * (1 - t), h * (1 - t)],
    e: XY = [ax + (b - ax) * t, h * (1 - t)];
  return figure(
    'D は AB 上、E は AC 上で DE∥BC。',
    { A: [ax, h], B: [0, 0], C: [b, 0], D: d, E: e },
    ['ABCA', 'DE'],
    ['AD', 'AE'],
    'ABCDE',
    ['DE', 'BC']
  );
}
function altitude(s: number) {
  const hyp = 5 * s,
    left = (9 * s) / 5,
    ht = (12 * s) / 5,
    f = figure(
      'AB が直径の半円。P は円周上、H は P から AB に下ろした垂線の足。',
      { A: [0, 0], B: [hyp, 0], P: [left, ht], H: [left, 0], O: [hyp / 2, 0] },
      ['AB', 'APB'],
      ['PH'],
      'ABPH',
      ['AP', 'PH']
    );
  f.curves.push({ points: arc([hyp / 2, 0], hyp / 2, hyp / 2, 0, 180) });
  return f;
}
export const grade3: Record<string, Factory> = {
  similar({ tier, k, flip }) {
    const s = 2 + (k % 3),
      b = 3 + k;
    const f = pair(s, flip, 2, b);
    const target = b * s;
    const vertex: XY =
      tier === 2 ? [b - 2.4, 3.2] : tier === 3 ? [b / 2, (b * Math.sqrt(3)) / 2] : [0, 2];
    f.points.C = vertex;
    f.points.F = [f.points.D[0] + (flip ? -1 : 1) * s * vertex[0], s * vertex[1]];
    return num(
      f,
      '△ABC∽△DEF（対応順）。' +
        [
          'AB=' + b + ' cm、DE=' + target + ' cm。',
          'AB=' + b + ' cm、DE=' + target + ' cm、AC=2 cm。',
          'AB=' + b + ' cm、DE=' + target + ' cm、EF=' + 4 * s + ' cm。',
          '△ABCの周の長さは ' + 3 * b + ' cm、△DEFとの相似比は 1：' + s + '。',
        ][tier],
      ['△ABCから△DEFへの拡大率は？', 'DF は？', 'BC は？', '△DEF の周の長さは？'][tier],
      [s, 2 * s, 4, 3 * b * s][tier],
      tier === 0 ? '倍' : 'cm',
      '対応する辺の比は一定',
      '最初に A↔D、B↔E、C↔F と対応させる。',
      'ABに対応するのはDE。すべての対応する長さは同じ倍率 ' + s + ' で変わる。'
    );
  },
  'similarity-criteria'({ tier, k, flip, seed }) {
    const f = pair(2, flip, 3 + k * 0.1);
    const sets = [
      'AB：DE=BC：EF=CA：FD=1：2。',
      'AB：DE=AC：DF=1：2、∠A=∠D。',
      '∠A=∠D、∠B=∠E。',
      'AB：DE=AC：DF=1：2 だけがわかる。',
    ];
    const options = [
      '3組の辺の比が等しい',
      '2組の辺の比とその間の角',
      '2組の角がそれぞれ等しい',
      'この条件だけでは相似は決まらない',
    ];
    return choice(
      f,
      '△ABC と △DEF で ' + sets[tier],
      '使える根拠は？',
      options[tier],
      options.filter((_, i) => i !== tier),
      '相似条件',
      '2辺の比しかないと、間の角を変えられる。',
      tier === 3
        ? '2組の辺の比だけでは角が固定されない。'
        : '対応順をそろえると「' + options[tier] + '」が使える。',
      seed
    );
  },
  'parallel-ratio'({ tier, k, flip }) {
    const a = 2 + k,
      b = flip ? 3 : 4,
      total = a + b,
      c = 2 * total;
    const height = tier === 3 ? 1.6 * total : (Math.sqrt(15) * total) / 4;
    const f = divided(tier < 2 ? 2 * total : 3 * total, height, a / total);
    const ax = tier === 3 ? 1.8 * total : total / 4;
    f.points.A[0] = ax;
    f.points.D[0] = ax * (1 - a / total);
    f.points.E[0] = f.points.D[0] + (f.points.C[0] * a) / total;
    const given = [
      'AD=' + a + '、DB=' + b + '、AC=' + c,
      'AD=' + a + '、AB=' + total + '、EC=' + 2 * b,
      'AD=' + a + '、DB=' + b + '、DE=' + 3 * a,
      'AE=' + 2 * a + '、EC=' + 2 * b + '、BC=' + 3 * total,
    ];
    return num(
      f,
      'DE∥BC。長さの単位は cm。' + given[tier] + '。',
      ['AE は？', 'AE は？', 'BC は？', 'DE は？'][tier],
      [2 * a, 2 * a, 3 * total, 3 * a][tier],
      'cm',
      '平行線と相似比',
      'AD/AB=AE/AC=DE/BC。部分と全体を区別する。',
      '△ADE∽△ABC。対応する長さの比は ' + a + '：' + total + '。'
    );
  },
  midsegment({ tier, k }) {
    const b = 4 + 2 * k;
    const f = divided(b, tier === 3 ? 8 : b * 0.8, 0.5);
    if (tier === 2) {
      f.points.A = [b / 2, (b * Math.sqrt(3)) / 2];
      f.points.D = [b / 4, f.points.A[1] / 2];
      f.points.E = [(3 * b) / 4, f.points.A[1] / 2];
    }
    const given = [
      'BC=' + b + ' cm。',
      'DE=' + b / 2 + ' cm。',
      '△ABCの周の長さは ' + 3 * b + ' cm。',
      '△ADEの面積は ' + b + ' cm²。',
    ][tier];
    return num(
      f,
      'D、E は AB、AC の中点。' + given,
      ['DE は？', 'BC は？', '△ADEの周の長さは？', '△ABCの面積は？'][tier],
      [b / 2, b, (3 * b) / 2, b * 4][tier],
      tier === 3 ? 'cm²' : 'cm',
      '中点連結定理',
      'DE∥BC で DE は BC の半分。',
      '△ADE と △ABC の長さの比は1：2。周の比も1：2、面積の比は1：4。'
    );
  },
  'area-ratio'({ tier, k, flip }) {
    const a = flip ? 2 : 3,
      b = a + 1,
      m = 2 + k;
    const f = pair(b / a, flip);
    const given =
      '△ABC∽△DEF。' +
      (tier === 2 ? '面積比は ' + a * a + '：' + b * b + '。' : '相似比は ' + a + '：' + b + '。') +
      (tier === 1
        ? '△ABCの面積は ' + m * a * a + ' cm²。'
        : tier === 3
          ? '2つの面積の差は ' + m * (b * b - a * a) + ' cm²。'
          : '');
    return num(
      f,
      given,
      [
        '面積比を ' + a * a + '：x と表したとき x は？',
        '△DEFの面積は？',
        '相似比を ' + a + '：x と表したとき x は？',
        '△ABCの面積は？',
      ][tier],
      [b * b, m * b * b, b, m * a * a][tier],
      tier % 2 ? 'cm²' : '',
      '面積比は相似比の2乗',
      '底辺と高さの両方に倍率がかかる。',
      '面積は ' +
        a * a +
        '：' +
        b * b +
        '。' +
        (tier === 3 ? '面積の差を比の差で割り、一つ分を求める。' : '')
    );
  },
  'volume-ratio'({ tier, k, flip }) {
    const a = flip ? 2 : 1,
      b = a + 1,
      m = k + 2;
    const f = block(a, a * 1.5, a * 2);
    f.guides = ['AB', 'BC', 'BF'];
    const given =
      '同じ形の2つの直方体がある。図は小さい方。' +
      (tier === 2
        ? '体積比は ' + a ** 3 + '：' + b ** 3 + '。'
        : '小：大 の相似比は ' + a + '：' + b + '。') +
      (tier === 1
        ? '小さい方の体積は ' + a ** 3 * m + ' cm³。'
        : tier === 3
          ? '体積の差は ' + (b ** 3 - a ** 3) * m + ' cm³。'
          : '');
    return num(
      f,
      given,
      [
        '体積比を ' + a ** 3 + '：x としたとき x は？',
        '大きい方の体積は？',
        '相似比を ' + a + '：x としたとき x は？',
        '小さい方の体積は？',
      ][tier],
      [b ** 3, b ** 3 * m, b, a ** 3 * m][tier],
      tier % 2 ? 'cm³' : '',
      '体積比は相似比の3乗',
      'たて・横・高さがそれぞれ同じ割合で変わる。',
      '体積比は ' +
        a ** 3 +
        '：' +
        b ** 3 +
        '。' +
        (tier === 3 ? '差を比の差で割って一つ分を求める。' : '')
    );
  },
  inscribed({ tier, k }) {
    const angle = 25 + k * 2;
    const f = circleFigure(2 * angle, tier === 2);
    if (tier === 3) {
      f.points.A = [-1, 0];
      f.points.B = [1, 0];
      f.description = 'AB は円Oの直径。P は端点以外の円周上の点。';
    }
    const given = [
      '小さい弧ABに対する中心角 ∠AOB=' + 2 * angle + '°。',
      'P は大きい弧ABの上。∠APB=' + angle + '°。',
      'P、Q は大きい弧AB上の異なる点。∠APB=' + angle + '°。',
      'AB は直径。P は A、B 以外の円周上の点。',
    ][tier];
    return num(
      f,
      given,
      ['∠APB は？', '小さい弧ABに対する中心角は？', '∠AQB は？', '∠APB は？'][tier],
      [angle, 2 * angle, angle, 90][tier],
      '°',
      '同じ弧に対する円周角',
      '中心で見る角と、円周上から見る角を区別する。',
      tier === 3
        ? '直径に対する中心角は180°なので円周角は90°。'
        : '同じ弧に対する円周角は等しく、その中心角の半分。'
    );
  },
  cyclic({ tier, k, seed }) {
    const a = 25 + k * 2;
    const f = circleFigure(2 * a, true);
    f.curves.forEach((c) => (c.guide = true));
    f.labels = 'ABPQ';
    f.description = '線分ABの同じ側に異なる点P、Qがある。';
    f.guides = ['AB'];
    const same = '異なる四点A、B、P、Qで、P と Q は直線ABの同じ側にある。';
    const q = [
      '四点が一つの円周上にあるといえる条件は？',
      '∠APB=' + a + '°。四点が同一円周上にあるには ∠AQB は？',
      '円周角の逆を使うとき、角が共通に見る線分は？',
      '∠APB=∠AQB。結論として正しいのは？',
    ][tier];
    return choice(
      f,
      same,
      q,
      ['∠APB=∠AQB', a + '°', 'AB', 'A、B、P、Q は同一円周上'][tier],
      [
        ['AP=AQ', 'BP=BQ'],
        [180 - a + '°', 2 * a + '°'],
        ['PQ', 'AP'],
        ['AP=BP', 'AB は必ず直径'],
      ][tier],
      '円周角の定理の逆',
      '両端 A と B を同じ側から見る。',
      '同じ線分ABを同じ側から見た角が等しければ、A、B、P、Q は同一円周上にある。',
      seed
    );
  },
  pythagoras({ tier, k }) {
    const s = k + 1;
    const [a, b, c] = [3 * s, 4 * s, 5 * s];
    const f = triangle(b, a);
    f.guides = ['AB', 'BC'];
    f.focus = ['AC'];
    const given = [
      'AB=' + a + ' cm、BC=' + b + ' cm。',
      'AC=' + c + ' cm、AB=' + a + ' cm。',
      'AB：BC=3：4、AC=' + c + ' cm。',
      'AB=' + a + ' cm、BC=' + b + ' cm。',
    ][tier];
    return num(
      f,
      '∠ABC=90°。' + given,
      ['斜辺AC は？', 'BC は？', 'AB は？', '△ABCの周の長さは？'][tier],
      [c, b, a, a + b + c][tier],
      'cm',
      '三平方の定理',
      '斜辺は直角の向かい側。',
      'AB²+BC²=AC²。' + a + '²+' + b + '²=' + c + '²。'
    );
  },
  'pythagoras-converse'({ tier, k, seed }) {
    const a = 3 * k,
      b = 4 * k,
      c = (tier === 2 ? 6 : 5) * k;
    const x = (a * a + b * b - c * c) / (2 * b);
    const f = triangle(b, Math.sqrt(a * a - x * x), x);
    const given =
      tier === 3
        ? 'AB²=' + a * a + '、BC²=' + b * b + '、AC²=' + c * c + '。'
        : 'AB=' + a + '、BC=' + b + '、AC=' + c + '。';
    if (tier === 2)
      return choice(
        f,
        given,
        '三平方の定理の逆を使うと何がいえる？',
        '直角三角形ではない',
        ['∠B=90°', '∠C=90°'],
        '最長辺の2乗を比べる',
        '最長辺は AC。',
        'AB²+BC²=' + 25 * k * k + ' だが AC²=' + 36 * k * k + '。いずれの角も直角にならない。',
        seed
      );
    return choice(
      f,
      given,
      tier === 1 ? '直角になると示せる根拠は？' : 'どの角が直角？',
      tier === 1 ? 'AB²+BC²=AC²' : '∠B',
      tier === 1 ? ['AB+BC=AC', 'AB²+AC²=BC²'] : ['∠A', '∠C'],
      '三平方の定理の逆',
      'まず最も長い辺を選ぶ。',
      'AB²+BC²=AC²。定理の逆より、AC に向かい合う ∠B が直角。',
      seed
    );
  },
  'special-right'({ tier, k }) {
    const short = 2 + k;
    const same = tier % 2 === 0;
    const f = triangle(same ? short : short * Math.sqrt(3), short);
    const given = same
      ? 'AB=BC の直角二等辺三角形。AB=' + short + ' cm。'
      : '∠C=30°、∠A=60°、∠B=90°。' +
        (tier === 1 ? 'AB=' + short + ' cm。' : 'AC=' + 2 * short + ' cm。');
    return num(
      f,
      given,
      ['AC=x√2 cm の x は？', 'AC は？', 'AC² は？', 'BC=x√3 cm の x は？'][tier],
      [short, short * 2, 2 * short * short, short][tier],
      ['', 'cm', 'cm²', ''][tier],
      '45°・30°の直角三角形',
      '30°の向かいの辺は斜辺の半分。',
      same ? '二等辺の長さを a とすると、斜辺は a√2。' : '30°、60°、90°の向かいの辺の比は 1：√3：2。'
    );
  },
  'coordinate-distance'({ tier, k, flip }) {
    const s = 1 + k,
      x = flip ? -2 : 1,
      y = flip ? 3 : -2,
      dx = 3 * s,
      dy = (flip ? -1 : 1) * 4 * s;
    const f = figure(
      'Aから横、次に縦に進むとB。Hで直角。',
      { A: [x, y], H: [x + dx, y], B: [x + dx, y + dy] },
      ['AB'],
      ['AHB'],
      'AB',
      ['AH', 'HB']
    );
    const given = 'A(' + x + ',' + y + ')、B(' + (x + dx) + ',' + (y + dy) + ')。';
    return num(
      f,
      given,
      ['AB の距離は？', 'AB² は？', 'AB の中点 M と A の距離は？', '直径が AB である円の面積は何π？'][
        tier
      ],
      [5 * s, 25 * s * s, 2.5 * s, 6.25 * s * s][tier],
      ['', '', '', 'π'][tier],
      '横の差と縦の差',
      '横・縦の差を2辺とする直角三角形を作る。',
      'AB²=(' +
        dx +
        ')²+(' +
        dy +
        ')²=' +
        25 * s * s +
        '。' +
        (tier > 1 ? '中心は中点で、半径はABの半分。' : '')
    );
  },
  'space-distance'({ tier, k }) {
    const s = 1 + k,
      w = 3 * s,
      d = 4 * s,
      h = 12 * s,
      diag = 13 * s;
    const f = block(w, d, h);
    f.guides = ['AC', 'CG'];
    f.focus = ['AG', 'AC', 'CG'];
    const given =
      tier === 2
        ? 'AB=' + w + ' cm、BC=' + d + ' cm、AG=' + diag + ' cm。'
        : 'AB=' + w + ' cm、BC=' + d + ' cm、CG=' + h + ' cm。';
    return num(
      f,
      '直方体ABCD-EFGH。' + given,
      ['底面の対角線 AC は？', '空間の対角線 AG は？', '高さ CG は？', '対角線AGの中点と A の距離は？'][
        tier
      ],
      [5 * s, diag, h, diag / 2][tier],
      'cm',
      '立体から直角三角形を取り出す',
      'まず底面ABC、次に内部のACGを見る。',
      'AC²=AB²+BC²。AG²=AC²+CG²。対角線は ' + diag + ' cm。'
    );
  },
  synthesis({ tier, k }) {
    const s = 5 * (1 + k),
      hyp = 5 * s,
      left = 3 * s,
      right = 4 * s,
      ah = (9 * s) / 5,
      h = (12 * s) / 5;
    const f = altitude(s);
    const given =
      'AB は直径、P は円周上。PH⊥AB。' +
      [
        'AP=' + left + ' cm、PB=' + right + ' cm。',
        'AB=' + hyp + ' cm、AP=' + left + ' cm。',
        'AB=' + hyp + ' cm、AP=' + left + ' cm。',
        'AH=' + ah + ' cm、HB=' + (16 * s) / 5 + ' cm。',
      ][tier];
    return num(
      f,
      given,
      ['AB は？', 'PB は？', 'AH は？', 'PH は？'][tier],
      [hyp, right, ah, h][tier],
      'cm',
      '円周角から直角を見つけ相似へ',
      '∠APB は90°。高さPHで分けると直角三角形が二つできる。',
      [
        '直径に対する円周角は90°。AB²=AP²+PB²。',
        '△APB は直角三角形。PB²=AB²−AP²。',
        '△AHP∽△APB より AP²=AH×AB。AH=AP²÷AB。',
        '△AHP∽△PHB より AH：PH=PH：HB。PH²=AH×HB。',
      ][tier]
    );
  },
};
