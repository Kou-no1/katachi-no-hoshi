import { arc, block, polar, type XY } from '../junior/figures';
import { family, plane, plot, question as q, ring, roots, scalar, tuple } from './models';
import type { SeniorFamily } from './types';

function arrows(u: XY, v: XY) {
  const f = plane('原点を始点とする二つの有向線分', { O: [0, 0], U: u, V: v }, ['OU', 'OV']);
  f.arrows = ['OU', 'OV'];
  return f;
}
export const c: SeniorFamily[] = [
  family('hsc-components', '始点と終点から成分へ', '平面ベクトル', 'vector', 'hs2-distance', (s) => {
    const a = s - 3,
      b = (s % 3) + 1;
    return q(
      '始点 A(' + a + ', 2)、終点 B(' + (a + 3) + ', ' + (2 - b) + ')。',
      'ベクトル AB の成分は？',
      plane('A から B への移動', { A: [a, 2], B: [a + 3, 2 - b] }, ['AB']),
      tuple(3, -b),
      '終点の座標から始点の座標を引く。',
      '横に 3、縦に ' + -b + ' だけ移る。'
    );
  }),
  family('hsc-add', '移動をつなぐ', 'ベクトルの加法', 'vector', 'hsc-components', (s) => {
    const n = s + 1;
    return q(
      'u=(2,1)、v=(−1,' + n + ')。',
      '続けて移動した u+v の成分は？',
      plane('O→A→B の移動', { O: [0, 0], A: [2, 1], B: [1, n + 1] }, ['OAB', 'OB']),
      tuple(1, n + 1),
      '二本目の矢印の始点を一本目の終点に合わせる。',
      '横、縦それぞれの成分を足す。'
    );
  }),
  family('hsc-subtract', '二つの終点の差', 'ベクトルの減法', 'vector', 'hsc-add', (s) => {
    const n = s + 1;
    return q(
      'OU=(' + n + ', 1)、OV=(1, 3)。',
      '差 OU−OV にあたる VU の成分は？',
      arrows([n, 1], [1, 3]),
      tuple(n - 1, -2),
      'V から O へ戻り、U へ進む。',
      'VU = VO + OU = OU − OV。'
    );
  }),
  family('hsc-scale', '逆向きの実数倍', 'ベクトルの実数倍', 'vector', 'hsc-components', (s) => {
    const k = s + 1;
    return q(
      'u=(2,−1)。',
      '−' + k + 'u の成分は？',
      arrows([2, -1], [-2 * k, k]),
      tuple(-2 * k, k),
      '負の倍率は向きを逆にする。',
      '各成分に −' + k + ' を掛ける。'
    );
  }),
  family('hsc-position', '位置ベクトルで中点を表す', '位置ベクトル', 'vector', 'hs2-internal', (s) => {
    const n = s - 3;
    return q(
      'OA=(1,' + n + ')、OB=(4,' + (n + 2) + ')。',
      '中点 M の位置ベクトルは？',
      plane('O と二点の中点', { O: [0, 0], A: [1, n], B: [4, n + 2], M: [2.5, n + 1] }, ['AB', 'OM']),
      tuple('5/2', n + 1),
      '原点から中点へのベクトルは二つの平均。',
      'OM=(OA+OB)/2 なので座標ごとに平均する。'
    );
  }),
  family('hsc-dot', '二方向の重なりを測る', '内積', 'vector', 'hsc-components', (s) => {
    const n = s - 3;
    return q(
      'u=(2,1)、v=(' + n + ',−3)。',
      'u・v は？',
      arrows([2, 1], [n, -3]),
      scalar(2 * n - 3),
      '対応する成分を掛け合わせて足す。',
      'u・v = 2 × (' + n + ') + 1 × (−3)。'
    );
  }),
  family('hsc-angle', '二方向のなす角', '内積と角度', 'vector', 'hsc-dot', (s) => {
    const n = s + 1,
      k = s % 2 === 0 ? 1 : -1;
    return q(
      'u=(' + n + ',0)、v=(' + k + ',1)。',
      '二つのベクトルのなす角を度で答える。',
      arrows([n, 0], [k, 1]),
      scalar(k === 1 ? 45 : 135),
      'cos θ を内積と二つの長さから求める。',
      'cos θ = ' + (k === 1 ? '' : '−') + '1/√2。なす角は 0° から 180° の範囲。'
    );
  }),
  family('hsc-orthogonal', '直角を作る成分', '垂直条件', 'vector', 'hsc-dot', (s) => {
    const n = s + 1;
    return q(
      'u=(1,' + n + ')、v=(t,1) は垂直。',
      't の値は？',
      arrows([1, n], [-n, 1]),
      scalar(-n),
      'ゼロでない二つのベクトルは内積が 0 のとき垂直。',
      't+' + n + '=0 を解く。'
    );
  }),
  family(
    'hsc-proof',
    '中点連結をベクトルで説明する',
    'ベクトルによる証明',
    'vector',
    'jr-midsegment',
    (s) => {
      const n = s + 2;
      return q(
        '三角形 OAB の OA と OB の中点を M、N とする。',
        'MN が AB に平行な理由を、位置ベクトルで説明する。',
        plane('三角形の二つの辺の中点', { O: [0, 0], A: [n, 0], B: [2, 4], M: [n / 2, 0], N: [1, 2] }, [
          'OABO',
          'MN',
        ]),
        {
          kind: 'proof',
          reference: 'MN = ON − OM = (OB − OA)/2 = AB/2。AB と同じ向きの実数倍だから平行。',
        },
        'OM と ON を OA、OB で表す。',
        '差が AB の 1/2 倍になることが平行の根拠。'
      );
    },
    'self'
  ),
  family('hsc-space', '空間の二点を結ぶ', '空間ベクトル', 'space', 'jr-space-distance', (s) => {
    const n = s + 1;
    return q(
      '直方体の対角の点 A(0,0,0)、G(2,3,' + n + ')。',
      '空間対角線の長さは？',
      block(2, 3, n),
      scalar('sqrt(' + (13 + n * n) + ')'),
      '三方向の成分の二乗を足す。',
      '|AG|²=2²+3²+' + n + '²。'
    );
  }),
  family('hsc-space-line', '空間直線をたどる', '空間内の直線', 'space', 'hsc-space', (s) => {
    const n = s + 1;
    return q(
      'P(t)=(1+t, 2−t, 3t)。',
      'z = ' + 3 * n + ' のときの (x,y,z) は？',
      plane('直線の xy 平面への正射影', { A: [1, 2], P: [1 + n, 2 - n] }, ['AP']),
      tuple(1 + n, 2 - n, 3 * n),
      'z 座標を満たす t を先に決める。',
      '3t=' + 3 * n + ' より t=' + n + '。三つの成分に代入する。'
    );
  }),
  family('hsc-space-plane', '法線から平面を決める', '空間内の平面', 'space', 'hsc-dot', (s) => {
    const n = s + 2;
    return q(
      '平面 x + 2y + z = ' + n + ' 上の点 P は x=1、y=1。',
      'P の z 座標は？',
      plane(
        '平面の y=1 での切り口。横軸 x、縦軸 z。',
        { P: [1, n - 3] },
        [],
        [plot((x) => n - 2 - x, -1, n)]
      ),
      scalar(n - 3),
      '法線 (1,2,1) と位置ベクトルの内積が一定。',
      '1+2+z=' + n + ' を解く。'
    );
  }),
  family('hsc-parabola', '焦点と準線が定める曲線', '放物線', 'conic', 'hs2-locus', (s) => {
    const p = s + 1;
    return q(
      '放物線 y²=' + 4 * p + 'x の頂点は原点。',
      '焦点の座標は？',
      plane(
        '軸が水平な放物線と準線',
        { O: [0, 0], F: [p, 0] },
        [],
        [
          plot((y) => (y * y) / (4 * p), -2 * p, 2 * p).map(([y, x]) => [x, y]),
          [
            [-p, -2 * p],
            [-p, 2 * p],
          ],
        ]
      ),
      tuple(p, 0),
      'y²=4px と比較する。',
      '焦点 (p,0) と準線 x=−p から等距離の点がこの曲線を作る。'
    );
  }),
  family('hsc-ellipse', '二つの焦点への距離の和', '楕円', 'conic', 'hs2-locus', (s) => {
    const n = s + 1;
    return q(
      '楕円 x²/' + 25 * n * n + ' + y²/' + 9 * n * n + ' = 1。',
      '楕円上の点から二つの焦点までの距離の和は？',
      plane(
        '楕円とその焦点',
        { F: [-4 * n, 0], G: [4 * n, 0], P: [0, 3 * n] },
        ['FPG'],
        [arc([0, 0], 5 * n, 3 * n)]
      ),
      scalar(10 * n),
      '和はどの点でも長軸の長さ。',
      '長半径 a=' + 5 * n + ' なので距離の和は 2a。'
    );
  }),
  family('hsc-hyperbola', '双曲線と漸近線', '双曲線', 'conic', 'hs2-line', (s) => {
    const a = s + 1,
      b = 2;
    const branch = plot((y) => a * Math.sqrt(1 + (y * y) / 4), -4, 4).map(([y, x]): XY => [x, y]);
    return q(
      '双曲線 x²/' + a * a + ' − y²/4 = 1。',
      '二本の漸近線の傾きをすべて答える。',
      plane('双曲線の二つの枝', {}, [], [branch, branch.map(([x, y]) => [-x, y])]),
      roots(b + '/' + a, '-2/' + a),
      '右辺を 0 とおくと漸近線の組になる。',
      'y = ±(2/' + a + ')x。'
    );
  }),
  family('hsc-eccentricity', '焦点・準線と離心率', '二次曲線の分類', 'conic', 'hsc-ellipse', (s) => {
    const n = s + 1;
    return q(
      '長半径 ' + 5 * n + '、焦点間距離 ' + 6 * n + ' の楕円。',
      'P は楕円上の点、F は焦点。P から F に対応する準線へ下ろした垂線の足を H とすると、距離の比 PF/PH は？',
      plane(
        '楕円の焦点 F と準線への垂線',
        { F: [3 * n, 0], P: [5 * n, 0], H: [(25 * n) / 3, 0] },
        ['FH'],
        [
          arc([0, 0], 5 * n, 4 * n),
          [
            [(25 * n) / 3, -4 * n],
            [(25 * n) / 3, 4 * n],
          ],
        ]
      ),
      scalar('3/5'),
      '離心率 e=c/a。中心から一つの焦点までが c。',
      'c=' + 3 * n + '、a=' + 5 * n + ' より e=3/5。'
    );
  }),
  family('hsc-parametric', '媒介変数を消去する', '媒介変数表示', 'conic', 'hs2-circle', (s) => {
    const a = s + 1;
    return q(
      'x=' + a + ' cos t、y=2 sin t。',
      '軌跡の x²/' + a * a + ' + y²/k = 1 に入る k は？',
      plane('媒介変数で描く軌跡', {}, [], [arc([0, 0], a, 2)]),
      scalar(4),
      'cos²t+sin²t=1 に戻す。',
      'sin t=y/2 なので y の項の分母は 2²。'
    );
  }),
  family('hsc-polar', '極座標から直交座標へ', '極座標', 'trig', 'hs2-radian', (s) => {
    const n = s + 1;
    return q(
      '極座標 (r,θ)=(' + 2 * n + ', π/3)。',
      '直交座標 (x,y) は？',
      plane('原点から点 P への動径', { O: [0, 0], P: polar(60, 2 * n) }, ['OP']),
      tuple(n, n + '*sqrt(3)'),
      'x=r cos θ、y=r sin θ。',
      'cos(π/3)=1/2、sin(π/3)=√3/2。'
    );
  }),
  family('hsc-complex-plane', '複素数の差と距離', '複素数平面', 'complex', 'hs2-distance', (s) => {
    const n = s + 1;
    return q(
      'z=1+2i、w=' + (1 + n) + '+' + (2 + 2 * n) + 'i。',
      '|w−z| は？',
      plane('複素数の表す二点', { Z: [1, 2], W: [1 + n, 2 + 2 * n] }, ['ZW']),
      scalar(n + '*sqrt(5)'),
      '差の実部と虚部を直角辺とする。',
      'w−z=' + n + '+' + 2 * n + 'i。絶対値は平面での距離。'
    );
  }),
  family('hsc-argument', '絶対値と偏角', '極形式', 'complex', 'hsc-polar', (s) => {
    const n = s + 1;
    return q(
      'z=−' + n + ' + ' + n + 'i。',
      '偏角を 0° 以上 360° 未満で答える。',
      arrows([1, 0], [-n, n]),
      scalar(135),
      '実部は負、虚部は正なので第2象限。',
      '実部と虚部の絶対値が等しく、正の実軸からの角は 135°。'
    );
  }),
  family('hsc-complex-product', '積を回転として読む', '複素数の積', 'complex', 'hsc-argument', (s) => {
    const n = s + 1;
    return q(
      'z=' + n + '+i に 2i を掛ける。',
      '結果の (実部,虚部) は？',
      arrows([n, 1], [-2, 2 * n]),
      tuple(-2, 2 * n),
      '原点を中心に 90° 回転し、長さを 2 倍する。',
      '2i(a+bi)=−2b+2ai。'
    );
  }),
  family('hsc-quotient', '商を逆回転として読む', '複素数の商', 'complex', 'hsc-complex-product', (s) => {
    const n = s + 1;
    return q(
      'z=' + 2 * n + '+4i を 2i で割る。',
      '結果の (実部,虚部) は？',
      arrows([2 * n, 4], [2, -n]),
      tuple(2, -n),
      '2i を掛ける変換の逆を考える。',
      '時計回りに 90° 回し、長さを半分にする。'
    );
  }),
  family('hsc-conjugate', '共役と鏡映', '複素数の共役', 'complex', 'hsc-complex-plane', (s) => {
    const n = s + 1;
    return q(
      'z=−2+' + n + 'i の点を実軸に関して対称移動する。',
      '移した点の (実部,虚部) は？',
      arrows([-2, n], [-2, -n]),
      tuple(-2, -n),
      '実軸からの高さの符号が反転する。',
      '共役複素数は実部を保ち、虚部の符号を逆にする。'
    );
  }),
  family(
    'hsc-de-moivre',
    '累乗の偏角を求める',
    'ド・モアブルの定理',
    'complex',
    'hsc-complex-product',
    (s) => {
      const n = s + 2,
        d = (60 * n) % 360;
      return q(
        'z=cos60°+i sin60°。',
        'z の ' + n + ' 乗の偏角を 0° 以上 360° 未満で答える。',
        ring(0, 0, 1, { A: polar(60), B: polar(d) }, ['OA', 'OB']),
        scalar(d),
        '累乗では偏角を指数倍する。',
        '絶対値は 1 のまま。' + 60 * n + '° を一周の範囲に直す。'
      );
    }
  ),
  family('hsc-roots', '複素数のすべての根', '累乗根', 'complex', 'hsc-de-moivre', (s) => {
    const n = (s % 4) + 3,
      k = s < 4 ? 0 : 180;
    const angles = Array.from({ length: n }, (_, j) => (k + 360 * j) / n);
    return q(
      'z の ' + n + ' 乗が ' + (k ? '−1' : '1') + ' になる。',
      '根を偏角の小さい順に円上に並べると、隣同士は何度離れる？',
      ring(0, 0, 1, Object.fromEntries(angles.map((a, i) => [String.fromCharCode(65 + i), polar(a)]))),
      scalar('360/' + n),
      '偏角を n 倍すると、差が一周になる。',
      '根は単位円を等分し、角の間隔は 360°/n。'
    );
  }),
  family('hsc-projection', '一方向への正射影', '内積の応用', 'vector', 'hsc-dot', (s) => {
    const n = s + 1;
    return q(
      'u=(' + n + ',2)、方向 v=(1,1)。',
      'u を v の方向に正射影したベクトルの成分は？',
      plane(
        '直線上への正射影',
        { O: [0, 0], U: [n, 2], H: [(n + 2) / 2, (n + 2) / 2] },
        ['OU', 'UH', 'OH'],
        [plot((x) => x, 0, n + 1)]
      ),
      tuple(n + 2 + '/2', n + 2 + '/2'),
      '射影は v の実数倍で、残りのベクトルと v の内積は 0。',
      '(u・v)/(v・v) × v = (' + (n + 2) + '/2)v。'
    );
  }),
];
