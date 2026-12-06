import { describe, expect, it } from 'vitest';
import { LEARNING_TASKS } from './catalog';
import { restorePreschoolDraft } from './preschool-draft';
import { initialState } from './render';

describe('preschool answer drafts', () => {
  it('accepts the editable starting state of every lesson', () => {
    for (const task of LEARNING_TASKS) {
      const state = initialState(task);
      expect(restorePreschoolDraft(task, JSON.parse(JSON.stringify(state))), task.id).toEqual(state);
    }
  });

  it('restores a choice and the help used to make it', () => {
    const task = LEARNING_TASKS.find(item => item.kind === 'shape')!;
    const draft = { ...initialState(task), choice: 0, hint: 1, normalized: true };
    expect(restorePreschoolDraft(task, draft)).toMatchObject({ choice: 0, hint: 1, normalized: true, support: true });
    expect(restorePreschoolDraft(task, { ...draft, choice: task.options.length })?.choice).toBeNull();
  });

  it('ignores positions occupied by an object and rejects unsafe construction data', () => {
    const position = LEARNING_TASKS.find(item => item.kind === 'position')!;
    expect(restorePreschoolDraft(position, { ...initialState(position), cell: position.anchors[0].cell })?.cell).toBeNull();
    const build = LEARNING_TASKS.find(item => item.kind === 'build')!;
    const draft = { ...initialState(build), view: 'top', blocks: [{ x: 2, y: 0, z: 2 }] };
    expect(restorePreschoolDraft(build, draft)).toMatchObject({ view: 'top', blocks: draft.blocks });
    expect(restorePreschoolDraft(build, { ...draft, blocks: [{ x: 2, y: 2, z: 2 }] })).toBeUndefined();
  });
});
