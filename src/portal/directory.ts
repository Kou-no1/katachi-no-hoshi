import { svgEscape as esc } from '../geometry/diagram';
import { SENIOR_TASKS } from '../senior/catalog';
import { MOVIES, type MovieId } from '../movies/catalog';
import { COURSES, SKILLS, TASKS, type PortalTask } from './catalog';
import { cardGrid, listMode, previewForTask, viewSwitch, type MaterialCard } from './material-cards';
import type { PreviewKind } from './card-art';
import './directory.css';

type Topic = { title: string; action: string; preview: PreviewKind; filmPreview?: MovieId };
const topic = (title: string, action: string, preview: PreviewKind, filmPreview?: MovieId): Topic => ({
  title,
  action,
  preview,
  filmPreview,
});

const topics: Record<string, Topic> = {
  P01: topic('おなじ形をさがそう', '向きがちがう形を、見本と見くらべよう。', 'congruent'),
  P04: topic('もようのつづきを作ろう', 'くり返すまとまりを見つけて、つぎにくる形をえらぼう。', 'pattern'),
  P05: topic('ピースを合わせよう', '小さな形をくみ合わせて、大きな形を作ろう。', 'split', 'square-split'),
  P08: topic('形を回してみよう', '中心を決めて、角がどこへ動くか見よう。', 'rotate'),
  P09: topic('鏡にうつしてみよう', '折り目のむこうの同じ点をさがそう。', 'mirror'),
  P10: topic('右と左を見つけよう', 'だれから見た場所かを決めて、向きをくらべよう。', 'rotate', 'right-hand'),
  P13: topic('積み木を見まわそう', '前や上から見える形をくらべよう。', 'blocks'),
  P14: topic('長さをくらべよう', 'はしをそろえて、どちらが長いか見つけよう。', 'length'),
  P17: topic('積み木をまねしよう', '場所と高さを見て、見本と同じ形を作ろう。', 'blocks'),
  E01: topic('角をたどろう', '角と辺を数えて、三角形や四角形をさがそう。', 'congruent', 'trace-corners'),
  E02: topic(
    'かくれた三角形をさがそう',
    '点と点をたどって、大きさのちがう三角形を見つけよう。',
    'split',
    'hidden-triangle',
  ),
  E03: topic('形をわけて作ろう', 'ピースをわけたり合わせたりして、形をうめよう。', 'tiles', 'square-split'),
  E07: topic('同じ辺や角をさがそう', '三角形や円を見て、同じ長さを見つけよう。', 'congruent', 'triangles'),
  E08: topic('四角形をなかま分けしよう', 'むかい合う辺や角をしらべよう。', 'perpendicular', 'quadrilaterals'),
  E09: topic('角度をはかろう', '分度器の中心を合わせて、目もりをよもう。', 'angle', 'protractor'),
  E10: topic('平行と垂直を見つけよう', '線をのばして、どこでどう交わるか見よう。', 'perpendicular'),
  E11: topic('箱を組み立てよう', '展開図を折って、むかい合う面をさがそう。', 'net'),
  E12: topic('広さをくらべよう', 'マスを数えたり、形を分けたりしよう。', 'tiles'),
  E13: topic('かさなる角をさがそう', '同じ形の頂点を一つずつ合わせよう。', 'congruent', 'correspond'),
  E14: topic('鏡の点をさがそう', '折り目や中心に目をつけて、うつる場所を決めよう。', 'mirror', 'symmetries'),
  E15: topic('形を大きくしよう', '辺を何倍かにした図で、長さと広さをくらべよう。', 'similar'),
  E16: topic(
    '広さのもとめ方を考えよう',
    '形を分けたり動かしたりして、面積をもとめよう。',
    'split',
    'parallelogram',
  ),
  E17: topic('立体の大きさをはかろう', 'ひとつの段の広さと、段の数をしらべよう。', 'blocks', 'stack-layers'),
  preschool: topic('かたちを見つけよう', '色や向きが変わった見本と、同じ形をさがそう。', 'congruent'),
  puzzle: topic(
    'ピースを合わせよう',
    '小さなピースを動かして、お手本の形を作ろう。',
    'congruent',
    'square-split',
  ),
  blocks: topic('積み木をつくろう', 'ブロックを積んで、ちがう向きからながめよう。', 'blocks'),
  transform: topic('形をうつしてみよう', '鏡にうつしたり、大きさを変えたりしよう。', 'mirror'),
  box: topic('箱を組み立てよう', 'たいらな面を折り上げて、箱の形をしらべよう。', 'net'),
  reconstruction: topic('三つの図から作ろう', '上・前・横から見た図を手がかりに積もう。', 'blocks', 'views'),
  solids: topic('立体を切ってみよう', '切る場所や向きを変えて、切り口の形を見よう。', 'section'),
  hirosa: topic('タイルをしきつめよう', '色のついたピースで、どうぶつの形をうめよう。', 'tiles'),
  'net-atlas': topic('箱になる図をさがそう', 'つながった６つの正方形を折ってたしかめよう。', 'net'),
  auxiliary: topic('線を足してみよう', '線を一本足して、かくれた形を見つけよう。', 'split'),
  compass: topic(
    'コンパスで線をかこう',
    '円弧の交わる点を使って線を引こう。',
    'perpendicular',
    'bisect-segment',
  ),
  proof: topic(
    '理由をつないでみよう',
    '同じ辺や角をそろえて、図から言えることを説明しよう。',
    'congruent',
    'prove-congruence',
  ),
  'space-lab': topic('立体をまわして見よう', '向きを変えて、奥にある辺や切り口を見よう。', 'section'),
  observatory: topic('形の向きを合わせよう', '三角形を回して、点線のお手本に重ねよう。', 'rotate'),
  'aux-1': topic('点と点を結ぼう', '角と角を結んで、できる形を調べよう。', 'split', 'choose-auxiliary'),
  'aux-2': topic(
    'かくれた形をさがそう',
    '辺をたどって、中にかくれた形を見つけよう。',
    'split',
    'hidden-triangle',
  ),
  'aux-3': topic('線で広さを分けよう', '図を分けて、面積をくらべよう。', 'split', 'aux-area'),
  'aux-4': topic(
    '高さを見つけよう',
    '底辺に垂直な線を引いて、高さと角を調べよう。',
    'perpendicular',
    'triangle-area',
  ),
  'aux-5': topic(
    '平行な線を足そう',
    '平行な線を目じるしに、同じ角をさがそう。',
    'perpendicular',
    'aux-angle',
  ),
  'aux-6': topic('同じ三角形をさがそう', '対応する辺や角にしるしをつけよう。', 'congruent', 'common-side'),
  'aux-7': topic(
    '形の比を見つけよう',
    '同じ形の三角形を見つけて、長さをくらべよう。',
    'similar',
    'parallel-similarity',
  ),
  'aux-8': topic(
    '直角を作ってみよう',
    '直角三角形を見つけて、わからない長さを考えよう。',
    'angle',
    'make-right-triangle',
  ),
  'aux-9': topic('半径を引いてみよう', '中心と円周を結んで、等しい辺や角をさがそう。', 'angle', 'use-radii'),
  'aux-10': topic('解き方を組み合わせよう', '使えそうな線を選んで、答えまでの道すじを考えよう。', 'split'),
};

