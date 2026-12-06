import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { answerDraft, clearAnswerDrafts } from './answer-draft';

const entries = new Map<string, string>();
const storage = {
  get length() { return entries.size; },
  key(index: number) { return [...entries.keys()][index] ?? null; },
  getItem(key: string) { return entries.get(key) ?? null; },
  setItem(key: string, data: string) { entries.set(key, data); },
  removeItem(key: string) { entries.delete(key); },
};
const text = (raw: unknown) => typeof raw === 'string' ? raw : undefined;

beforeEach(() => {
  entries.clear();
  vi.stubGlobal('localStorage', storage);
});
afterEach(() => {
  clearAnswerDrafts();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('answers in progress', () => {
  it('keeps the original input and isolates figure, version, daily activity and standalone practice', () => {
    const key = { id: 'el-missing-tiles', seed: '4', daily: true };
    answerDraft(key, text).save('１.２');
    expect(answerDraft(key, text).read()).toBe('１.２');
    expect(answerDraft({ ...key, seed: '5' }, text).read()).toBeUndefined();
    expect(answerDraft({ ...key, version: 2 }, text).read()).toBeUndefined();
    expect(answerDraft({ ...key, daily: false }, text).read()).toBeUndefined();
    answerDraft(key, text).clear();
    expect(answerDraft(key, text).read()).toBeUndefined();
  });

  it('resumes only the matching day and bounds the number of saved drafts', () => {
    const clock = vi.spyOn(Date, 'now').mockReturnValue(new Date(2026, 11, 4, 12).getTime());
    const key = { id: 'lesson-E11-03', daily: true };
    answerDraft(key, text).save('いいえ');
    expect(answerDraft(key, text).read()).toBe('いいえ');
    clock.mockReturnValue(new Date(2026, 11, 5, 12).getTime());
    expect(answerDraft(key, text).read()).toBeUndefined();
    for (let index = 0; index < 35; index++) {
      clock.mockReturnValue(new Date(2026, 11, 5, 12).getTime() + index);
      answerDraft({ id: 'tile', seed: index }, text).save(String(index));
    }
    expect(entries.size).toBe(32);
    expect(answerDraft({ id: 'tile', seed: 0 }, text).read()).toBeUndefined();
    expect(answerDraft({ id: 'tile', seed: 34 }, text).read()).toBe('34');
  });

  it('can clear the drafts without altering learning records, even with a damaged saved payload', () => {
    storage.setItem('katachi-planet:portal:v2', 'record');
    const draft = answerDraft({ id: 'tile' }, text);
    draft.save('12');
    const key = [...entries.keys()].find(name => name.includes(':answer-draft:'))!;
    storage.setItem(key, '{broken');
    expect(draft.read()).toBeUndefined();
    clearAnswerDrafts();
    expect([...entries.values()]).toEqual(['record']);
  });
});
