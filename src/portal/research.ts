import { AUX_TASKS } from '../auxiliary/catalog';
import { JUNIOR_TASKS } from '../junior/catalog';
import { MOVIES } from '../movies/catalog';
import { movieCards } from './movies';
import { auxiliaryCards, workshopCards } from './workshop-directory';
import { listMode, viewSwitch } from './material-cards';
import { svgEscape } from '../geometry/diagram';
export const COMPASS_IDS = ['jr-bisector', 'jr-bisect-angle', 'jr-perpendicular', 'jr-tangent'];
export const PROOF_IDS = [
  'jr-proof',
  'jr-congruence',
  'jr-right-congruence',
  'jr-similarity-criteria',
  'jr-cyclic',
];
export const researchLinks =
  '<nav class="research-links" aria-label="図形の研究室"><a href="#auxiliary">補助線研究室</a><a href="#compass">作図工房</a><a href="#proof">証明トレーニング</a><a href="#space-lab">立体の観測台</a></nav>';
export function researchIndex(key: string) {
  if (key === 'auxiliary') {
    return (
      '<h1>補助線研究室</h1><p>どの線を足すと、知りたい長さや角が見つかるかな。</p>' +
      viewSwitch() +
      (listMode()
        ? Array.from({ length: 10 }, (_, i) => {
            const items = AUX_TASKS.filter((t) => t.level === i + 1);
            return (
              '<details class="portal-list" ' +
              (i === 0 ? 'open' : '') +
              '><summary>Lv.' +
              (i + 1) +
              '　' +
              items[0].topic +
              '</summary>' +
              items
                .map((t) => '<a class="portal-item" href="#task/' + t.id + '">' + t.title + '　→</a>')
                .join('') +
              '</details>'
            );
          }).join('')
        : auxiliaryCards())
    );
  }
  const proof = key === 'proof',
    ids = proof ? PROOF_IDS : COMPASS_IDS;
  return (
    '<h1>' +
    (proof ? '証明トレーニング' : '作図工房') +
    '</h1><p>' +
    (proof
      ? '図の条件を拾い、根拠をつないで結論を確かめよう。'
      : 'コンパスで円弧を描き、交点を定規で結ぼう。') +
    '</p>' +
    viewSwitch() +
    (listMode()
      ? ids
          .map((id) => {
            const item = JUNIOR_TASKS.find((t) => t.id === id)!;
            return (
              '<a class="portal-item" href="#' +
              key +
              '/' +
              id +
              '?seed=0">' +
              svgEscape(item.title) +
              '　→</a>'
            );
          })
          .join('')
      : workshopCards(key, ids))
  );
}
export function researchUnit(
  id: string,
  tasks: { id: string; title: string; unit: string; unitTitle: string }[],
) {
  const list = tasks.filter((t) => t.unit === id);
  return (
    '<h1>' +
    (id.startsWith('aux-') ? list[0]?.unitTitle : '中' + id.slice(1) + 'の図形') +
    '</h1>' +
    list
      .map((t) => '<a class="portal-item" href="#task/' + t.id + '">' + svgEscape(t.title) + '　→</a>')
      .join('') +
    movieCards(MOVIES.filter((m) => m.unitId === id))
  );
}
