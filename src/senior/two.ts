import { polar } from '../junior/figures';
import {
  choice,
  family,
  linePlot,
  plane,
  plot,
  question as q,
  ring,
  roots,
  scalar,
  tuple,
  wave,
} from './models';
import type { SeniorFamily } from './types';

export const two: SeniorFamily[] = [
  family('hs2-distance', '二点間の距離', '座標平面', 'line', 'jr-coordinate-distance', (s) => {
    const n = s + 1;
    const x = s - 2,
      y = 2 - s;
    return q(
      'A(' + x + ', ' + y + ') と B(' + (x + 2 * n) + ', ' + (y + n) + ') を結ぶ。',
      '線分 AB の長さは？',
      plane('二点と水平・鉛直の差', { A: [x, y], H: [x + 2 * n, y], B: [x + 2 * n, y + n] }, [
        'AHB',
        'AB',
      ]),
      scalar(n + '*sqrt(5)'),
      '座標の差を二つの直角辺にする。',
      '横の差は ' + 2 * n + '、縦の差は ' + n + '。距離はそれぞれの二乗の和の平方根。'
    );
  }),
  family('hs2-internal', '内分する点の位置', '線分の比', 'line', 'jr-parallel-ratio', (s) => {
    const a = s - 3,
      r = 2 + (s % 3);
    return q(
      'A(' + a + ', 1)、B(' + (a + 2 * (r + 1)) + ', ' + (r + 2) + ')。AP : PB = ' + r + ' : 1。',
      '内分点 P の座標は？',
      plane('A と B の間の内分点', { A: [a, 1], B: [a + 2 * (r + 1), r + 2], P: [a + 2 * r, 1 + r] }, [
        'AB',
      ]),
      tuple(a + 2 * r, 1 + r),
      'AB を同じ長さの ' + (r + 1) + ' 区間に分ける。',
      'A から B への差の ' + r + '/' + (r + 1) + ' だけ進む。'
    );
  }),
  family('hs2-external', '線分を外分する', '線分の比', 'line', 'hs2-internal', (s) => {
    const a = s - 4,
      r = (s % 3) + 2;
    return q(
      'A(' +
        a +
        ', 0)、B(' +
        (a + r - 1) +
        ', ' +
        (r - 1) +
        ')。P は B の先で AP : PB = ' +
        r +
        ' : 1。',
      'P の座標は？',
      plane('同一直線上の A、B、その外側の P', { A: [a, 0], B: [a + r - 1, r - 1], P: [a + r, r] }, [
        'AP',
      ]),
      tuple(a + r, r),
      'AB は比の差にあたる。',
      'AB を ' + (r - 1) + ' 等分した一つ分 (1, 1) を B に加える。'
    );
  }),
  family('hs2-line', '二点から直線を決める', '直線の方程式', 'line', 'hs2-distance', (s) => {
    const a = (s % 4) + 1,
      b = s - 3;
    return q(
      '直線は (1, ' + (a + b) + ') と (3, ' + (3 * a + b) + ') を通る。',
      'y = mx + b の (m, b) は？',
      linePlot(a, b),
      tuple(a, b),
      'y の変化を x の変化で割る。',
      '傾き ' + a + ' を求め、一点を代入すると切片 ' + b + '。'
    );
  }),
  family('hs2-parallel', '垂直な直線と傾き', '平行と垂直', 'line', 'hs2-line', (s) => {
    const n = s + 1;
    const vertical = s === 0;
    return q(
      vertical ? '直線 y = 2 と垂直で (3, 1) を通る。' : '直線 y = ' + n + 'x に垂直な直線を引く。',
      vertical ? 'その方程式を選ぶ。' : 'その直線の傾きは？',
      vertical
        ? plane(
            '水平線と鉛直線',
            { P: [3, 1] },
            [],
            [
              [
                [3, -1],
                [3, 3],
              ],
              [
                [-1, 2],
                [4, 2],
              ],
            ]
          )
        : linePlot(n, 0),
      vertical ? choice('x = 3', 'y = 1', 'x = 1') : scalar('-1/' + n),
      '水平線に垂直な直線は鉛直。斜めの直線なら傾きの積を考える。',
      vertical ? 'どの点でも x 座標が 3。' : '垂直な二直線の傾きの積は −1。'
    );
  }),
  family('hs2-point-line', '点と直線の最短距離', '直線の方程式', 'line', 'hs2-line', (s) => {
    const n = s + 1;
    return q(
      '原点から直線 3x + 4y = ' + 5 * n + ' までを測る。',
      '最短距離は？',
      plane(
        '直線への垂線',
        { O: [0, 0], H: [0.6 * n, 0.8 * n] },
        ['OH'],
        [plot((x) => (5 * n - 3 * x) / 4, -n, 2 * n)]
      ),
      scalar(n),
      '直線に垂直な方向は (3,4)。',
      '距離は |0 + 0 − ' + 5 * n + '| / √(3² + 4²) = ' + n + '。'
    );
  }),
  family('hs2-circle', '平方完成で円を読む', '円の方程式', 'circle', 'hs2-distance', (s) => {
    const h = s - 3,
      k = 2,
      r = (s % 3) + 2;
    return q(
      'x² + y² ' + (h > 0 ? '− ' + 2 * h : '+ ' + -2 * h) + 'x − 4y = ' + (r * r - h * h - k * k) + '。',
      '中心の x、y、半径を順に (x,y,r) で答える。',
      ring(h, k, r),
      tuple(h, k, r),
      'x と y で別々に平方完成する。',
      '(x − (' + h + '))² + (y − 2)² = ' + r * r + '。'
    );
  }),
  family('hs2-intersections', '円と直線の共有点', '交点と重解', 'circle', 'hs2-circle', (s) => {
    const r = (s % 3) + 2,
      k = r + (s % 3) - 1,
      count = k > r ? 0 : k === r ? 1 : 2;
    const f = ring(0, 0, r);
    f.curves.push({
      points: [
        [-r - 1, k],
        [r + 1, k],
      ],
    });
    return q(
      '円 x²+y² = ' + r * r + ' と直線 y = ' + k + '。',
      '異なる共有点は何個？',
      f,
      scalar(count),
      '中心と直線との距離を半径と比較する。',
      'x² = ' + (r * r - k * k) + '。正なら二点、0 なら接点一つ、負なら実数の交点はない。'
    );
  }),
  family('hs2-tangent', '接点から接線を立てる', '円の接線', 'circle', 'hs2-circle', (s) => {
    const n = s + 1;
    return q(
      '半径 ' + 5 * n + ' の原点中心の円の上に P(' + 3 * n + ', ' + 4 * n + ') がある。',
      '接線と y 軸の交点の y 座標は？',
      ring(0, 0, 5 * n, { P: [3 * n, 4 * n], B: [0, (25 * n) / 4] }, ['OP', 'BP']),
      scalar(25 * n + '/4'),
      '半径 OP は接線の法線。',
      '接線は 3x+4y=' + 25 * n + '。x=0 を代入する。'
    );
  }),
  family('hs2-locus', '距離の等しさから軌跡へ', '軌跡', 'line', 'hs2-distance', (s) => {
    const a = s - 4;
    return q(
      'A(' + a + ', 0) と B(' + (a + 4) + ', 0) から同じ距離にある点 P を動かす。',
      'P の x 座標はいくつに固定される？',
      plane(
        '等距離の点の集合',
        { A: [a, 0], B: [a + 4, 0], P: [a + 2, 3] },
        ['APB'],
        [
          [
            [a + 2, -2],
            [a + 2, 4],
          ],
        ]
      ),
      scalar(a + 2),
      'PA² = PB² の両辺を展開する。',
      'y² が消え、x は AB の中点と同じ ' + (a + 2) + ' になる。'
    );
  }),
  family('hs2-region', '不等式の境界を含むか', '不等式と領域', 'line', 'hs2-circle', (s) => {
    const r = s + 1,
      closed = s % 2 === 0;
    const region = ring(0, 0, r, { P: [r, 0] });
    region.curves.at(-1)!.region = closed ? 'closed' : 'open';
    return q(
      'x²+y² ' + (closed ? '≤' : '<') + ' ' + r * r + ' の領域を考える。',
      '点 P(' + r + ', 0) は領域に含まれる？',
      region,
      choice(closed ? '含まれる' : '含まれない', closed ? '含まれない' : '含まれる'),
      '境界上の点を代入する。',
      '左辺と右辺は等しい。等号が' + (closed ? 'あるため含まれる。' : 'ないため含まれない。')
    );
  }),
  family('hs2-unit-circle', '一般角を位置に直す', '単位円', 'trig', 'hs1-ratio', (s) => {
    const k = (s % 4) + 1,
      d = 90 * k + 360 * Math.floor(s / 4),
      p = polar(d);
    return q(
      '正の x 軸から反時計回りに ' + d + '° 回転する。',
      '単位円上の終点 (cos θ, sin θ) は？',
      ring(0, 0, 1, { P: p }, ['OP']),
      tuple(Math.round(p[0]), Math.round(p[1])),
      '360° ごとに同じ位置に戻る。',
      '単位円の横座標が cos、縦座標が sin。'
    );
  }),
  family('hs2-radian', '弧の長さで角を測る', '弧度法', 'trig', 'hs2-unit-circle', (s) => {
    const r = (s % 4) + 2,
      k = s + 1;
    return q(
      '半径 ' + r + ' の円を弧長 ' + k + 'π だけ反時計回りに進む。',
      '回転角をラジアンで表すと？',
      ring(0, 0, r, { P: polar((180 * k) / r, r) }, ['OP']),
      scalar(k + '*pi/' + r),
      '1 ラジアンは弧長と半径が等しい角。',
      'θ = 弧長 / 半径 = ' + k + 'π/' + r + '。'
    );
  }),
  family('hs2-graph', '波の上下の幅を読む', '三角関数のグラフ', 'trig', 'hs2-unit-circle', (s) => {
    const a = s + 1,
      b = 2 - s;
    return q(
      'y = ' + a + ' sin x + (' + b + ') を一周期描く。',
      '最小値と最大値を順に答える。',
      plane('平行移動した正弦曲線', {}, [], [plot((x) => a * Math.sin(x) + b, 0, 2 * Math.PI)]),
      tuple(b - a, b + a),
      'sin x は −1 から 1 の範囲。',
      '中心の高さ ' + b + ' から上下に ' + a + ' だけ変化する。'
    );
  }),
  family('hs2-period', '横方向の拡大と周期', '三角関数のグラフ', 'trig', 'hs2-graph', (s) => {
    const k = s + 1;
    return q(
      'y = sin(' + k + 'x) のグラフ。',
      '最小の正の周期は何ラジアン？',
      wave(1, k),
      scalar('2*pi/' + k),
      '中身の角が 2π 増える x の差を考える。',
      'kT=2π なので T=2π/' + k + '。'
    );
  }),
  family('hs2-addition', '二つの回転を合成する', '加法定理', 'trig', 'hs1-special-angle', (s) => {
    const add = s % 2 === 0,
      d = (add ? 75 : 15) + 360 * Math.floor(s / 2);
    return q(
      '単位円上で角 ' + d + '° の点を考える。',
      'その点の y 座標を根号で表すと？',
      ring(0, 0, 1, { P: polar(d) }, ['OP']),
      scalar('(sqrt(6)' + (add ? '+' : '-') + 'sqrt(2))/4'),
      '45° と 30° の和または差を使う。',
      'sin(45° ± 30°) = sin45° cos30° ± cos45° sin30°。'
    );
  }),
  family('hs2-trig-eqn', '一周のすべての解', '三角方程式', 'trig', 'hs2-unit-circle', (s) => {
    const rev = s % 2 === 1,
      k = Math.floor(s / 2) * 360;
    return q(
      k + '° ≤ θ < ' + (360 + k) + '° で sin θ = ' + (rev ? '−' : '') + '1/2。',
      '解を度数で、カンマで区切って答える。',
      ring(0, 0, 1, { P: polar(rev ? 210 : 30), Q: polar(rev ? 330 : 150) }, ['PQ']),
      roots((rev ? 210 : 30) + k, (rev ? 330 : 150) + k),
      '水平線と単位円との交点を両方調べる。',
      '基準角は 30°。正なら第1・第2象限、負なら第3・第4象限。'
    );
  }),
  family('hs2-line-intersection', '交点を連立方程式で探す', '二直線', 'line', 'hs2-line', (s) => {
    const x = s - 3;
    return q(
      'y = 2x + 1 と y = −x + (' + (3 * x + 1) + ')。',
      '交点の座標は？',
      plane(
        '二つの直線の交点',
        { P: [x, 2 * x + 1] },
        [],
        [plot((t) => 2 * t + 1, x - 2, x + 2), plot((t) => -t + 3 * x + 1, x - 2, x + 2)]
      ),
      tuple(x, 2 * x + 1),
      '交点では二つの y が等しい。',
      '2x + 1 = −x + (' + (3 * x + 1) + ') を解いて y に戻す。'
    );
  }),
  family('hs2-optimization', '領域上で最大値を探す', '領域と最大値', 'line', 'hs2-region', (s) => {
    const n = s + 2;
    return q(
      'x ≥ 0、y ≥ 0、x + y ≤ ' + n + '。',
      '2x + y の最大値は？',
      plane('第一象限の三角形の領域', { O: [0, 0], A: [n, 0], B: [0, n] }, ['OABO']),
      scalar(2 * n),
      '2x + y が一定の直線を平行に動かす。',
      '三頂点での値は 0、' + 2 * n + '、' + n + '。最大は A で達する。'
    );
  }),
  family('hs2-integral', '直線の下の面積と積分', '基本の求積', 'integral', 'hs2-line', (s) => {
    const n = s + 1;
    return q(
      '0 ≤ x ≤ ' + n + ' で y = 2x。',
      'グラフと x 軸、x = ' + n + ' に囲まれた面積は？',
      plane('直線の下の三角形', { O: [0, 0], A: [n, 0], B: [n, 2 * n] }, ['OABO']),
      scalar(n * n),
      '積分値を、底辺と高さが分かる三角形の面積でも確かめる。',
      '∫ 2x dx を 0 から ' + n + ' で評価すると ' + n * n + '。'
    );
  }),
];
