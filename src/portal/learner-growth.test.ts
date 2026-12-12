import { describe, expect, it, vi } from 'vitest';
import type { Episode } from '../progress/evidence';
import { growthSummary, homeGrowth, learnerGrowth, revisitHref } from './learner-growth';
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

describe('compact home progress', () => {
  it('shows an encouraging empty state for opened or example-only work without inventing results', () => {
    const history = [
      result('opened', { correct: null, firstCorrect: null, checks: 0 }),
      result('example', { mode: 'example' }),
      result('wrong', { correct: false, firstCorrect: false }),
    ];
    const html = homeGrowth(history);
    expect(html).toContain('home-growth-empty');
    expect(html).not.toContain('home-growth-counts');
    expect(html).not.toContain('data-stamp-level');
    expect(html).toContain('問題・ラボの記録');
    expect(html).toContain('href="#records"');
    expect(html).toContain('href="./r01-course/index.html?view=records"');
    expect(history).toHaveLength(3);
    expect(homeGrowth([])).toContain('home-growth-empty');
  });

  it('retains help and legacy outcomes without inferring independent success', () => {
    const supported = homeGrowth([result('helped', { supported: true, hintLevel: 1 })]);
    expect(supported).toContain('ヒントでできた');
    expect(supported).not.toContain('ヒントなしでできた');
    const legacy = homeGrowth([result('star', { source: 'completion', correct: null, firstCorrect: null })]);
    expect(legacy).toContain('クリア');
    expect(legacy).not.toContain('ヒントなしでできた');
    expect(legacy).toContain('data-stamp-level="1"');
    const self = homeGrowth([result('self', {
      correct: null, firstCorrect: null, practiceFinished: true,
      geometry: { self: { attempts: 1, value: 'checked' } },
    })]);
    expect(self).toContain('じぶんでたしかめた');
    expect(self).not.toContain('ヒントなしでできた');
  });

  it('revisits only the latest finished diagram and caps its stamp without counting repeat rounds as new tasks', () => {
    const history = ['0', '1', '2', '3'].map((seed, i) => result('try-' + seed, {
      seed, openedAt: 100 + i * 10, updatedAt: 105 + i * 10,
    }));
    history.push(result('newer-open', { seed: '4', openedAt: 200, updatedAt: 200, checks: 0, correct: null }));
    const html = homeGrowth(history);
    expect(html).toContain('href="#task/el-rectangle-area?seed=3&amp;view=check"');
    expect(html.match(/home-growth-latest/g)).toHaveLength(1);
    expect(html).toContain('data-stamp-level="3"');
    expect(html).not.toContain('data-stamp-level="4"');
    expect(html.match(/<dd>1<small>こ<\/small><\/dd>/g)).toHaveLength(2);
    expect(html).not.toContain('seed=4');
  });
});
