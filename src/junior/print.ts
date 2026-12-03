import { svgEscape as esc } from '../geometry/diagram';
import { juniorQuestion } from './model';
import { DIFFICULTIES, type JuniorTask } from './catalog';
import { drawFigure, figure } from './figures';
const construction: Record<string, [string, string]> = {
  'jr-bisector': [
    '線分ABの垂直二等分線を作図し、用いた円弧を残そう。',
    'A、Bそれぞれを中心に、ABの半分より大きい同じ半径の円弧をかき、二つの交点を結ぶ。どちらの交点も A、B から等距離にある。',
  ],
  'jr-bisect-angle': [
    '角AOBの二等分線を作図し、用いた円弧を残そう。',
    'Oを中心とする円弧がOA、OBと交わる点をとる。その2点を中心に等しい半径で内側に円弧をかき、その交点（O以外）と O を結ぶ。',
  ],
  'jr-perpendicular': [
    '直線ABの外の点Pから、直線ABへの垂線を作図しよう。',
    'Pを中心とする円弧で直線に2交点をとる。2交点から等しい半径の円弧をかき、P以外の交点とPを結ぶ。',
  ],
  'jr-tangent': [
    '円O上の点Tでの接線を、円弧を残して作図しよう。',
    'OT を延長し、Tの両側にTから等距離の点をとる。その二点を中心に同じ半径で円弧をかき、交点を結ぶ。接線はOTに垂直。',
  ],
};
export const COMPASS_IDS = new Set(Object.keys(construction));
export const PROOF_IDS = new Set([
  'jr-proof',
  'jr-congruence',
  'jr-right-congruence',
  'jr-similarity-criteria',
  'jr-cyclic',
]);
function workFigure(id: string) {
  if (id === 'jr-bisect-angle') return figure('角AOB', { A: [4, 0], O: [0, 0], B: [2, 3] }, ['AOB']);
  if (id === 'jr-tangent') {
    const f = juniorQuestion(id, 0).figure;
    f.outline = [];
    f.guides = [];
    f.labels = 'OT';
    return f;
  }
  if (id === 'jr-perpendicular')
    return figure('直線ABと点P', { A: [-4, 0], B: [4, 0], P: [1, 2] }, ['AB']);
  return figure('線分AB', { A: [-2, 0], B: [2, 0] }, ['AB']);
}
const proofStatement =
  '平行四辺形ABCDでACを結ぶ。△ABC と △CDA が合同である理由を、平行線と辺ACを使って説明しよう。';
const proofSolution =
  'AB∥CD の錯角から ∠BAC=∠DCA。BC∥DA の錯角から ∠BCA=∠DAC。AC は共通。1組の辺とその両端の角がそれぞれ等しいので △ABC≡△CDA。別解は、平行四辺形の対辺が等しいという既習の性質を使い、2組の対辺と共通辺から3組の辺の条件で示す。';
export function juniorPaper(t: JuniorTask, seed: number, answers: boolean) {
  const seeds = [seed, seed % 2 ? seed - 1 : seed + 1];
  let activities = seeds
    .map((s, i) => {
      const p = juniorQuestion(t.id, s);
      return (
        '<section class="jr-print-task"><h3>' +
        String(i + 1) +
        '　' +
        esc(p.ask) +
        '</h3><p>' +
        esc(p.given) +
        '</p>' +
        drawFigure(p.figure, answers ? 2 : 0) +
        (answers
          ? '<p><b>' + esc(p.answer + ' ' + p.unit) + '</b>　' + esc(p.reasoning) + '</p>'
          : (p.choices ? '<p>' + p.choices.map(esc).join('　／　') + '</p>' : '') +
            '<div class="jr-write">答えと理由</div>') +
        '</section>'
      );
    })
    .join('');
  if (construction[t.id]) {
    const [ask, solution] = construction[t.id];
    activities +=
      '<section class="jr-print-task"><h3>作図</h3><p>' +
      ask +
      '</p>' +
      drawFigure(workFigure(t.id)) +
      (answers ? '<p>' + solution + '</p>' : '<div class="jr-write">作図した理由</div>') +
      '</section>';
  }
  if (PROOF_IDS.has(t.id)) {
    const p = juniorQuestion('jr-proof', 0);
    activities +=
      '<section class="jr-print-task"><h3>証明の穴埋め・記述</h3><p>' +
      proofStatement +
      '</p>' +
      drawFigure(p.figure) +
      '<p>∠BAC=（　　　　）、∠BCA=（　　　　）。共通な辺は（　　　　）。</p>' +
      (answers ? '<p>' + proofSolution + '</p>' : '<div class="jr-write">使った根拠と結論</div>') +
      '</section>';
  }
  return (
    '<article class="jr-paper"><h2>' +
    esc(t.grade + '　' + t.title) +
    '　' +
    (answers ? '解答と理由' : '問題用紙') +
    '</h2><p>' +
    DIFFICULTIES[Math.floor(seed / 2)] +
    '　なまえ　　　　　　　　　</p>' +
    activities +
    '</article>'
  );
}
