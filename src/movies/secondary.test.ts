import { describe, expect, it } from 'vitest';
import { MOVIES, MOVIE_BY_ID } from './catalog';
import { SECONDARY, SECONDARY_IDS } from './secondary';
import { chapterAt, chaptersFor, motionAt } from './timeline';
import { movieDiagram } from './frames';

function vertex(frame: string, id: string): [number, number] {
  const point = [
    ...frame.matchAll(/<circle cx="([\d.-]+)" cy="([\d.-]+)" r="2.7"[^>]*\/><text[^>]*>([A-Z])<\/text>/g),
  ].find((m) => m[3] === id);
  if (!point) throw Error('Missing point ' + id);
  return [Number(point[1]), Number(point[2])];
}
const distance = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function angle(a: number[], o: number[], b: number[]) {
  const dot = (a[0] - o[0]) * (b[0] - o[0]) + (a[1] - o[1]) * (b[1] - o[1]);
  return (Math.acos(dot / (distance(a, o) * distance(b, o))) * 180) / Math.PI;
}
describe('middle-school film timelines and geometric reasoning', () => {
  it('retains 30 elementary shorts and adds 20 separately animated lessons', () => {
    expect(MOVIES.filter((m) => m.grade.startsWith('小'))).toHaveLength(30);
    expect(SECONDARY_IDS).toHaveLength(20);
    expect(SECONDARY_IDS.filter((id) => SECONDARY[id].narrated)).toHaveLength(5);
    expect(new Set(SECONDARY_IDS.map((id) => SECONDARY[id].duration)).size).toBeGreaterThan(5);
    for (const id of SECONDARY_IDS) {
      const film = MOVIE_BY_ID.get(id)!,
        chapters = chaptersFor(film.duration);
      for (const [i, ch] of chapters.entries()) {
        expect(chapterAt(ch.time, chapters)).toBe(i);
        expect(chapterAt(ch.time - 0.01, chapters)).toBe(Math.max(0, i - 1));
        expect(movieDiagram(id, ch.time)).not.toMatch(/NaN|undefined|Infinity/);
      }
      expect(motionAt((chapters[3].time + chapters[4].time) / 2, chapters)).toBe(0.5);
      const drawing = (t: number) => movieDiagram(id, t).replace(/aria-label="[^"]*"/g, '');
      expect(drawing(chapters[3].time)).not.toBe(drawing(chapters[4].time));
      expect(film.duration).toBeGreaterThan(chapters[6].time);
    }
  });
  it('compass intersections and the angle bisector have equal distances from the required endpoints', () => {
    const frame = movieDiagram('bisect-segment', 70);
    const a = vertex(frame, 'A'),
      b = vertex(frame, 'B');
    for (const id of ['P', 'Q']) {
      const p = vertex(frame, id);
      expect(distance(a, p)).toBeCloseTo(86, 2);
      expect(distance(b, p)).toBeCloseTo(86, 2);
    }
    const angleFrame = movieDiagram('bisect-angle', 66);
    const p = vertex(angleFrame, 'P'),
      o = vertex(angleFrame, 'O'),
      x = vertex(angleFrame, 'A'),
      y = vertex(angleFrame, 'B');
    expect(distance(p, x)).toBeCloseTo(distance(p, y), 2);
    expect(angle(x, o, p)).toBeCloseTo(30, 2);
    expect(angle(y, o, p)).toBeCloseTo(30, 2);
  });
  it('keeps the fixed arc under a moving vertex and pairs the proof triangles in the stated order', () => {
    for (const t of [0, 26, 30, 36, 63]) {
      const frame = movieDiagram('inscribed-angle', t);
      expect(angle(vertex(frame, 'A'), vertex(frame, 'O'), vertex(frame, 'B'))).toBeCloseTo(100, 2);
      expect(angle(vertex(frame, 'A'), vertex(frame, 'P'), vertex(frame, 'B'))).toBeCloseTo(50, 2);
    }
    const frame = movieDiagram('prove-congruence', 95);
    const a = vertex(frame, 'A'),
      b = vertex(frame, 'B'),
      c = vertex(frame, 'C'),
      d = vertex(frame, 'D');
    expect(distance(a, b)).toBeCloseTo(distance(a, d));
    expect(distance(c, b)).toBeCloseTo(distance(c, d));
    expect(angle(b, a, c)).toBeCloseTo(angle(c, a, d));
  });
});
