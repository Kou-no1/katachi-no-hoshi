import { cubeSection, sectionCoordinates, type Point3, type SectionPlane } from '../geometry/solids';

export type Box = [number, number, number];
export const boxCorners = (size: Box): Point3[] =>
  Array.from({ length: 8 }, (_, i) => [i & 1 ? size[0] : 0, i & 2 ? size[1] : 0, i & 4 ? size[2] : 0]);
export const boxEdges = Array.from({ length: 8 }, (_, i) =>
  [1, 2, 4].filter((bit) => !(i & bit)).map((bit) => [i, i | bit] as const)
).flat();
export function sliceBox(size: Box, plane: SectionPlane) {
  if (size.some((x) => !Number.isFinite(x) || x <= 0)) throw new RangeError('Positive lengths required');
  const half = size.map((x) => x / 2);
  const normal = plane.normal.map((n, i) => n * half[i]) as Box;
  const offset = plane.offset - normal.reduce((a, b) => a + b, 0);
  // Transform the equation to the canonical cube, intersect, then return to cm.
  const points = cubeSection({ normal, offset }).map((p) => p.map((n, i) => (n + 1) * half[i]) as Box);
  const flat = sectionCoordinates(points, plane);
  return { points, flat };
}
export const distance3 = (a: Point3, b: Point3) => Math.hypot(...a.map((n, i) => n - b[i]));
