export const ELEMENTARY_SUBSKILLS = {
  SPLIT_SHAPE: 'しかくを 三角形に 分ける',
  MISSING_TILES: 'すきまに 入る マスを かぞえる',
  HIDDEN_TRIANGLES: 'かくれた 三角形を 見つける',
  COUNT_CORNERS: 'かどの 数で 形を 分ける',
  TRIANGLE_EQUAL_SIDES: '三角形の 同じ 長さの 辺',
  TRIANGLE_EQUAL_ANGLES: '三角形の 同じ 大きさの 角',
  RADIUS_DIAMETER: '半径と 直径',
  RECTANGLE_UNIT_AREA: 'たてと よこの マスの 数',
  DIVIDE_L: 'Ｌの形の 分け方',
  PARALLELOGRAM_HEIGHT: '平行四辺形の 高さ',
  TRIANGLE_HALF: '三角形と もとの 広さ',
  TRAPEZOID_BASES: '台形の むかいあう 辺',
  RHOMBUS_DIAGONALS: 'ひし形の 対角線',
  MATCH_VERTEX: '対応する 頂点',
  UNIT_LAYERS: '１だんの 数と だんの 数',
  SYMMETRY_POINT: '点の うつる 場所',
  LENGTH_AREA_SCALE: '長さの 倍と 面積の 倍',
  CIRCLE_AREA: '半径から 求める 面積',
  PRISM_HEIGHT: '底面の 広さと 高さ',
} as const;

type Skill = 'COMPOSE' | 'POSITION' | 'MEASURE' | 'SHAPE' | 'REASON' | 'ROTATE' | 'REFLECT' | 'SPACE';
export type ElementarySubskill = keyof typeof ELEMENTARY_SUBSKILLS;
export interface ElementaryTask {
  id: string;
  title: string;
  grade: string;
  unit: string;
  skills: Skill[];
  subskills: ElementarySubskill[];
  prerequisiteIds: string[];
  version: 1;
  variantCount: number;
  level: 'basic' | 'applied';
}

