import { cylinder } from '../junior/figures';
import { family, plane, plot, question as q, scalar, tuple } from './models';
import type { SeniorFamily } from './types';

export const three: SeniorFamily[] = [
  family('hs3-secant', '割線から接線への極限', '微分係数', 'integral', 'hs2-line', (s) => {
    const a = s + 1,
      h = 1 + (s % 3);
    return q(
      'f(x)=x²。x=' + a + ' から h=' + h + ' だけ進む。',
      '平均変化率と、h→0 のときの極限を順に。',
      plane(
        '放物線上の二点を結ぶ割線',
        { A: [a, a * a], B: [a + h, (a + h) ** 2] },
        ['AB'],
        [plot((x) => x * x, a - 1, a + h + 1)]
      ),
      tuple(2 * a + h, 2 * a),
      '差の平方を展開し、h≠0 の間に h で割る。',
      '平均変化率は 2a+h。その極限は 2a。'
    );
  }),
  family('hs3-tangent', '一点で接する直線', '接線の方程式', 'integral', 'hs3-secant', (s) => {
    const a = s - 3;
    return q(
      'y=x² の x=' + a + ' における接線を y=mx+b とおく。',
      '(m,b) を求める。',
      plane(
        '放物線と接線',
        { P: [a, a * a] },
        [],
        [plot((x) => x * x, a - 1.5, a + 1.5), plot((x) => 2 * a * x - a * a, a - 1.5, a + 1.5)]
      ),
      tuple(2 * a, -a * a),
      '接点を通り、その点での微分係数を傾きに持つ。',
      '傾きは 2a。y−a²=2a(x−a) から切片は −a²。'
    );
  }),
  family('hs3-normal', '曲線の法線を求める', '微分と垂直', 'integral', 'hs3-tangent', (s) => {
    const a = s + 1;
    return q(
      '曲線 y=x² の点 (' + a + ', ' + a * a + ') で接線に垂直な直線を引く。',
      '法線の傾きは？',
      plane(
        '放物線と法線',
        { P: [a, a * a] },
        [],
        [plot((x) => x * x, a - 1, a + 1), plot((x) => a * a - (x - a) / (2 * a), a - 1, a + 1)]
      ),
      scalar('-1/' + 2 * a),
      '接線の傾きが 0 かを先に確認する。',
      '接線の傾きは ' + 2 * a + '。この点では 0 でないので法線の傾きはその逆数の符号を変える。'
    );
  }),
  family('hs3-midpoint', '中点の長方形で面積を近似', '区分求積', 'integral', 'hs2-integral', (s) => {
    const n = s + 2,
      h = 1 / n;
    const boxes = Array.from({ length: n }, (_, i) => {
      const x = i * h,
        y = (x + h / 2) ** 2;
      return [
        [x, 0],
        [x, y],
        [x + h, y],
        [x + h, 0],
      ] as [number, number][];
    });
    return q(
      'y=x² の [0,1] を ' + n + ' 等分し、各小区間の中点での関数の値を長方形の高さにする。',
      '最初の長方形一つの面積は？',
      plane('中点で高さを決める長方形', {}, [], [plot((x) => x * x, 0, 1), ...boxes]),
      scalar('1/' + 4 * n ** 3),
      '最初の中点は 1/(2n)。幅は 1/n。',
      '(1/(2n))² × 1/n = 1/(4n³)。有限個の長方形による近似の一部分。'
    );
  }),
  family('hs3-sums', '上からと下からの近似', '上和と下和', 'integral', 'hs3-midpoint', (s) => {
    const n = s + 2;
    return q(
      'y=x、[0,1] を ' + n + ' 等分。左端を高さにする和 L と、右端を高さにする和 U を作る。',
      '差 U−L は？',
      plane('増加関数と最初の区間', { O: [0, 0], P: [1 / n, 1 / n], B: [1, 1] }, ['OB']),
      scalar('1/' + n),
      '一つの区間ごとの高さの差は 1/n。',
      '長方形一つ分の面積差は 1/n²。n 個合わせると 1/n で、n→∞ で 0 に近づく。'
    );
  }),
  family('hs3-integral', '定積分で曲線の下を測る', '定積分と面積', 'integral', 'hs3-sums', (s) => {
    const n = s + 1;
    return q(
      '0 から ' + n + ' までの y=x² と x 軸に挟まれた領域。',
      '面積の正確な値は？',
      plane(
        '放物線の下の領域',
        { O: [0, 0], A: [n, 0], B: [n, n * n] },
        ['OAB'],
        [plot((x) => x * x, 0, n)]
      ),
      scalar(n ** 3 + '/3'),
      'x² の原始関数で端点の値を引く。',
      '∫₀ᵃ x² dx = a³/3。これは分割を限りなく細かくした極限に等しい。'
    );
  }),
  family('hs3-curves', '二曲線で囲まれた面積', '曲線間の面積', 'integral', 'hs3-integral', (s) => {
    const n = s + 1;
    return q(
      'y=' + n + 'x と y=x² で囲まれる部分。',
      '面積は？',
      plane('直線と放物線', { O: [0, 0], B: [n, n * n] }, ['OB'], [plot((x) => x * x, 0, n)]),
      scalar(n ** 3 + '/6'),
      '交点を求め、区間内でどちらが上か調べる。',
      '交点の x は 0 と ' + n + '。上の直線から下の放物線を引き、この区間で積分すると ' + n ** 3 + '/6。'
    );
  }),
  family('hs3-signed', '定積分と面積の違い', '符号付き面積', 'integral', 'hs2-integral', (s) => {
    const n = s + 1;
    return q(
      'y=x を x=−' + n + ' から ' + n + ' まで積分する。',
      '(定積分の値、グラフと軸の間の面積の合計) は？',
      plane('原点の両側の二つの三角形', { A: [-n, -n], B: [n, n], O: [0, 0] }, ['AB']),
      tuple(0, n * n),
      '軸の下にある部分の符号に注意する。',
      '定積分では左右が打ち消し合う。面積の合計は等しい二つの三角形の面積を足す。'
    );
  }),
  family(
    'hs3-improper-domain',
    '平方根の定義域と求積',
    '積分の範囲',
    'integral',
    'hs3-integral',
    (s) => {
      const a = s - 3;
      return q(
        'y=√(x−(' + a + ')) の実数グラフ。x=' + a + ' から ' + (a + 4) + ' までを考える。',
        'この部分と x 軸に挟まれる面積は？',
        plane(
          '平方根が定義される側の曲線',
          { A: [a, 0], B: [a + 4, 2] },
          [],
          [plot((x) => Math.sqrt(Math.max(0, x - a)), a, a + 4)]
        ),
        scalar('16/3'),
        'u = x−a と置くと 0 ≤ u ≤ 4。',
        '√u の原始関数は (2/3)u^(3/2)。定義域内の両端で評価する。'
      );
    }
  ),
  family('hs3-revolution', '回転体を円板に分ける', '回転体の体積', 'integral', 'jr-revolution', (s) => {
    const a = s + 1;
    return q(
      '0 ≤ x ≤ ' + a + '、0 ≤ y ≤ x の領域を x 軸のまわりに一回転する。',
      'できる立体の体積は？',
      cylinder(a, a, true),
      scalar(a ** 3 + '*pi/3'),
      '軸に垂直な断面は半径 x の円板。',
      '断面積 πx² を 0 から ' + a + ' まで積分する。'
    );
  }),
  family('hs3-washer', '穴のある回転体の断面', '円環による求積', 'integral', 'hs3-revolution', (s) => {
    const a = s + 2;
    return q(
      '0 ≤ x ≤ 1、1 ≤ y ≤ ' + a + ' の長方形を x 軸のまわりに回す。',
      '中が空いた立体の体積は？',
      plane('回転させる長方形と x 軸', { A: [0, 1], B: [1, 1], C: [1, a], D: [0, a] }, ['ABCDA']),
      scalar(a * a - 1 + '*pi'),
      '断面の外円と内円の面積を引く。',
      '円環の面積は π(R²−r²)。幅 1 にわたり一定。'
    );
  }),
  family('hs3-sections', '断面積を積み重ねる', '断面積と体積', 'space', 'hs3-integral', (s) => {
    const a = s + 1;
    return q(
      '0 ≤ x ≤ ' + a + '。x 軸に垂直な断面が一辺 2x の正方形となる立体。',
      '立体の体積は？',
      plane('x と断面積の関係', { O: [0, 0], B: [a, 4 * a * a] }, [], [plot((x) => 4 * x * x, 0, a)]),
      scalar(4 * a ** 3 + '/3'),
      '横軸を x、縦軸を断面積とみなす。',
      '断面積 (2x)² を 0 から ' + a + ' まで積分する。'
    );
  }),
];
