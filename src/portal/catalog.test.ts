import { describe, expect, it } from 'vitest';
import { TASKS, TASK_BY_ID, SKILLS, COURSES, LESSON_THEMES, inTheme } from './catalog';
import { LEARNING_TASKS } from '../learning/catalog';
import { LEGACY_MISSIONS } from '../learning/legacy';

describe('shared portal routes', () => {
  it('keeps the original 113 IDs and resolves each index to a single activity', () => {
    expect(TASK_BY_ID.size).toBe(TASKS.length);
    const old = [...LEARNING_TASKS, ...LEGACY_MISSIONS];
    expect(old).toHaveLength(113);
    for (const t of old) expect(TASK_BY_ID.get(t.id)?.lab).toBe('lab' in t ? t.lab : 'preschool');
    for (const t of TASKS) {
      expect(t.title.trim()).toBeTruthy();
      expect(t.grades.every((g) => Object.hasOwn(COURSES, g))).toBe(true);
      expect(t.skills.every((s) => Object.hasOwn(SKILLS, s))).toBe(true);
    }
    for (const skill of Object.keys(SKILLS))
      expect(TASKS.filter((t) => t.skills.includes(skill)).length).toBeGreaterThanOrEqual(2);
  });
  it('resolves each prerequisite without cycles, all area exercises and canonical reused slots', () => {
    const visit = (id: string, path: string[]) => {
      expect(path).not.toContain(id);
      const unit = LESSON_THEMES.find((t) => t.id === id);
      expect(unit).toBeDefined();
      for (const previous of unit!.prerequisiteIds) visit(previous, [...path, id]);
    };
    for (const unit of LESSON_THEMES) {
      visit(unit.id, []);
      const items = inTheme(unit.id);
      expect(items).toHaveLength(12);
      expect(new Set(items.map((t) => t.id)).size).toBe(12);
    }
    const slots = LESSON_THEMES.flatMap((t) => inTheme(t.id));
    expect(slots.filter((t) => t.lab === 'lesson')).toHaveLength(82);
    expect(TASKS.filter((t) => t.lab === 'hirosa')).toHaveLength(12);
  });
});
