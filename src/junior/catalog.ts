type Grade = '中1' | '中2' | '中3';
export const DIFFICULTIES = ['基本', '標準', '応用', '初見確認'] as const;
export interface JuniorTask {
  id: string;
  title: string;
  grade: Grade;
  topic: string;
  version: 1;
  variantCount: 8;
  prerequisiteIds: string[];
}
const groups: [Grade, string[][]][] = [
  [
    '中1',
    [
      ['move', '点を移して座標を求める', '平面図形の移動', 'el-symmetry'],
      ['bisector', '垂直二等分線上の点', '垂直二等分線', 'el-equal-sides'],
      ['bisect-angle', '角を二等分する道すじ', '角の二等分線', 'el-equal-angles'],
      ['perpendicular', '点から直線までの距離', '垂線の作図', 'el-parallelogram-area'],
      ['tangent', '接点に半径を引く', '円の接線', 'el-diameter'],
      ['sector-arc', 'おうぎ形の弧を測る', 'おうぎ形の弧', 'el-diameter'],
      ['sector-area', 'おうぎ形の面積と中心角', 'おうぎ形の面積', 'el-circle-area'],
      ['line-plane', '立体で交わる線と面', '直線と平面の位置関係', 'el-cuboid-volume'],
      ['projection', '立体を正面・上から見る', '投影図', 'el-cuboid-volume'],
      ['prism', '柱体の底面から考える', '柱体の表面積・体積', 'el-prism-volume'],
      ['pyramid', '錐体の高さと斜高', '錐体の表面積・体積', 'jr-prism'],
      ['sphere', '球の半径と大きさ', '球の表面積・体積', 'el-circle-area'],
      ['revolution', '回転の軸とできる立体', '回転体', 'jr-prism'],
    ],
  ],
  [
    '中2',
    [
      ['vertical', '交点の向かいの角', '対頂角', 'el-equal-angles'],
      ['corresponding-angles', 'ふたつの交点で角を追う', '同位角・錯角', 'jr-vertical'],
      ['parallel-angles', '平行を確かめる角', '平行線と角', 'jr-corresponding-angles'],
      ['triangle-angles', '外角から内角に戻る', '三角形の内角・外角', 'jr-vertical'],
      ['polygon', '多角形を三角形に分ける', '多角形の内角・外角', 'jr-triangle-angles'],
      ['correspondence', '裏返した三角形の対応', '対応する辺・角', 'el-corresponding-vertex'],
      ['congruence', '合同を決める三つの条件', '三角形の合同条件', 'jr-correspondence'],
      ['isosceles', '二等辺三角形の底角', '二等辺三角形の性質', 'el-equal-sides'],
      ['isosceles-converse', '角から等しい辺を見つける', '二等辺三角形の成立条件', 'jr-isosceles'],
      ['right-congruence', '直角三角形の合同を見抜く', '直角三角形の合同条件', 'jr-congruence'],
      ['parallelogram', '四角形の対辺と対角線', '平行四辺形の性質と成立条件', 'jr-correspondence'],
      ['proof', '対角線と合同の根拠', '合同を利用した証明', 'jr-congruence'],
      ['shear', '平行線の間で広さを保つ', '平行線と等積変形', 'el-triangle-area'],
    ],
  ],
  [
    '中3',
    [
      ['similar', '対応する辺の倍率', '相似な図形', 'jr-correspondence'],
      ['similarity-criteria', '相似を決める条件', '三角形の相似条件', 'jr-congruence'],
      ['parallel-ratio', '平行線で分けた線分の比', '平行線と線分の比', 'jr-similar'],
      ['midsegment', 'ふたつの中点を結ぶ', '中点連結定理', 'jr-parallel-ratio'],
      ['area-ratio', '辺の比から面積の比へ', '相似比と面積比', 'jr-similar'],
      ['volume-ratio', '辺の比から体積の比へ', '相似比と体積比', 'jr-area-ratio'],
      ['inscribed', '同じ弧を見る角', '円周角の定理', 'jr-triangle-angles'],
      ['cyclic', '四点が同じ円にのる条件', '円周角の定理の逆', 'jr-inscribed'],
      ['pythagoras', '三平方で未知の辺を求める', '三平方の定理', 'jr-triangle-angles'],
      ['pythagoras-converse', '三辺から直角を判定する', '三平方の定理の逆', 'jr-pythagoras'],
      ['special-right', '特別な直角三角形の辺', '特別な直角三角形', 'jr-pythagoras'],
      ['coordinate-distance', '座標の差から距離を求める', '座標平面上の距離', 'jr-pythagoras'],
      ['space-distance', '直方体の内部の距離', '立体図形内の距離', 'jr-pythagoras'],
      [
        'synthesis',
        '直径・相似・三平方をつなぐ',
        '図形の総合問題',
        'jr-pythagoras',
        'jr-inscribed',
        'jr-similar',
      ],
    ],
  ],
];
export const JUNIOR_TASKS: JuniorTask[] = groups.flatMap(([grade, rows]) =>
  rows.map(([key, title, topic, ...prerequisiteIds]) => ({
    id: 'jr-' + key,
    title,
    topic,
    grade,
    version: 1 as const,
    variantCount: 8 as const,
    prerequisiteIds,
  }))
);
export function juniorSeed(seed: number): number {
  return Number.isSafeInteger(seed) ? ((seed % 8) + 8) % 8 : 0;
}
export function juniorHref(id: string, seed = 0, check = true) {
  return (
    '#task/' + encodeURIComponent(id) + '?seed=' + juniorSeed(seed) + (check ? '&view=check' : '')
  );
}
