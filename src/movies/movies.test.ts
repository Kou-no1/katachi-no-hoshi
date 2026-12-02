import { describe, expect, it } from 'vitest';
import { MOVIES, MOVIE_BY_ID } from './catalog';
import { CHAPTERS, SCRIPTS, chapterAt, motionAt } from './timeline';
import { movieDiagram } from './frames';
import { TASK_BY_ID } from '../portal/catalog';
import { ELEMENTARY_TASKS } from '../elementary/catalog';
import { oppositeFace } from '../geometry/box';

describe('authored visual lessons', () => {
  it('connects playable films to real assessment and prerequisite IDs without cycles', () => {
    const elementary = new Map(ELEMENTARY_TASKS.map((t) => [t.id, t]));
    expect(MOVIE_BY_ID.size).toBe(MOVIES.length);
    const visit = (id: string, path: string[]) => {
      expect(path).not.toContain(id);
      const film = MOVIE_BY_ID.get(id);
      expect(film).toBeDefined();
      film!.prerequisites.forEach((next) => visit(next, [...path, id]));
    };
    for (const film of MOVIES) {
      expect(TASK_BY_ID.has(film.taskId)).toBe(true);
      if (elementary.has(film.taskId)) expect(film.unitId).toBe(elementary.get(film.taskId)!.unit);
      visit(film.id, []);
      expect(SCRIPTS[film.id]).toHaveLength(CHAPTERS.length);
      expect(SCRIPTS[film.id].every((line) => line.length >= 6)).toBe(true);
      expect(film.duration).toBeGreaterThan(CHAPTERS.at(-1)!.time);
    }
  });
  it('renders finite, deterministic diagrams when seeking backwards, including motion and end frames', () => {
    for (const film of MOVIES) {
      const first = movieDiagram(film.id, 0),
        end = movieDiagram(film.id, 48);
      for (const t of [0, 12, 18, 19.5, 22.5, 25.5, 28, 35, 48]) {
        const frame = movieDiagram(film.id, t);
        expect(frame).toContain('<svg');
        expect(frame).not.toMatch(/NaN|Infinity|undefined/);
      }
      expect(movieDiagram(film.id, 48)).toBe(end);
      expect(movieDiagram(film.id, 0)).toBe(first);
    }
    expect(chapterAt(11.99)).toBe(1);
    expect(chapterAt(12)).toBe(2);
    expect(motionAt(18)).toBe(0);
    expect(motionAt(23)).toBe(0.5);
    expect(motionAt(37)).toBe(1);
  });
  it('matches the three produced films to independent geometry checks', () => {
    const rotated = movieDiagram('turn', 28);
    expect(rotated).toContain('rotate(270)');
    const filled = movieDiagram('area-perimeter', 28);
    const rects = [...filled.matchAll(/<polygon points="([^"]+)"/g)].map((m) =>
      m[1].split(' ')[0].split(',').map(Number)
    );
    const stats = (cells: number[][]) => {
      const coords = new Set(cells.map(([x, y]) => [x, y].join(',')));
      let perimeter = 0;
      for (const [x, y] of cells)
        for (const [dx, dy] of [
          [19, 0],
          [-19, 0],
          [0, 19],
          [0, -19],
        ])
          if (!coords.has([x + dx, y + dy].join(','))) perimeter++;
      return [coords.size, perimeter];
    };
    expect(stats(rects.filter(([x]) => x < 145))).toEqual([6, 10]);
    expect(stats(rects.filter(([x]) => x >= 145))).toEqual([6, 14]);
    expect(oppositeFace(1)).toBe(6);
    expect(SCRIPTS['cube-net'][5]).toContain('A と F');
  });
});