export function topicFor(id: string): Topic {
  return topics[id];
}

const juniorGroups: Record<string, Topic> = {
  move: topics.P08,
  construct: topics.compass,
  space: topic(
    '立体の形を調べよう',
    '面と辺の位置や底面を見て、立体の大きさを考えよう。',
    'blocks',
    'volume',
  ),
  projection: topics.reconstruction,
  sector: topic('おうぎ形を調べよう', '円を何等分した広さか、中心角から考えよう。', 'angle'),
  shear: topic(
    '頂点を動かしてみよう',
    '高さが変わらないとき、面積はどうなるかな。',
    'split',
    'parallelogram',
  ),
  quadrilateral: topic(
    '四角形の決まりをさがそう',
    'むかい合う辺や角、対角線の関係を調べよう。',
    'perpendicular',
    'quadrilaterals',
  ),
  angles: topic('角をたどろう', '平行な線や多角形で、等しい角を見つけよう。', 'angle', 'parallel-angles'),
  triangles: topics.proof,
  ratios: topic('同じ形の比をしらべよう', '対応する辺と、長さ・面積の比をくらべよう。', 'similar'),
  circle: topic(
    '円の長さや角をしらべよう',
    '弧や半径に目をつけて、長さや角をもとめよう。',
    'angle',
    'inscribed-angle',
  ),
  distances: topic(
    '直角を使ってはかろう',
    '直角三角形の三辺から、わからない長さを見つけよう。',
    'split',
    'pythagorean',
  ),
};
const juniorKey = (id: string) => {
  if (id === 'jr-move') return 'move';
  if (/bisect|perpendicular|tangent/.test(id)) return 'construct';
  if (id === 'jr-projection') return 'projection';
  if (id === 'jr-parallelogram') return 'quadrilateral';
  if (id === 'jr-shear') return 'shear';
  if (id.startsWith('jr-sector-')) return 'sector';
  if (/prism|pyramid|sphere|revolution|line-plane|space-distance/.test(id)) return 'space';
  if (/inscribed|cyclic/.test(id)) return 'circle';
  if (/pythagor|special-right|coordinate-distance|synthesis/.test(id)) return 'distances';
  if (/similar|parallel-ratio|midsegment|area-ratio|volume-ratio/.test(id)) return 'ratios';
  if (/vertical|angles|polygon/.test(id)) return 'angles';
  return 'triangles';
};
const seniorGroups: Record<string, Topic> = {
  trig: topic(
    '角と数を結びつけよう',
    '角を動かして、三角比や波の値をしらべよう。',
    'angle',
    'hs2-unit-circle',
  ),
  triangle: topic(
    '三角形の条件を読みとろう',
    '辺と角の関係を使って、わからない量をもとめよう。',
    'angle',
    'hs1-sine-rule',
  ),
  circle: topic(
    '円の条件をしらべよう',
    '円周上の点や直線に注目して図を読みとろう。',
    'angle',
    'hsa-power-chords',
  ),
  line: topic('座標で形を表そう', '点の位置と方程式を、図の上で結びつけよう。', 'perpendicular', 'hs2-line'),
  integral: topic(
    '曲線と面積をしらべよう',
    '図の変化と式をつないで、曲線の性質を調べよう。',
    'tiles',
    'hs3-integral',
  ),
  vector: topic('矢印で考えよう', '向きと長さをもつ矢印で、移動や位置を表そう。', 'vector'),
  conic: topic('曲線をえがこう', '焦点や式から、曲線の形をしらべよう。', 'angle', 'hsc-ellipse'),
  complex: topic(
    '複素数で回してみよう',
    '点の移動や回転を、複素数で表そう。',
    'rotate',
    'hsc-complex-product',
  ),
  space: topic('空間の点をしらべよう', '見えにくい位置や距離を立体の図で考えよう。', 'section', 'hsc-space'),
};
const subjectTopics: Record<string, Topic> = {
  'j3.space': topic(
    '立体の中の長さを調べよう',
    '空間に直角三角形を見つけて、距離をもとめよう。',
    'split',
    'solid-triangle',
  ),
  'hs1.trig': topic(
    '三角形の辺をくらべよう',
    '同じ角をもつ直角三角形で、辺の比を調べよう。',
    'similar',
    'hs1-ratio',
  ),
  'hs1.circle': topic(
    '三角形を通る円をかこう',
    '三辺や角から外接円の半径をもとめよう。',
    'angle',
    'hs1-sine-rule',
  ),
  'hsa.triangle': topic(
    '三角形に線を引こう',
    '頂点や辺を結んで、交点や長さの比を調べよう。',
    'split',
    'hsa-centroid',
  ),
  'hsa.space': topic('多面体を調べよう', '面・辺・頂点の数や立体の大きさを調べよう。', 'blocks', 'volume'),
  'hs2.circle': topic(
    '円を式で表そう',
    '中心と半径を読みとり、円と直線の関係を調べよう。',
    'angle',
    'hs2-circle',
  ),
  'hs3.space': topic(
    '断面を積み重ねよう',
    '断面積の変化をもとに、立体の体積をもとめよう。',
    'section',
    'hs3-revolution',
  ),
  'hsc.trig': topic(
    '点の場所を角と距離で表そう',
    '原点からの距離と角で、平面上の位置を表そう。',
    'angle',
    'hs2-unit-circle',
  ),
};
const seniorKinds = new Map(SENIOR_TASKS.map((t) => [t.id, t.lab]));
export function seriesKey(t: PortalTask): string {
  if (t.lab === 'senior') return t.unit + '.' + seniorKinds.get(t.id);
  if (t.lab === 'junior') return t.unit + '.' + juniorKey(t.id);
  return t.unit;
}

