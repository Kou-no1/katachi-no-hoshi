import { svgEscape as esc } from '../geometry/diagram';
import { MOVIES, type Movie, type MovieId } from '../movies/catalog';
import { cardGrid, listMode, previewForTask, viewSwitch, type MaterialCard } from './material-cards';
import { COURSES, TASK_BY_ID } from './catalog';
import { directoryGroup, directoryLink, gradeRange } from './directory';

type FilmShelf = {
  key: string;
  title: string;
  action: string;
  learning: string;
  representative: MovieId;
  ids: MovieId[];
};
// A film keeps its canonical player and its own exercise. A shelf only changes how a reader finds it.
const shelves: FilmShelf[] = [
  {
    key: 'move',
    title: '形の向きを変えて見よう',
    action: '回したり折ったりすると、点はどこへ動くかな。',
    learning: '向き・回転・対称',
    representative: 'turn',
    ids: ['right-hand', 'turn', 'flip', 'symmetries', 'diagonal-fold'],
  },
  {
    key: 'classify',
    title: '同じ辺や角をさがそう',
    action: '辺や角のしるしを見て、形のなかまをさがそう。',
    learning: '三角形・四角形・円',
    representative: 'triangles',
    ids: ['triangles', 'radius', 'quadrilaterals', 'trace-corners', 'base-angles', 'hidden-triangle'],
  },
  {
    key: 'angles',
    title: '角をはかって線を引こう',
    action: '辺の向きや交わるところに注目しよう。',
    learning: '角度・平行・垂直・作図',
    representative: 'protractor',
    ids: [
      'protractor',
      'lines',
      'bisect-segment',
      'bisect-angle',
      'parallel-angles',
      'exterior-angle',
      'inscribed-angle',
    ],
  },
  {
    key: 'areas',
    title: '分けて広さを見つけよう',
    action: '形を分けてならべ直し、マスの数をくらべよう。',
    learning: '面積と周の長さ',
    representative: 'parallelogram',
    ids: [
      'area-perimeter',
      'rectangle',
      'parallelogram',
      'triangle-area',
      'trapezoid-rhombus',
      'circle-area',
      'square-split',
      'tile-gap',
      'split-floor',
      'rhombus-diagonals',
    ],
  },
  {
    key: 'solids',
    title: '立体の中をのぞこう',
    action: '見る向きを変えたり、面をひらいたりしよう。',
    learning: '投影・展開図・体積',
    representative: 'cube-net',
    ids: ['views', 'cube-net', 'volume', 'stack-layers', 'hidden-block', 'solid-triangle'],
  },
  {
    key: 'comparison',
    title: '三角形をかさねよう',
    action: '同じ形の辺や角を対応させ、長さをくらべよう。',
    learning: '合同・相似・辺の比',
    representative: 'correspond',
    ids: [
      'correspond',
      'scale',
      'congruence-rules',
      'prove-congruence',
      'similar-triangles',
      'pythagorean',
      'overlapping-triangles',
      'parallel-similarity',
      'use-midpoints',
    ],
  },
  {
    key: 'auxiliary',
    title: '線を足して見つけよう',
    action: '線を一本つけ足すと、どんな形が現れるかな。',
    learning: '補助線の使い方',
    representative: 'choose-auxiliary',
    ids: [
      'choose-auxiliary',
      'aux-area',
      'aux-angle',
      'common-side',
      'make-isosceles',
      'use-radii',
      'make-right-triangle',
    ],
  },
  {
    key: 'triangle',
    title: '三角形と円の関係を調べよう',
    action: '辺・角・交点に注目し、図から式を組み立てよう。',
    learning: '三角比・三角形と円の性質',
    representative: 'hs1-ratio',
    ids: [
      'hs1-ratio',
      'hs1-sine-rule',
      'hs1-cosine-rule',
      'hs1-area',
      'hsa-centroid',
      'hsa-ceva',
      'hsa-menelaus',
      'hsa-power-chords',
      'hsa-tangent-chord',
    ],
  },
  {
    key: 'graph',
    title: '式から図をえがこう',
    action: '点を動かして、式やグラフの変化をたどろう。',
    learning: '座標・関数・二次曲線',
    representative: 'hs2-line',
    ids: [
      'hs2-unit-circle',
      'hs2-line',
      'hs2-circle',
      'hs2-locus',
      'hs2-region',
      'hs2-graph',
      'hsc-ellipse',
      'hsc-parabola',
      'hsc-hyperbola',
    ],
  },
  {
    key: 'integral',
    title: '曲線の変化を測ろう',
    action: '傾きや細かい分割から、面積と体積を考えよう。',
    learning: '接線・微分・積分',
    representative: 'hs3-integral',
    ids: ['hs3-tangent', 'hs3-integral', 'hs3-revolution'],
  },
  {
    key: 'vectors',
    title: '矢印で移動を表そう',
    action: '矢印をつないだり回したりして、移動をよみとろう。',
    learning: 'ベクトル・複素数平面',
    representative: 'hsc-add',
    ids: ['hsc-add', 'hsc-dot', 'hsc-space', 'hsc-complex-product'],
  },
];

