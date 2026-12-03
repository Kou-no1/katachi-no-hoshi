import { one } from './one';
import { geometryA } from './a';
import { two } from './two';
import { three } from './three';
import { c } from './c';

export const seniorCourses = [
  { unit: 'hs1', name: '数学Ⅰ', families: one },
  { unit: 'hsa', name: '数学A', families: geometryA },
  { unit: 'hs2', name: '数学Ⅱ', families: two },
  { unit: 'hs3', name: '数学Ⅲ', families: three },
  { unit: 'hsc', name: '数学C', families: c },
];
export const SENIOR_TASKS = seniorCourses.flatMap((course) =>
  course.families.map((f) => ({
    ...f,
    unit: course.unit,
    grade: course.name,
    version: 1,
    variantCount: 8,
    prerequisiteIds: f.prerequisites,
  }))
);
export const seniorById = new Map(SENIOR_TASKS.map((f) => [f.id, f]));
