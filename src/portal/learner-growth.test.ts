import { describe, expect, it, vi } from 'vitest';
import type { Episode } from '../progress/evidence';
import { growthSummary, learnerGrowth, revisitHref } from './learner-growth';
import { HOME_CARDS, cardGrid } from './material-cards';
import { portalProgress } from '../progress';

function result(key: string, changes: Partial<Episode> = {}): Episode {
  return {
    key,
    taskId: 'el-rectangle-area',
    source: 'portal',
    version: 1,
    seed: '1',
    openedAt: 50,
    updatedAt: 55,
    checks: 1,
    firstAnswer: '4',
    lastAnswer: '4',
    eligible: true,
    firstCorrect: true,
    correct: true,
    supported: false,
    hintLevel: 0,
    ...changes,
  };
}

describe('learner progress', () => {
  it('counts completed activities separately from repeats and keeps the last finished diagram', () => {
    const rows = [
      result('one'),
      result('two', { seed: '2', openedAt: 100, updatedAt: 110, supported: true, hintLevel: 1 }),
      result('star', {
        key: 'star:el-rectangle-area',
        source: 'completion',
        openedAt: 50,
        updatedAt: 60,
        correct: null,
      }),
      result('opened', { openedAt: 120, updatedAt: 120, checks: 0, correct: null }),
      result('example', { taskId: 'lesson-E09-01', mode: 'example', checks: 0, correct: null }),
      result('mistake', { taskId: 'jr-bisector', correct: false }),
      result('unknown', { taskId: 'unknown-old-course' }),
    ];
    const summary = growthSummary(rows);
    expect(summary.completed.map((row) => row.key)).toEqual(['two']);
    expect(summary.repeated).toBe(1);
    expect(summary.stamps.get('el-rectangle-area')).toBe(2);
    const output = learnerGrowth(rows, 'records');
    expect(output).toContain('ヒントでできた');
    expect(output).toContain('seed=2');
    expect(revisitHref(result('proof', { taskId: 'jr-proof', seed: 'proof:5' }))).toBe(
      '#proof/jr-proof?view=check&seed=5'
    );
    expect(revisitHref(result('sky', { taskId: 'obs-quarter', seed: '3' }))).toBe(
      '#observatory?seed=3'
    );
  });
  it('remembers a legacy star but never infers an independent answer from it', () => {
    const history = [
      result('old', {
        taskId: 'obs-quarter',
        source: 'completion',
        correct: null,
        openedAt: 0,
        updatedAt: 0,
      }),
    ];
    expect(growthSummary(history).stamps.get('obs-quarter')).toBe(1);
    const html = learnerGrowth(history, 'records');
    expect(html).toContain('href="#observatory"');
    expect(html).not.toContain('ヒントなしでできた');
  });
  it('shows 1 of 2 different activities after three rounds of just one activity', () => {
    const base = HOME_CARDS[1];
    const attempts = ['a', 'b', 'c'].map((key) => result(key, { taskId: base.taskId }));
    const history = vi.spyOn(portalProgress, 'history').mockReturnValue(attempts);
    try {
      expect(cardGrid([base])).toContain('data-stamp-level="3"');
      const group = { ...base, taskIds: [base.taskId, base.taskId, HOME_CARDS[2].taskId] };
      expect(cardGrid([group])).toContain('data-series-progress="1/2"');
      expect(cardGrid([group])).not.toContain('3/3');
    } finally {
      history.mockRestore();
    }
  });
});