export function seriesCard(key: string, tasks: readonly PortalTask[], href: string): MaterialCard {
  const t = tasks[0];
  const info =
    subjectTopics[key] ??
    (t.lab === 'junior'
      ? juniorGroups[juniorKey(t.id)]
      : t.lab === 'senior'
        ? seniorGroups[seniorKinds.get(t.id)!]
        : topics[t.unit]);
  const flavor = info ?? {
    title: t.title,
    action: '図に線を足して、' + t.unitTitle.replace(/^補助線 Lv\.\d+ /, '') + 'をしらべよう。',
    preview: previewForTask(t),
  };
  const related = MOVIES.filter((m) => tasks.some((task) => task.id === m.taskId));
  const film = related.find((m) => m.id === info?.filmPreview) ?? related[0];
  return {
    ...flavor,
    id: key,
    href,
    learning:
      t.lab === 'senior' || t.lab === 'junior'
        ? [...new Set(tasks.map((task) => task.unitTitle.split('・').slice(1).join('・')))]
            .slice(0, 2)
            .join('・')
        : t.unitTitle,
    grade: gradeRange(tasks.flatMap((item) => item.grades)),
    taskId: t.id,
    taskIds: tasks.map((item) => item.id),
    filmPreview:
      t.lab === 'senior' || t.lab === 'junior' ? (film?.id ?? info?.filmPreview) : info?.filmPreview,
  };
}
export function gradeRange(grades: string[]): string {
  const ordered = Object.keys(COURSES).filter((g) => grades.includes(g));
  if (ordered.length < 4) return ordered.join('・');
  return ordered[0] + '〜' + ordered[ordered.length - 1];
}

