import { MOVIE_BY_ID } from '../movies/catalog';

type Entry = readonly [term: string, easy: string, standard: string];
const entries: Record<string, Entry> = {
  P10: [
    '左右',
    'だれの右かを決めて、その人と同じ向きで考えよう。',
    '右と左は、基準にする人の向きによって変わります。',
  ],
  P08: [
    '回転',
    'ひとつの点をおさえて、形をくるっとまわそう。',
    '回転では、回転の中心から対応する点までの距離が等しくなります。',
  ],
  P09: [
    '線対称',
    'おりめで折ると、ぴったりかさなるよ。',
    '対応する２点を結ぶ線分は、対称の軸と直角に交わり、軸により二等分されます。',
  ],
  P13: [
    '投影',
    '正面と横から、それぞれいくつのマスが見えるかな。',
    '正投影は、平面に垂直な方向から見た形を平面にうつした図です。',
  ],
  E09: [
    '角度',
    'ふたつの辺がどれだけひらいているかをはかろう。',
    '角の大きさは、一方の辺を頂点のまわりに他方の辺まで回転させる量で表します。',
  ],
  E10: [
    '平行と垂直',
    'まっすぐのばしても交わらないか、直角に交わるかを見よう。',
    '同じ平面上の異なる２直線は、交わらないとき平行、直角に交わるとき垂直です。',
  ],
  E08: [
    '四角形',
    'まっすぐな辺を４本つないで、かこんだ形だよ。',
    '四角形は、４本の線分で囲まれた図形です。',
  ],
  E11: [
    '展開図',
    '箱を辺にそって切って、たいらにひらいた形だよ。',
    '立体の表面を切り開き、面を平面上につないで表した図が展開図です。',
  ],
  E12: [
    '面積と周の長さ',
    '中に入るマスと、まわりをたどる長さをくらべよう。',
    '面積は単位面積の個数で表し、周の長さは境界に沿った長さの合計で表します。',
  ],
  'el-shape-corners': [
    '頂点',
    '辺と辺がつながる、かどを見よう。',
    '多角形の隣り合う２つの辺が交わる点を頂点といいます。',
  ],
  'el-split-shape': [
    '対角線',
    'となりあわないふたつのかどをむすんでみよう。',
    '対角線は、多角形の隣り合わない２つの頂点を結ぶ線分です。',
  ],
  'el-missing-tiles': [
    '合成',
    'すきまも、かさなりもできないようにつなごう。',
    '図形をすきまや重なりなく合わせると、全体の面積は部分の面積の和になります。',
  ],
  'el-equal-sides': [
    '二等辺三角形',
    '長さが同じ辺がふたつある三角形をさがそう。',
    '二等辺三角形は２つの辺の長さが等しい三角形です。',
  ],
  'el-equal-angles': [
    '底角',
    '長さが同じふたつの辺のむかいの角を見よう。',
    '二等辺三角形の２つの底角は等しくなります。',
  ],
  'el-diameter': [
    '直径',
    'まるのまんなかをとおって、はしからはしまでむすぼう。',
    '円の直径は中心を通り円周上の２点を結ぶ線分で、その長さは半径の２倍です。',
  ],
  'el-rectangle-area': [
    '長方形の面積',
    '１だんのマスが、何だんならぶかな。',
    '長方形の面積は、縦の長さと横の長さの積です。',
  ],
  'el-parallelogram-area': [
    '平行四辺形の面積',
    'ななめの辺の長さと、まっすぐはかった高さをくらべよう。',
    '平行四辺形の面積は底辺×高さです。高さは底辺とその対辺の間の垂直な距離です。',
  ],
  'el-triangle-area': [
    '三角形の面積',
    '同じ三角形を２まいつないで、ひろさを考えよう。',
    '三角形の面積は底辺×高さ÷２です。',
  ],
  'el-trapezoid-area': [
    '台形の面積',
    '同じ台形をもうひとつ、さかさにしてつなごう。',
    '台形の面積は（上底＋下底）×高さ÷２です。',
  ],
  'el-rhombus-area': [
    'ひし形の面積',
    'ひし形のむかいあうかどを、２本の線でむすぼう。',
    'ひし形の面積は、２本の対角線の長さの積の半分です。',
  ],
  'el-corresponding-vertex': [
    '合同',
    'ぴったりかさねたとき、同じところにくるかどをさがそう。',
    '合同な図形では、対応する辺の長さと、対応する角の大きさがそれぞれ等しくなります。',
  ],
  'el-symmetry': [
    '点対称',
    'まんなかの点をおさえて半回転しよう。',
    '点対称な図形は、対称の中心のまわりに180°回転させると元の図形に重なります。',
  ],
  'el-scale-area': [
    '拡大と面積',
    'たてもよこも２倍にすると、マスはいくつ分になるかな。',
    'すべての長さを同じ倍率で拡大すると、面積はその倍率の２乗になります。',
  ],
  'el-circle-area': [
    '円の面積',
    'まるを細かく分けて、ならべかえた形を見よう。',
    '円の面積は半径×半径×円周率です。',
  ],
  'el-prism-volume': [
    '角柱の体積',
    '同じ形のだんを積みかさねて考えよう。',
    '角柱の体積は底面積×高さです。高さは２つの底面の間の垂直な距離です。',
  ],
};
const aliases: Record<string, string> = {
  'el-hidden-triangles': 'el-split-shape',
  'el-split-floor': 'el-missing-tiles',
  'el-cuboid-volume': 'el-prism-volume',
};
function entryFor(key: string, id: string, unit: string) {
  const movie = key === 'movie' ? MOVIE_BY_ID.get(id) : undefined;
  const task = movie?.taskId ?? id;
  return (
    entries[task] ??
    entries[aliases[task]] ??
    entries[movie?.unitId ?? unit] ??
    (key === 'net-atlas' ? entries.E11 : undefined)
  );
}
const pref = 'katachi-planet:terms:v1';
let standard = false;
try {
  standard = localStorage.getItem(pref) === 'standard';
} catch {
  /* Keep the session preference. */
}
export function mountLanguage(host: HTMLElement, key: string, id: string, unit: string) {
  const item = entryFor(key, id, unit);
  if (!item) return;
  host.innerHTML =
    '<details class="term-note"><summary>ことばのノート</summary><div><label>ことばをえらぶ <select><option value="easy">やさしいことば</option><option value="standard">きょうかしょのことば</option></select></label><h3></h3><p></p></div></details>';
  const select = host.querySelector('select')!;
  const draw = () => {
    select.value = standard ? 'standard' : 'easy';
    host.querySelector('h3')!.textContent = item[0];
    host.querySelector('p')!.textContent = standard ? item[2] : item[1];
  };
  select.onchange = () => {
    standard = select.value === 'standard';
    try {
      localStorage.setItem(pref, select.value);
    } catch {}
    draw();
  };
  draw();
}
