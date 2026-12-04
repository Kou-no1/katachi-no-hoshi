import { svgEscape as esc } from '../geometry/diagram';
import { portalProgress } from '../progress';
import { earnedStamps } from '../progress/evidence';
import type { PortalTask } from './catalog';
import type { PreviewKind } from './card-art';
import type { MovieId } from '../movies/catalog';
import { OBSERVATORY_ID } from './observatory';
import './material-cards.css';

export type { PreviewKind } from './card-art';
export interface MaterialCard {
  id: string;
  title: string;
  action: string;
  learning: string;
  grade: string;
  href: string;
  preview: PreviewKind;
  taskId: string;
  taskIds?: string[];
  studio?: string;
  filmPreview?: MovieId;
}

function lesson(
  preview: PreviewKind,
  title: string,
  action: string,
  learning: string,
  grade: string,
  taskId: string,
  studio?: string,
  href = '#task/' + taskId
): MaterialCard {
  return { id: preview, preview, title, action, learning, grade, taskId, studio, href };
}

export const HOME_CARDS: MaterialCard[] = [
  lesson(
    'rotate',
    'かたちを回そう',
    'お手本と同じ向きに回すよ。',
    '回転',
    '小1から',
    OBSERVATORY_ID,
    '星図の観測台',
    '#observatory'
  ),
  lesson(
    'tiles',
    'タイルでうめよう',
    'ピースをならべて、ことりを作るよ。',
    '広さ',
    '小1から',
    'hirosa-kotori',
    'ひろさのたね'
  ),
  lesson('angle', '角度をはかろう', '分度器の目もりを読もう。', '角度', '小4から', 'lesson-E09-01'),
  lesson(
    'net',
    '箱を組み立てよう',
    '紙をおって、むかい合う面を見つけよう。',
    '展開図',
    '小4から',
    'box-1',
    'はこづくり研究所'
  ),
  lesson(
    'mirror',
    '鏡にうつそう',
    'おり目のむこうに同じ形を作ろう。',
    '線対称',
    '小6から',
    'transform-symmetry-corner',
    'かたちの変身'
  ),
  lesson(
    'blocks',
    '積み木を作ろう',
    '見本を見ながらブロックをつもう。',
    '立体の見方',
    '小2から',
    'blocks-build-little-house',
    'ブロック建築'
  ),
  lesson(
    'perpendicular',
    '線の向きをくらべよう',
    '同じ向きの線や、直角をさがそう。',
    '平行と垂直',
    '小4から',
    'lesson-E10-01'
  ),
  lesson(
    'congruent',
    '同じ三角形をさがそう',
    'どの辺と角がそろうか調べよう。',
    '合同',
    '中2から',
    'jr-congruence'
  ),
  lesson(
    'similar',
    '三角形を大きくしよう',
    '形をたもって辺をのばそう。',
    '拡大と縮小',
    '小6から',
    'transform-scale-triangle',
    'かたちの変身'
  ),
  lesson(
    'split',
    '線を引いて分けよう',
    '一本の線で、かくれた形を見つけよう。',
    '図形の分割',
    '小4から',
    'aux-01-01',
    '補助線研究室'
  ),
  lesson(
    'section',
    '立体を切ってみよう',
    '切り口がどんな形か予想しよう。',
    '断面',
    '中1から',
    'solids-section-triangle',
    'くるくる・切ってみる'
  ),
  lesson(
    'vector',
    '矢印をつなごう',
    '二つの移動を一本の矢印で表そう。',
    'ベクトルの合成',
    '数学C',
    'hsc-add'
  ),
];

export function previewForTask(t: PortalTask): PreviewKind {
  const key = t.id + ' ' + t.unitTitle + ' ' + t.title;
  if (/ベクトル|hsc-(add|dot|space|subtract)/.test(key)) return 'vector';
  if (/断面|切断|section|回転体/.test(key)) return 'section';
  if (/展開図|box-|はこづくり|E11/.test(key)) return 'net';
  if (/鏡|対称|反転|symmetry|reflect|P09/.test(key)) return 'mirror';
  if (/合同|対応|congruen/.test(key)) return 'congruent';
  if (/相似|拡大|縮小|倍率|similar|scale/.test(key)) return 'similar';
  if (/平行|垂直|直交|perpendicular|parallel|E10/.test(key)) return 'perpendicular';
  if (/角度|分度器|二等分|三角比|angle|E09/.test(key)) return 'angle';
  if (/積み木|立体|空間|投影|体積|blocks|reconstruction|P13/.test(key)) return 'blocks';
  if (/補助線|分割|分解|対角線|aux-|split|hidden|証明/.test(key)) return 'split';
  if (/広さ|面積|タイル|面を|床|合成|hirosa|tiles|area|E12/.test(key)) return 'tiles';
  if (t.skills.includes('SPACE')) return 'blocks';
  if (t.skills.includes('COMPOSE')) return 'split';
  return 'rotate';
}

