import { describe, expect, it } from 'vitest';
import { LESSON_TASKS, type Model } from '../lessons/catalog';
import { question, rotationChoices } from '../lessons/questions';
import { mistakeFor, suggestedPractice, type MistakeCode } from '../portal/mistakes';
import { PortalProgress } from './index';

const tasks = new Map(LESSON_TASKS.map((task) => [task.id, task]));
function capture(progress: PortalProgress, id: string, answer: string, at: number) {
  const task = tasks.get(id)!;
  const { choices, answer: correct } = question(task.model, Number(task.id.slice(-2)));
  expect(choices).toContain(answer);
  progress.open(id, { at, level: task.level });
  progress.answer(id, answer === correct, false, answer, { at });
}

describe('optional practice from recurring initial wrong choices', () => {
  it('never treats a correct or unoffered response as evidence across all authored questions', () => {
    const evidence = new Map<MistakeCode, Set<string>>();
    const labels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'はい', 'いいえ', '', 'q', '90', '4°°'];
    for (let i = 0; i <= 180; i++) labels.push(i + '°', i + ' cm', i + ' cm²');
    for (const task of LESSON_TASKS) {
      const q = question(task.model, Number(task.id.slice(-2)));
      for (const value of labels) {
        const code = mistakeFor(task.model, value);
        if (!code) continue;
        expect(q.choices, task.id).toContain(value);
        expect(value, task.id).not.toBe(q.answer);
        const ids = evidence.get(code) ?? new Set<string>();
        ids.add(task.id);
        evidence.set(code, ids);
      }
    }
    for (const code of [
      'TURN_DIRECTION',
      'MIRROR_CONFUSION',
      'REFERENCE_FRAME',
      'ANGLE_SCALE',
      'AREA_PERIMETER',
    ] as const)
      expect(evidence.get(code)?.size ?? 0, code).toBeGreaterThanOrEqual(2);
  });
  it('distinguishes opposite rotations, reflected shape candidates and equivalent half-turns', () => {
    const turn: Model = { kind: 'turn', start: 2, turn: 90, triangle: false, compareShapes: false };
    expect(mistakeFor(turn, 'A')).toBe('TURN_DIRECTION');
    expect(mistakeFor(turn, 'E')).toBeUndefined();
    expect(mistakeFor({ ...turn, turn: 180 }, 'G')).toBeUndefined();
    const shape = { ...turn, start: 1, compareShapes: true };
    const variants = rotationChoices(shape);
    for (let i = 0; i < 3; i++) {
      expect(mistakeFor(shape, 'ABC'[i])).toBe(variants[i].mirror ? 'MIRROR_CONFUSION' : undefined);
    }
  });
  it('does not attribute the same numeric choice to competing angle/area distractors', () => {
    const m: Model = { kind: 'area', width: 4, height: 4, cutWidth: 2, cutHeight: 3, query: 'area' };
    expect(mistakeFor(m, '16 cm²')).toBeUndefined(); // Perimeter and uncut rectangle both give 16.
    const angle: Model = {
      kind: 'angle',
      degrees: 95,
      query: 'measure',
      base: 0,
      clockwise: false,
      short: false,
    };
    expect(mistakeFor(angle, '85°')).toBeUndefined(); // Other scale or ten degrees too small.
    expect(mistakeFor({ ...angle, degrees: 90 }, '90°')).toBeUndefined();
    expect(mistakeFor({ ...angle, query: 'sum' }, '85°')).toBeUndefined();
    expect(mistakeFor({ kind: 'position', facing: 2, hand: 'right' }, 'C')).toBeUndefined();
  });
  it('requires two different task IDs, ignoring later retries and later mistakes following first successes', () => {
    const p = new PortalProgress(
      undefined,
      () => 100,
      () => []
    );
    capture(p, 'lesson-E09-02', '150°', 100);
    capture(p, 'lesson-E09-02', '150°', 101);
    capture(p, 'lesson-E09-03', '150°', 102);
    capture(p, 'lesson-E09-03', '30°', 103);
    expect(suggestedPractice(p)).toBeUndefined();
    capture(p, 'lesson-E09-05', '60°', 104);
    expect(suggestedPractice(p)).toMatchObject({ unit: 'E09', code: 'ANGLE_SCALE', count: 2 });
  });
  it('ignores uncertain first ordering and answers from different seeds or task versions', () => {
    const p = new PortalProgress(
      undefined,
      () => 100,
      () => []
    );
    capture(p, 'lesson-E09-02', '150°', 100);
    capture(p, 'lesson-E09-03', '30°', 101);
    capture(p, 'lesson-E09-03', '150°', 101);
    for (const options of [{ version: 2 }, { seed: 'other' }]) {
      p.open('lesson-E09-05', options);
      p.answer('lesson-E09-05', false, false, '60°');
    }
    expect(suggestedPractice(p)).toBeUndefined();
  });
});
