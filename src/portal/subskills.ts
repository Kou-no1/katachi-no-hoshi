import { LESSON_TASKS, type Model } from '../lessons/catalog';
import { ELEMENTARY_TASKS, ELEMENTARY_SUBSKILLS } from '../elementary/catalog';
import { HIROSA_TASKS } from '../hirosa/catalog';

export const SUBSKILL_LABELS = {
  ...ELEMENTARY_SUBSKILLS,
  POSITION_OBJECT_LEFT_RIGHT: 'ひとの むきと みぎ・ひだり',
  ROTATE_90: '90° の 回転',
  ROTATE_180: '180° の 回転',
  ROTATE_OTHER: 'いろいろな 角度の 回転',
  REFLECT_VS_ROTATE: '回転と うらがえし',
  REFLECT_AXIS: 'おりめと 対応する 点',
  PROJECTION: 'つみきの 見えかた',
  ANGLE_SCALE: '分度器の めもり',
  ANGLE_INVARIANCE: 'へんの ながさと 角度',
  ANGLE_SUM: 'ふたつの 角度の わ',
  LINES_RELATION: '平行と 垂直',
  QUAD_PROPERTIES: '四角形の へんと かく',
  AREA_COMPOSE: '分けて 求める 面積',
  AREA_PERIMETER: '面積と まわりの ながさ',
  UNIT_TILES: 'タイルで ひろさを くらべる',
  NET_OPPOSITE: '箱の むかいの 面',
  NET_ADJACENCY: '箱で せっする 面',
} as const;

export type Subskill = keyof typeof SUBSKILL_LABELS;

function tags(model: Model): Subskill[] {
  switch (model.kind) {
    case 'turn': {
      const angle = Math.abs(model.turn);
      const rotation = angle === 90 ? 'ROTATE_90' : angle === 180 ? 'ROTATE_180' : 'ROTATE_OTHER';
      return model.compareShapes ? [rotation, 'REFLECT_VS_ROTATE'] : [rotation];
    }
    case 'position':
      return ['POSITION_OBJECT_LEFT_RIGHT'];
    case 'mirror':
      return ['REFLECT_AXIS'];
    case 'view':
      return ['PROJECTION'];
    case 'angle':
      return [
        model.query === 'sum'
          ? 'ANGLE_SUM'
          : model.query === 'compare'
            ? 'ANGLE_INVARIANCE'
            : 'ANGLE_SCALE',
      ];
    case 'lines':
      return ['LINES_RELATION'];
    case 'quad':
      return ['QUAD_PROPERTIES'];
    case 'area':
      return [model.query === 'area' ? 'AREA_COMPOSE' : 'AREA_PERIMETER'];
    case 'net':
      return [model.relation === 'adjacent' ? 'NET_ADJACENCY' : 'NET_OPPOSITE'];
  }
}

export const SUBSKILL_TASKS = new Map<Subskill, string[]>();
function register(id: string, keys: Subskill[]) {
  for (const key of keys) {
    const tasks = SUBSKILL_TASKS.get(key);
    if (tasks) tasks.push(id);
    else SUBSKILL_TASKS.set(key, [id]);
  }
}
for (const task of LESSON_TASKS) register(task.id, tags(task.model));
for (const task of ELEMENTARY_TASKS) register(task.id, task.subskills);
for (const task of HIROSA_TASKS) register(task.id, ['UNIT_TILES']);
