import { it, expect } from 'vitest';
import { boxCorners, boxEdges, distance3, sliceBox } from './model';
it('unfolds the same cut at the same physical distances', () => {
  const size: [number, number, number] = [3, 4, 12],
    v = boxCorners(size);
  expect(boxEdges).toHaveLength(12);
  expect(distance3(v[0], v[7])).toBe(13);
  for (const normal of [
    [1, 1, 1],
    [0, 1, 0],
    [1, -2, 3],
  ] as [number, number, number][]) {
    const offset = normal.reduce((s, n, i) => s + (n * size[i]) / 2, 0);
    const { points, flat } = sliceBox(size, { normal, offset });
    expect(points.length).toBeGreaterThanOrEqual(3);
    points.forEach((p, i) => {
      expect(p.reduce((s, n, j) => s + n * normal[j], 0)).toBeCloseTo(offset);
      const j = (i + 1) % points.length;
      expect(Math.hypot(flat[i][0] - flat[j][0], flat[i][1] - flat[j][1])).toBeCloseTo(
        distance3(p, points[j])
      );
    });
  }
  expect(sliceBox(size, { normal: [1, 0, 0], offset: 20 }).points).toHaveLength(0);
});
