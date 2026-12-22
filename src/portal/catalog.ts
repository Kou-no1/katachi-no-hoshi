import { ELEMENTARY_TASKS } from '../elementary/catalog';
import { AUX_TASKS } from '../auxiliary/catalog';
import { JUNIOR_TASKS } from '../junior/catalog';
import { SENIOR_TASKS } from '../senior/catalog';
import { LEARNING_TASKS, LEARNING_UNITS } from '../learning/catalog';
import { LEGACY_MISSIONS } from '../learning/legacy';
import { LEARNING_LABS } from '../curriculum';
import { LESSON_TASKS, LESSON_THEMES, LESSON_REUSE } from '../lessons/catalog';
import { HIROSA_TASKS } from '../hirosa/catalog';
import { BUILDINGS } from '../geometry/blocks';
import { PUZZLE_CHALLENGES } from '../geometry/puzzle';
import { AREA_CHALLENGES, REFLECTION_CHALLENGES, SCALING_CHALLENGES } from '../geometry/transform';
import { RECONSTRUCTION_TASKS } from '../geometry/reconstruction';
import { MEASURE_TASKS } from '../geometry/measure';
import type { LabId } from '../types';

export const SKILLS = {
  SHAPE: '形の特徴',
  POSITION: '位置と方向',
  ROTATE: '回転',
  REFLECT: '対称',
  COMPOSE: '分解と合成',
  MEASURE: '長さ・角度・面積',
  SPACE: '立体と視点',
  REASON: '根拠と説明',
} as const;
export const COURSES: Record<string, string> = {
  基礎: '形・位置・もよう・積み木',
  小1: '形づくりと位置',
  小2: '三角形・四角形と箱',
  小3: '角の比較・二等辺三角形・円と球',
  小4: '角度・四角形・面積・展開図',
  小5: '合同・多角形・面積・体積',
  小6: '対称・拡大縮小・円の面積',
  中1: '平面の移動と空間図形',
  中2: '平行線と角・合同と証明',
  中3: '相似・円周角・三平方の定理',
  数学Ⅰ: '三角比と図形の計量',
  数学A: '三角形と円の性質・作図・多面体',
  数学Ⅱ: '直線と円の方程式・軌跡',
  数学Ⅲ: '積分で求める面積と体積',
  数学C: 'ベクトル・二次曲線・複素数平面',
  発展: '補助線・複数の解法',
};
export type PortalTask = {
  id: string;
  title: string;
  unit: string;
  unitTitle: string;
  skills: string[];
  grades: string[];
  lab: LabId | 'lesson' | 'hirosa' | 'elementary' | 'auxiliary' | 'junior' | 'senior';
  level?: string;
};
const preSkills: Record<string, string> = {
  P01: 'SHAPE',
  P05: 'COMPOSE',
  P10: 'POSITION',
  P04: 'REASON',
  P14: 'MEASURE',
  P17: 'SPACE',
};
const titles = new Map<string, string>();
for (const item of PUZZLE_CHALLENGES) titles.set('puzzle-' + item.id, item.label);
for (const item of BUILDINGS) {
  titles.set('blocks-' + item.id, item.name + 'を調べる');
  titles.set('blocks-build-' + item.id, item.name + 'を作る');
}
for (const [mode, set] of [
  ['symmetry', REFLECTION_CHALLENGES],
  ['scale', SCALING_CHALLENGES],
  ['area', AREA_CHALLENGES],
] as const)
  for (const item of set) titles.set('transform-' + mode + '-' + item.id, item.label);