const courseTopics: Record<string, [string, string]> = {
  基礎: ['P01', 'おなじ 形を さがそう'],
  小1: ['E03', '形を あわせて つくろう'],
  小2: ['E02', '三角や 四角を さがそう'],
  小3: ['E07', '辺や 角を くらべよう'],
  小4: ['E09', '角を はかってみよう'],
  小5: ['E16', 'わけて 広さを もとめよう'],
  小6: ['E14', '対称な 形を 見つけよう'],
  中1: ['reconstruction', '立体を いろいろな向きから見よう'],
  中2: ['proof', '同じ三角形を 見つけよう'],
  中3: ['E15', '長さの比を 調べよう'],
  数学Ⅰ: ['hs1-ratio', '三角比で 高さを測ろう'],
  数学A: ['hsa-centroid', '三角形の中心を 求めよう'],
  数学Ⅱ: ['hs2-line', '直線を 式で表そう'],
  数学Ⅲ: ['hs3-integral', '曲線の下の 面積を求めよう'],
  数学C: ['hsc-add', '矢印を 足してみよう'],
  発展: ['solids', '立体を 切ってしらべよう'],
};
const skillTopics: Record<string, [string, string]> = {
  SHAPE: ['P01', '形のとくちょうを さがそう'],
  POSITION: ['P10', '場所と向きを 見つけよう'],
  ROTATE: ['P08', 'まわして 重ねよう'],
  REFLECT: ['P09', '鏡に うつしてみよう'],
  COMPOSE: ['P05', '形を わけて あわせよう'],
  MEASURE: ['E09', '長さや角度を はかろう'],
  SPACE: ['blocks', '立体を 見まわそう'],
  REASON: ['auxiliary', 'わけを 見つけよう'],
};

