import { afterEach, describe, expect, it, vi } from 'vitest';
import { MOVIE_BY_ID } from '../movies/catalog';
import { PortalProgress, portalProgress } from '../progress';
import { readingSegments } from '../shared/furigana';
import { taskHref, TASK_BY_ID } from './catalog';
import { cardHome, cardIndex } from './home-cards';
import { HOME_CARDS, cardGrid } from './material-cards';
import { OBSERVATORY_ID } from './observatory';

afterEach(() => vi.restoreAllMocks());

describe('home material cards', () => {
  it('connects every preview to one existing activity, its own progress and a matching course', () => {
    expect(HOME_CARDS.map((c) => c.preview).sort()).toEqual([
      'angle',
      'blocks',
      'congruent',
      'mirror',
      'net',
      'perpendicular',
      'rotate',
      'section',
      'similar',
      'split',
      'tiles',
      'vector',
    ]);
    expect(new Set(HOME_CARDS.map((c) => c.taskId)).size).toBe(HOME_CARDS.length);
    for (const card of HOME_CARDS) {
      if (card.taskId === OBSERVATORY_ID) {
        expect(card.href).toBe('#observatory');
      } else {
        const task = TASK_BY_ID.get(card.taskId);
        expect(task, card.id).toBeDefined();
        expect(card.href, card.id).toBe(taskHref(card.taskId));
        expect(task!.grades, card.id).toContain(card.grade.replace(/から$/, ''));
      }
    }
  });

  it.each([
    { grade: '', skill: '' },
    { grade: '小6', skill: 'REFLECT' },
    { grade: '数学C', skill: 'REASON' },
  ])('keeps all twelve activities reachable exactly once with preferences $grade / $skill', (prefs) => {
    const html = cardIndex(prefs);
    const activities = [...html.matchAll(/data-material="([^"]+)"/g)]
      .map((m) => m[1])
      .filter((id) => !id.startsWith('film-'));
    expect(activities.sort()).toEqual(HOME_CARDS.map((c) => c.id).sort());
    const films = [...html.matchAll(/<a\b[^>]*data-film-preview="([^"]+)"[^>]*>/g)];
    expect(films.length).toBeGreaterThan(0);
    for (const [tag, id] of films) {
      const film = MOVIE_BY_ID.get(id);
      expect(film, id).toBeDefined();
      expect(tag).toContain('href="#movie/' + id + '"');
      expect(tag).toContain('data-task="' + film!.taskId + '"');
    }
  });

  it('reads existing practice history without giving credit for viewing a card', () => {
    const [first, second] = HOME_CARDS;
    const records = new PortalProgress(undefined, Date.now, () => []);
    const history = vi.spyOn(portalProgress, 'history').mockImplementation(() => records.history());
    for (let count = 0; count <= 4; count++) {
      expect(cardGrid([first])).toContain('data-stamp-level="' + Math.min(count, 3) + '"');
      expect(cardGrid([second])).toContain('data-stamp-level="0"');
      expect(records.history()).toHaveLength(count);
      records.open(first.taskId);
      records.answer(first.taskId, true, false, 'matched');
    }
    expect(history).toHaveBeenCalled();
  });

  it('can annotate every visible kanji in the default home page', () => {
    const labels = (cardHome({ grade: '', skill: '' })+cardIndex({ grade: '', skill: '' }))
      .split(/<[^>]+>/)
      .filter((text) => text.trim());
    const missing = labels.flatMap((label) =>
      readingSegments(label)
        .filter((part) => !part.reading && /[\p{Script=Han}々]/u.test(part.text))
        .map((part) => label + ' → ' + part.text)
    );
    expect([...new Set(missing)]).toEqual([]);
    for (const [term, spoken] of [
      ['前回', 'ぜんかい'],
      ['達人', 'たつじん'],
      ['縮小', 'しゅくしょう'],
    ]) {
      expect(
        readingSegments(term)
          .map((part) => part.reading ?? part.text)
          .join('')
      ).toBe(spoken);
    }
  });
});

it.each(['0','1','2','3','paper:0','paper:1','paper:2','paper:3'])(
  'keeps reconstruction seed %s in tomorrow’s review until solved independently', seed => {
    const id = 'reconstruction-corner';
    let now = new Date(2026, 11, 21, 12).getTime();
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const records = new PortalProgress(undefined, Date.now, () => []);
    vi.spyOn(portalProgress, 'history').mockImplementation(() => records.history());
    const review = () => cardIndex({ grade: '', skill: '' }).split('もう一度たしかめる</h3>')[1]?.split('</nav>')[0] ?? '';
    const options = { seed, eligible: true, level: seed.startsWith('paper:') ? 'transfer' as const : 'basic' as const };
    const href = taskHref(id) + '?view=check&amp;seed=' + seed;
    records.open(id, options);
    records.answer(id, false, false, 'wrong');
    expect(review()).not.toContain(href);
    now += 86400000;
    expect(review()).toContain(href);
    records.open(id, options);
    records.answer(id, true, false, 'correct');
    expect(review()).not.toContain(href);
  }
);