for (const item of RECONSTRUCTION_TASKS) titles.set('reconstruction-' + item.id, item.label);
for (const [i, item] of MEASURE_TASKS.entries()) {
  titles.set('box-measure-volume-' + i, item.name + 'の体積');
  titles.set('box-measure-surface-' + i, item.name + 'の表面積');
}
const solidNames = [
  '長方形を回す',
  '直角三角形を回す',
  '半円を回す',
  'かどの 近くを切る',
  '縦にななめに切る',
  '中心を通って切る',
];
LEGACY_MISSIONS.filter((m) => m.lab === 'solids').forEach((m, i) => titles.set(m.id, solidNames[i]));
function legacyTitle(id: string) {
  if (titles.has(id)) return titles.get(id)!;
  const net = id.includes('stepped-strip')
    ? '階段の展開図'
    : id.includes('long-strip')
      ? '長い展開図'
      : '十字の展開図';
  return net + '・' + id.split('-').at(-1) + 'の面の向かい';
}
const legacySkill: Record<string, string> = {
  compose: 'COMPOSE',
  rotate: 'ROTATE',
  spatial: 'SPACE',
  view: 'POSITION',
  count: 'MEASURE',
  symmetry: 'REFLECT',
  scale: 'MEASURE',
  area: 'MEASURE',
  net: 'SPACE',
  volume: 'MEASURE',
  surface: 'MEASURE',
  projection: 'SPACE',
  revolve: 'ROTATE',
  section: 'SPACE',
};
function gradesFor(id: string, lab: LabId): string[] {
  if (id.includes('-scale-') || id.includes('-symmetry-')) return ['小6', '中1'];
  if (id.includes('measure-volume')) return ['小5', '小6', '中1'];
  if (id.includes('measure-surface')) return ['中1'];
  if (id.includes('area-triangle')) return ['小5'];
  if (lab === 'box' || lab === 'transform') return ['小4'];
  if (lab === 'solids' || lab === 'reconstruction') return ['中1', '発展'];
  return lab === 'blocks' ? ['基礎', '小2', '小4'] : ['基礎', '小1', '中1'];
}
const themeGrades: Record<string, string[]> = {
  P08: ['基礎', '中1'],
  P09: ['基礎', '小6', '中1'],
  P10: ['基礎', '小1'],
  P13: ['基礎', '小4', '中1'],
  E08: ['小2', '小4'],
  E09: ['小3', '小4'],
  E10: ['小4', '中2'],
  E11: ['小4', '中1'],
  E12: ['小4', '小5'],
};
export const ELEMENTARY_UNITS: Record<string, string> = {
  E01: 'かたちたんけん隊',
  E02: 'ぼうと点の工房',
  E03: 'ピースのおひっこし',
  E07: 'さんかく・まるの道具工房',
  E12: '長方形と面積',
  E13: 'ぴったりの設計図',
  E14: '鏡の庭づくり',
  E15: '基地の縮図',
  E16: '面積リフォーム',
  E17: 'ブロック倉庫',
};
const spatialTopics = new Set([
  'jr-projection',
  'jr-prism',
  'jr-pyramid',
  'jr-sphere',
  'jr-line-plane',
  'jr-revolution',
  'jr-space-distance',
]);
function juniorSkills(id: string) {
  if (spatialTopics.has(id)) return ['SPACE', 'MEASURE'];
  if (id === 'jr-move') return ['ROTATE', 'POSITION'];
  if (
    [
      'jr-correspondence',
      'jr-congruence',
      'jr-proof',
      'jr-similar',
      'jr-similarity-criteria',
      'jr-right-congruence',
    ].includes(id)
  )
    return ['SHAPE', 'REASON'];
  return ['MEASURE', 'REASON'];
}
export const NEW_TASKS: PortalTask[] = [
  ...AUX_TASKS.map((t) => ({
    id: t.id,
    title: t.title,
    unit: 'aux-' + t.level,
    unitTitle: '補助線 Lv.' + t.level + ' ' + t.topic,
    grades: [t.grade],
    skills: t.level <= 3 ? ['COMPOSE', 'REASON'] : ['MEASURE', 'REASON'],
    lab: 'auxiliary' as const,
    level: t.level <= 4 ? 'basic' : 'applied',
  })),
  ...JUNIOR_TASKS.map((t) => ({
    id: t.id,
    title: t.title,
    unit: 'j' + t.grade.slice(-1),
    unitTitle: t.grade + '・' + t.topic,
    grades: [t.grade],
    skills: juniorSkills(t.id),
    lab: 'junior' as const,
    level: 'basic',
  })),
];
export const TASKS: PortalTask[] = [
  ...ELEMENTARY_TASKS.map((t) => ({
    id: t.id,
    title: t.title,
    unit: t.unit,
    unitTitle: ELEMENTARY_UNITS[t.unit],
    grades: [t.grade],
    skills: t.skills,
    lab: 'elementary' as const,
    level: t.level,
  })),
  ...LEARNING_TASKS.map((t) => ({
    id: t.id,
    title: t.title,
    unit: t.unit,
    unitTitle: LEARNING_UNITS.find((u) => u.id === t.unit)!.name,
    skills: [preSkills[t.unit]],
    grades: ['基礎', t.unit === 'P17' ? '小2' : '小1'],
    lab: 'preschool' as const,
    level: t.level,
  })),
  ...LEGACY_MISSIONS.map((m) => ({
    id: m.id,
    title: legacyTitle(m.id),
    unit: m.lab,
    unitTitle: LEARNING_LABS.find((l) => l.id === m.lab)!.name,
    skills: [...new Set(m.skills.map((s) => legacySkill[s]))],
    grades: gradesFor(m.id, m.lab),
    lab: m.lab,
  })),
  ...LESSON_TASKS.map((t) => {
    const theme = LESSON_THEMES.find((u) => u.id === t.themeId)!;
    return {
      id: t.id,
      title: t.title,
      unit: theme.id,
      unitTitle: theme.title,
      grades: themeGrades[theme.id] ?? [theme.grade],
      skills:
        theme.id === 'E12'
          ? ['COMPOSE', 'MEASURE']
          : theme.id === 'E08' || theme.id === 'E10'
            ? ['SHAPE', 'REASON']
            : [theme.skill],
      lab: 'lesson' as const,
      level: t.level,
    };
  }),
  ...HIROSA_TASKS.map((t) => ({
    id: t.id,
    title: t.title,
    unit: 'hirosa',
    unitTitle: 'ひろさのたね',
    grades: ['基礎', '小1', '小4'],
    skills: ['MEASURE', 'COMPOSE'],
    lab: 'hirosa' as const,
  })),
];
TASKS.push(...NEW_TASKS, ...SENIOR_TASKS.map(t=>({
  id:t.id, title:t.title, unit:t.unit, unitTitle:t.grade+'・'+t.topic, grades:[t.grade],
  skills:t.lab==='space'?['SPACE','REASON']:t.lab==='complex'?['ROTATE','POSITION']:['MEASURE','REASON'],
  lab:'senior' as const, level:'basic',
})));
export const TASK_BY_ID = new Map(TASKS.map((t) => [t.id, t]));
export function inTheme(id: string): PortalTask[] {
  const related: readonly string[] = (LESSON_REUSE as Record<string, readonly string[]>)[id] ?? [];
  return [
    ...TASKS.filter((t) => t.lab === 'lesson' && t.unit === id),
    ...related.map((key) => TASK_BY_ID.get(key)!),
  ];
}
export const taskHref = (id: string) => '#task/' + encodeURIComponent(id);
export { LESSON_THEMES, HIROSA_TASKS };