export const directoryGroup = () => new URLSearchParams(location.hash.split('?')[1]).get('group') ?? '';
export function directoryLink(section: string, filter = '', group = '') {
  const root = '#' + section + (filter ? '/' + encodeURIComponent(filter) : '');
  return group ? root + '?group=' + encodeURIComponent(group) : root;
}

export function curriculumIndex(
  section: string,
  filter: string,
  group: string,
  taskList: (t: PortalTask[], open?: boolean) => string,
) {
  const grade = section === 'courses';
  const map: Record<string, string> = grade ? COURSES : SKILLS;
  const title = grade ? '学年・科目' : '図形の力';
  const selected = Object.hasOwn(map, filter) ? filter : '';
  const itemsFor = (key: string) => TASKS.filter((t) => (grade ? t.grades : t.skills).includes(key));
  const filtered = itemsFor(selected);
  const controls = '<h1>' + title + '</h1>' + viewSwitch() + (grade && !selected ? '<p><a class="button" data-curriculum-map-link href="#routes">図形の学習星図を見る →</a></p>' : '');
  const chips =
    '<nav class="portal-chips" aria-label="' +
    title +
    '">' +
    Object.entries(map)
      .map(
        ([key, label]) =>
          '<a href="' +
          directoryLink(section, key) +
          '" ' +
          (selected === key ? 'aria-current="page"' : '') +
          '>' +
          esc(grade ? key : label) +
          '</a>',
      )
      .join('') +
    '</nav>';
  const films =
    grade && MOVIES.some((m) => m.grade === selected)
      ? '<a class="portal-item" href="' +
        directoryLink('lessons', selected) +
        '">この学年・科目の動画をえらぶ　→</a>'
      : '';
  if (listMode() && !group)
    return (
      controls +
      chips +
      films +
      (selected
        ? '<h2>' + esc(map[selected]) + '</h2>' + taskList(filtered)
        : '<p>学年・科目や力をえらぼう。</p>')
    );

  if (!selected) {
    const cards: MaterialCard[] = Object.entries(grade ? courseTopics : skillTopics).flatMap(
      ([key, [sample, name]]) => {
        const items = itemsFor(key);
        if (!items.length) return [];
        const first = items.find((t) => t.id === sample || t.unit === sample) ?? items[0];
        const look =
          topics[sample] ??
          seriesCard(
            seriesKey(first),
            items.filter((t) => seriesKey(t) === seriesKey(first)),
            directoryLink(section, key),
          );
        const sampleFilm = MOVIES.find((m) => m.id === sample)?.id;
        return [
          {
            ...look,
            id: section + '-' + key,
            href: directoryLink(section, key),
            title: name,
            action: look.action,
            learning: key === '発展' ? '断面・立体の復元' : map[key],
            grade: grade ? key : gradeRange(items.flatMap((t) => t.grades)),
            taskId: first.id,
            taskIds: items.map((t) => t.id),
            filmPreview: sampleFilm ?? look.filmPreview,
          },
        ];
      },
    );
    return controls + cardGrid(cards);
  }
  const grouped = new Map<string, PortalTask[]>();
  for (const t of filtered) {
    const key = seriesKey(t);
    const items = grouped.get(key);
    if (items) items.push(t);
    else grouped.set(key, [t]);
  }
  const back =
    '<a class="button" href="' +
    directoryLink(section, group ? selected : '') +
    '">← ' +
    (group ? '教材を選び直す' : title + 'を選び直す') +
    '</a>';
  const selectedItems = grouped.get(group);
  if (selectedItems) {
    const card = seriesCard(group, selectedItems, directoryLink(section, selected, group));
    return (
      '<h1>' +
      title +
      '</h1>' +
      back +
      '<h2>' +
      esc(grade ? selected : map[selected]) +
      '　' +
      esc(card.title) +
      '</h2>' +
      taskList(selectedItems, true)
    );
  }
  return (
    controls +
    back +
    '<h2>' +
    esc(grade ? selected + 'の教材' : map[selected]) +
    '</h2>' +
    cardGrid(
      [...grouped].map(([key, items]) => seriesCard(key, items, directoryLink(section, selected, key))),
    ) +
    films
  );
}
