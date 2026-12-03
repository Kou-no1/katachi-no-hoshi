import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MOVIES } from '../movies/catalog';
import { COURSES, SKILLS, TASKS, type PortalTask } from './catalog';
import { curriculumIndex, seriesKey } from './directory';
import { movieDirectory } from './movie-directory';
import { setCardView } from './material-cards';
import { COMPASS_IDS, PROOF_IDS, researchIndex } from './research';
import { freeLabCards } from './workshop-directory';

const links = (html: string) => Array.from(html.matchAll(/href="([^"]+)"/g), (m) => m[1]);
const listIds = (tasks: PortalTask[]) =>
  tasks.map((t) => '<a href="#task/' + t.id + '">' + t.title + '</a>').join('');
const at = (hash: string) => vi.stubGlobal('location', { hash });

beforeEach(() => {
  at('');
  setCardView('cards');
});
afterEach(() => {
  setCardView('cards');
  vi.unstubAllGlobals();
});

describe('material directories', () => {
  it('retains every grade or skill filter when drilling from a series into its exercises', () => {
    for (const [section, filters] of [
      ['courses', COURSES],
      ['skills', SKILLS],
    ] as const) {
      const root = links(curriculumIndex(section, '', '', listIds));
      for (const filter of Object.keys(filters)) {
        const items = TASKS.filter((t) => (section === 'courses' ? t.grades : t.skills).includes(filter));
        const route = '#' + section + '/' + encodeURIComponent(filter);
        expect(root).toContain(route);
        const groups = links(curriculumIndex(section, filter, '', listIds)).filter((href) =>
          href.includes('?group='),
        );
        expect(groups).toHaveLength(new Set(items.map(seriesKey)).size);
        const seen = groups.flatMap((href) => {
          expect(href.split('?')[0]).toBe(route);
          const group = new URLSearchParams(href.split('?')[1]).get('group')!;
          return links(curriculumIndex(section, filter, group, listIds))
            .filter((h) => h.startsWith('#task/'))
            .map((h) => h.slice(6));
        });
        expect(seen.sort()).toEqual(items.map((t) => t.id).sort());
      }
    }
  });
  it('includes every film exactly once in its grade, and keeps the full compact index', () => {
    for (const grade of ['', ...new Set(MOVIES.map((m) => m.grade))]) {
      at('');
      const groups = links(movieDirectory(grade)).filter((href) => href.includes('?group='));
      const seen = groups.flatMap((href) => {
        at(href);
        return links(movieDirectory(grade))
          .filter((h) => h.startsWith('#movie/'))
          .map((h) => h.slice(7));
      });
      expect(seen.sort()).toEqual(
        MOVIES.filter((m) => !grade || m.grade === grade)
          .map((m) => m.id)
          .sort(),
      );
    }
    at('');
    setCardView('list');
    expect(links(movieDirectory('')).filter((h) => h.startsWith('#movie/'))).toHaveLength(MOVIES.length);
  });
  it('preserves laboratory and research destinations in the illustrated directory', () => {
    expect(links(freeLabCards())).toEqual(
      expect.arrayContaining(['#puzzle', '#box', '#net-atlas', '#space-lab', '#unit/hirosa', '#observatory']),
    );
    expect(links(researchIndex('auxiliary'))).toEqual(
      Array.from({ length: 10 }, (_, i) => '#unit/aux-' + (i + 1)),
    );
    for (const [workshop, ids] of [
      ['compass', COMPASS_IDS],
      ['proof', PROOF_IDS],
    ] as const) {
      expect(links(researchIndex(workshop))).toEqual(ids.map((id) => '#' + workshop + '/' + id + '?seed=0'));
    }
  });
});