const viewKey = 'katachi-planet:material-view:v1';
const motionKey = 'katachi-planet:card-motion:v1';
function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
let currentView = read(viewKey) === 'list' ? 'list' : 'cards';
let paused = read(motionKey) === 'paused';
function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Keep the preference for this visit. */
  }
}
export const listMode = () => currentView === 'list';
export function setCardView(view: 'list' | 'cards') {
  currentView = view;
  save(viewKey, view);
}
export function viewSwitch() {
  const button = (mode: 'list' | 'cards', name: string) =>
    '<button type="button" data-card-view="' +
    mode +
    '" aria-pressed="' +
    (currentView === mode) +
    '">' +
    name +
    '</button>';
  return (
    '<div class="material-views" role="group" aria-label="教材の表示">' +
    button('cards', '絵でえらぶ') +
    button('list', '一覧でみる') +
    '</div>'
  );
}
export const motionPaused = () => paused;
export function setMotionPaused(value: boolean) {
  paused = value;
  save(motionKey, value ? 'paused' : 'play');
  window.dispatchEvent(new Event('card-motion-change'));
}

const stampShapes = [
  '<circle cx="9" cy="9" r="2.4" fill="none" stroke-dasharray="2 1"/>',
  '<circle cx="9" cy="9" r="2.4" fill="currentColor"/>',
  '<path d="m3 13 12-9"/><circle cx="3" cy="13" r="1.5"/><circle cx="15" cy="4" r="1.5"/>',
  '<path d="m2 14 6-11 8 10Z"/><circle cx="2" cy="14" r="1.3"/><circle cx="8" cy="3" r="1.3"/><circle cx="16" cy="13" r="1.3"/>',
];
export function cardGrid(cards: readonly MaterialCard[], opts: { id?: string } = {}): string {
  const stamps = earnedStamps(portalProgress.history());
  return (
    '<div class="material-grid"' +
    (opts.id ? ' id="' + esc(opts.id) + '"' : '') +
    '>' +
    cards
      .map((c) => {
        const series = c.taskIds?.length ? [...new Set(c.taskIds)] : undefined;
        const level = stamps.get(c.taskId) ?? 0;
        const number = series
          ? series.filter((id) => stamps.has(id)).length + '/' + series.length
          : level + '/3';
        const isMovie = c.href.startsWith('#movie/') || c.href.startsWith('#lessons');
        const caption = series ? (isMovie ? 'おだい' : 'できた') : isMovie ? 'おだい' : 'スタンプ';
        const label =
          (series ? 'できたおだい' : 'れんしゅうスタンプ') +
          ' ' +
          number +
          (isMovie ? '（動画に出てくるおだい）' : '');
        const badge =
          '<span class="material-stamp" ' +
          (series ? 'data-series-progress="' + number : 'data-stamp-level="' + level) +
          '" role="img" aria-label="' +
          esc(label) +
          '" title="' +
          esc(label) +
          '"><span aria-hidden="true">' +
          caption +
          '</span>' +
          (series
            ? ''
            : '<svg aria-hidden="true" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6">' +
              stampShapes[level] +
              '</svg>') +
          '<span aria-hidden="true">' +
          number +
          '</span></span>';
        const source = c.filmPreview
          ? 'movie-thumbs/' + c.filmPreview + '.png'
          : 'card-previews/' + c.preview + '.svg';
        return (
          '<a class="material-card" href="' +
          esc(c.href) +
          '" data-material="' +
          esc(c.id) +
          '" data-preview="' +
          esc(c.preview) +
          '" data-task="' +
          esc(c.taskId) +
          '"' +
          (c.filmPreview ? ' data-film-preview="' + esc(c.filmPreview) + '"' : '') +
          '>' +
          '<span class="material-figure"><span class="material-art" aria-hidden="true" data-no-ruby><img loading="lazy" decoding="async" width="240" height="154" alt="" src="' +
          import.meta.env.BASE_URL +
          source +
          '"><span class="material-frame"></span></span>' +
          '<span class="material-grade">' +
          esc(c.grade) +
          '</span>' +
          badge +
          '</span>' +
          '<span class="material-copy"><strong>' +
          esc(c.title) +
          '</strong><span class="material-action">' +
          esc(c.action) +
          '</span><span class="material-facts"><span>' +
          esc(c.learning) +
          '</span>' +
          (c.studio ? '<small>' + esc(c.studio) + '</small>' : '') +
          '</span></span></a>'
        );
      })
      .join('') +
    '</div>'
  );
}