function family(
  name: string,
  title: string,
  grade: number,
  unit: string,
  skills: Skill[],
  subskill: ElementarySubskill,
  variantCount: number,
  prerequisites: string[] = [],
  level: 'basic' | 'applied' = 'basic'
): ElementaryTask {
  return {
    id: 'el-' + name,
    title,
    grade: '小' + grade,
    unit,
    skills,
    subskills: [subskill],
    prerequisiteIds: prerequisites.map((id) => 'el-' + id),
    version: 1,
    variantCount,
    level,
  };
}
export const ELEMENTARY_TASKS = [
  family(
    'split-shape',
    'しかくを ふたつの さんかくに',
    1,
    'E03',
    ['COMPOSE', 'SHAPE'],
    'SPLIT_SHAPE',
    4
  ),
  family(
    'missing-tiles',
    'かけた タイルを もとどおりに',
    1,
    'E03',
    ['COMPOSE', 'MEASURE'],
    'MISSING_TILES',
    6
  ),
  family(
    'hidden-triangles',
    '小さい 三角形と 大きい 三角形',
    2,
    'E02',
    ['COMPOSE', 'SHAPE'],
    'HIDDEN_TRIANGLES',
    3,
    ['split-shape'],
    'applied'
  ),
  family('shape-corners', 'かどを たどって 形を えらぶ', 2, 'E01', ['SHAPE'], 'COUNT_CORNERS', 4),
  family(
    'equal-sides',
    '同じ 長さの 辺を 見つける',
    3,
    'E07',
    ['SHAPE', 'REASON'],
    'TRIANGLE_EQUAL_SIDES',
    6,
    ['shape-corners']
  ),
  family(
    'equal-angles',
    '同じ 大きさの 角を 見つける',
    3,
    'E07',
    ['SHAPE', 'REASON'],
    'TRIANGLE_EQUAL_ANGLES',
    6,
    ['equal-sides']
  ),
  family('diameter', '円の 中心を 通る 長さ', 3, 'E07', ['SHAPE', 'MEASURE'], 'RADIUS_DIAMETER', 8),
  family(
    'rectangle-area',
    '１マスから 長方形の 面積へ',
    4,
    'E12',
    ['MEASURE', 'COMPOSE'],
    'RECTANGLE_UNIT_AREA',
    8,
    ['missing-tiles']
  ),
  family(
    'split-floor',
    'Ｌの形を ふたつの 長方形に',
    4,
    'E12',
    ['COMPOSE', 'REASON'],
    'DIVIDE_L',
    6,
    ['split-shape', 'rectangle-area'],
    'applied'
  ),
  family(
    'parallelogram-area',
    'ずらして 求める 平行四辺形の 面積',
    5,
    'E16',
    ['COMPOSE', 'MEASURE'],
    'PARALLELOGRAM_HEIGHT',
    8,
    ['rectangle-area']
  ),
  family(
    'triangle-area',
    '三角形２まいで 考える 面積',
    5,
    'E16',
    ['COMPOSE', 'MEASURE'],
    'TRIANGLE_HALF',
    8,
    ['parallelogram-area']
  ),
  family(
    'trapezoid-area',
    '台形を ふたつ つないだら',
    5,
    'E16',
    ['COMPOSE', 'MEASURE'],
    'TRAPEZOID_BASES',
    8,
    ['parallelogram-area']
  ),
  family(
    'rhombus-area',
    'ひし形と ふたつの 対角線',
    5,
    'E16',
    ['COMPOSE', 'MEASURE'],
    'RHOMBUS_DIAGONALS',
    8,
    ['triangle-area']
  ),
  family(
    'corresponding-vertex',
    '向きが 違う 三角形の 対応',
    5,
    'E13',
    ['ROTATE', 'SHAPE'],
    'MATCH_VERTEX',
    6,
    ['equal-sides', 'equal-angles'],
    'applied'
  ),
  family(
    'cuboid-volume',
    '１だんから 考える 直方体の 体積',
    5,
    'E17',
    ['MEASURE', 'SPACE'],
    'UNIT_LAYERS',
    8,
    ['rectangle-area']
  ),
  family('symmetry', 'うつした 点は どこ？', 6, 'E14', ['REFLECT', 'POSITION'], 'SYMMETRY_POINT', 8, [
    'corresponding-vertex',
  ]),
  family('scale-area', '拡大した 図形の 面積', 6, 'E15', ['MEASURE', 'SHAPE'], 'LENGTH_AREA_SCALE', 8, [
    'rectangle-area',
  ]),
  family('circle-area', '半径から 円の 面積へ', 6, 'E16', ['MEASURE'], 'CIRCLE_AREA', 8, [
    'diameter',
    'rectangle-area',
  ]),
  family(
    'prism-volume',
    '三角柱の 底面と 高さ',
    6,
    'E17',
    ['SPACE', 'MEASURE'],
    'PRISM_HEIGHT',
    8,
    ['triangle-area', 'cuboid-volume'],
    'applied'
  ),
];
export function elementaryTask(id: string): ElementaryTask {
  const task = ELEMENTARY_TASKS.find((family) => family.id === id);
  if (!task) throw Error('Unknown elementary task: ' + id);
  return task;
}
export function canonicalSeed(id: string, raw: string | number = 0): string {
  const n = typeof raw === 'number' ? raw : /^\d{1,15}$/.test(raw) ? Number(raw) : 0;
  return String(Number.isSafeInteger(n) && n >= 0 ? n % elementaryTask(id).variantCount : 0);
}
export const elementaryHref = (id: string, seed: number | string = 0, daily = false) =>
  '#task/' + encodeURIComponent(id) + '?seed=' + canonicalSeed(id, seed) + '&view=check' +
  (daily ? '&daily=1' : '');