export function compactMovieList(movies: readonly Movie[]) {
  if (!movies.length) return '';
  return (
    '<div class="movie-rows">' +
    movies
      .map(
        (m) =>
          '<a class="movie-card movie-row" href="#movie/' +
          m.id +
          '"><span class="movie-poster"><img loading="lazy" decoding="async" width="80" height="60" alt="" src="' +
          import.meta.env.BASE_URL +
          'movie-thumbs/' +
          m.id +
          '.png"></span><span class="movie-card-copy"><strong>' +
          esc(m.title) +
          '</strong><small>' +
          esc(m.grade) +
          '　' +
          m.duration +
          '秒</small></span><span class="movie-open">動画を見る</span></a>',
      )
      .join('') +
    '</div>'
  );
}

export function movieDirectory(grade: string) {
  const grades = Object.keys(COURSES).filter((g) => MOVIES.some((m) => m.grade === g));
  const filter = grades.includes(grade) ? grade : '';
  const group = directoryGroup();
  const films = MOVIES.filter((m) => !filter || m.grade === filter);
  const heading = '<h1>動く図形図鑑</h1>';
  const gradeLinks =
    '<nav class="portal-chips" aria-label="動画の学年・科目">' +
    ['', ...grades]
      .map(
        (g) =>
          '<a href="' +
          directoryLink('lessons', g) +
          '" ' +
          (g === filter ? 'aria-current="page"' : '') +
          '>' +
          esc(g || 'すべて') +
          '</a>',
      )
      .join('') +
    '</nav>';
  const groups = shelves
    .map((shelf) => ({ shelf, items: films.filter((m) => shelf.ids.includes(m.id)) }))
    .filter((x) => x.items.length);
  const selected = groups.find((x) => x.shelf.key === group);
  if (selected)
    return (
      heading +
      '<a class="button" href="' +
      directoryLink('lessons', filter) +
      '">← 動画を選び直す</a><h2>' +
      esc(selected.shelf.title) +
      '</h2>' +
      compactMovieList(selected.items)
    );
  if (listMode()) return heading + viewSwitch() + gradeLinks + compactMovieList(films);
  const cards: MaterialCard[] = groups.map(({ shelf, items }) => {
    const first = items.find((m) => m.id === shelf.representative) ?? items[0];
    return {
      id: 'films-' + shelf.key,
      href: directoryLink('lessons', filter, shelf.key),
      title: shelf.title,
      action: shelf.action,
      learning: shelf.learning,
      grade: gradeRange(items.map((m) => m.grade)),
      studio: '動画 ' + items.length + '本',
      taskId: first.taskId,
      taskIds: items.map((m) => m.taskId),
      preview: previewForTask(TASK_BY_ID.get(first.taskId)!),
      filmPreview: first.id,
    };
  });
  const gradeFilter =
    '<details class="portal-list directory-filter"><summary>' +
    (filter ? '学年・科目　' + esc(filter) : '学年・科目をしぼる') +
    '</summary>' +
    gradeLinks +
    '</details>';
  return heading + viewSwitch() + gradeFilter + cardGrid(cards);
}
