import { LEARNING_LABS } from '../curriculum';
import { AUX_TASKS } from '../auxiliary/catalog';
import { TASK_BY_ID, TASKS } from './catalog';
import { cardGrid, previewForTask, type MaterialCard } from './material-cards';
import { gradeRange, topicFor } from './directory';
import type { MovieId } from '../movies/catalog';

export function auxiliaryCards() {
  const levels = new Set(AUX_TASKS.map((t) => t.level));
  return cardGrid(
    [...levels].map((level) => {
      const items = AUX_TASKS.filter((t) => t.level === level);
      const id = 'aux-' + level;
      return {
        ...topicFor(id),
        id,
        learning: items[0].topic,
        grade: items[0].grade,
        studio: '補助線研究室 Lv.' + level,
        href: '#unit/' + id,
        taskId: items[0].id,
        taskIds: items.map((t) => t.id),
      };
    }),
  );
}

const constructTitles: Record<string, [string, string, MovieId?]> = {
  'jr-bisector': ['線分の真ん中を見つけよう', '両端から同じ半径の円弧をかこう。', 'bisect-segment'],
  'jr-bisect-angle': ['角を半分に分けよう', 'コンパスで印をつけて、角の二等分線を引こう。', 'bisect-angle'],
  'jr-perpendicular': ['まっすぐな垂線を引こう', '円弧の交点を使って、直角に交わる線を作ろう。'],
  'jr-tangent': ['円に接する線を引こう', '接点へ半径を引き、そこに垂直な線を作ろう。'],
};
const proofTitles: Record<string, [string, string, MovieId?]> = {
  'jr-proof': ['対角線から合同を示そう', '二つの三角形で、同じ辺や角をさがそう。', 'prove-congruence'],
  'jr-congruence': [
    '合同の条件をつなごう',
    'わかっている辺や角から、使える条件を選ぼう。',
    'congruence-rules',
  ],
  'jr-right-congruence': ['直角三角形をくらべよう', '斜辺と辺や角に目をつけて、合同を示そう。'],
  'jr-similarity-criteria': [
    '同じ形であるわけを示そう',
    '対応する角や辺の比から、相似を説明しよう。',
    'similar-triangles',
  ],
  'jr-cyclic': [
    '四つの点が円にのるわけを示そう',
    '同じ弦を見る角を手がかりに理由をつなごう。',
    'inscribed-angle',
  ],
};

export function workshopCards(key: string, ids: readonly string[]) {
  const definitions = key === 'proof' ? proofTitles : constructTitles;
  return cardGrid(
    ids.map((id) => {
      const item = TASK_BY_ID.get(id)!;
      const [title, action, filmPreview] = definitions[id];
      return {
        id: key + '-' + id,
        title,
        action,
        learning: item.unitTitle.split('・').slice(1).join('・'),
        grade: item.grades[0],
        href: '#' + key + '/' + id + '?seed=0',
        preview: key === 'compass' ? 'perpendicular' : previewForTask(item),
        taskId: id,
        filmPreview,
      };
    }),
  );
}
export function freeLabCards() {
  const classic: MaterialCard[] = LEARNING_LABS.map((lab) => {
    const items = TASKS.filter((t) => t.lab === lab.id);
    return {
      ...topicFor(lab.id),
      id: 'lab-' + lab.id,
      href: '#' + lab.id,
      learning: lab.caption,
      grade: gradeRange(items.flatMap((t) => t.grades)),
      studio: lab.name,
      taskId: items[0].id,
      taskIds: items.map((t) => t.id),
    };
  });
  const others: [string, string, string, string[], string][] = [
    [
      'hirosa',
      '#unit/hirosa',
      '面積・形の組み合わせ',
      TASKS.filter((t) => t.lab === 'hirosa').map((t) => t.id),
      'ひろさのたね',
    ],
    [
      'net-atlas',
      '#net-atlas',
      '展開図・むかい合う面',
      TASKS.filter((t) => t.unit === 'E11').map((t) => t.id),
      '展開図の図鑑',
    ],
    ['auxiliary', '#auxiliary', '補助線で見つかる関係', AUX_TASKS.map((t) => t.id), '補助線研究室'],
    ['compass', '#compass', '円弧と交点の作図', Object.keys(constructTitles), '作図工房'],
    ['proof', '#proof', '条件・根拠・結論', Object.keys(proofTitles), '証明トレーニング'],
    ['space-lab', '#space-lab', '立体の向き・断面', ['jr-space-distance', 'jr-projection'], '立体の観測台'],
  ];
  for (const [id, href, learning, taskIds, studio] of others) {
    const tasks = taskIds.map((id) => TASK_BY_ID.get(id)!);
    classic.push({
      ...topicFor(id),
      id: 'lab-' + id,
      href,
      learning,
      grade: gradeRange(tasks.flatMap((t) => t.grades)),
      studio,
      taskId: taskIds[0],
      taskIds,
    });
  }
  classic.push({
    ...topicFor('observatory'),
    id: 'lab-observatory',
    href: '#observatory',
    learning: '回転・向き',
    grade: '小1〜',
    studio: '星図の観測台',
    taskId: 'obs-quarter',
  });
  return cardGrid(classic);
}
