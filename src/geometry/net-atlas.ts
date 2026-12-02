import { Vector3 } from 'three';
import { BOX_FACES, CUBE_NETS, foldMatrices, type BoxFace, type FaceId, type Hinge } from './box';

export type Cell = readonly [number, number];
const directions: ReadonlyArray<[number, number, Hinge]> = [
  [1, 0, 'right'],
  [0, 1, 'up'],
  [-1, 0, 'left'],
  [0, -1, 'down'],
];
const key = ([x, y]: Cell) => x + ',' + y;
function normalize(cells: Cell[]): Cell[] {
  const minX = Math.min(...cells.map((c) => c[0])),
    minY = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]): Cell => [x - minX, y - minY]).sort(([x, y], [u, v]) => x - u || y - v);
}

/** Identify a free polyomino up to translation, the four quarter turns, and reflection. */
export function canonicalNet(cells: Cell[]): string {
  const forms: string[] = [];
  for (const flip of [1, -1]) {
    let rotated = cells.map(([x, y]): Cell => [flip * x, y]);
    for (let turn = 0; turn < 4; turn++) {
      forms.push(normalize(rotated).map(key).join(';'));
      rotated = rotated.map(([x, y]) => [-y, x]);
    }
  }
  return forms.sort()[0];
}
export function hexominoes(): Cell[][] {
  let generation: Cell[][] = [[[0, 0]]];
  for (let count = 1; count < 6; count++) {
    const next = new Map<string, Cell[]>();
    for (const cells of generation) {
      const occupied = new Set(cells.map(key));
      for (const [x, y] of cells)
        for (const [dx, dy] of directions) {
          const added: Cell = [x + dx, y + dy];
          if (occupied.has(key(added))) continue;
          const grown = [...cells, added];
          const id = canonicalNet(grown);
          if (!next.has(id)) next.set(id, normalize(grown));
        }
    }
    generation = [...next.values()];
  }
  return generation;
}
export type NetInspection =
  | { valid: false; reason: 'count' | 'disconnected' | 'loop' | 'overlap' }
  | { valid: true; faces: BoxFace[]; cells: Cell[] };
export function inspectNet(input: Cell[]): NetInspection {
  if (
    input.length !== 6 ||
    input.some((c) => !c.every(Number.isSafeInteger)) ||
    new Set(input.map(key)).size !== 6
  )
    return { valid: false, reason: 'count' };
  const start = normalize(input);
  // Keep planar axes consistent with the existing fold model (+y points up).
  const neighbors = new Set(start.map(key));
  const cells: Cell[] = [start[0]];
  const faces: BoxFace[] = [{ ...BOX_FACES[0] }];
  const seen = new Set([key(start[0])]);
  let edges = 0;
  for (let i = 0; i < cells.length; i++) {
    const [x, y] = cells[i];
    for (const [dx, dy, hinge] of directions) {
      const to: Cell = [x + dx, y + dy],
        id = key(to);
      if (!neighbors.has(id)) continue;
      edges++;
      if (seen.has(id)) continue;
      seen.add(id);
      const next = cells.length;
      faces.push({ ...BOX_FACES[next], parent: faces[i].id, hinge });
      cells.push(to);
    }
  }
  if (seen.size !== input.length) return { valid: false, reason: 'disconnected' };
  if (edges / 2 !== 5) return { valid: false, reason: 'loop' };
  const orientation = new Set<string>();
  for (const matrix of foldMatrices(1, faces).values()) {
    orientation.add(new Vector3(0, 0, 1).transformDirection(matrix).toArray().map(Math.round).join(','));
  }
  return orientation.size === 6 ? { valid: true, faces, cells } : { valid: false, reason: 'overlap' };
}
export function planarCells(faces: readonly BoxFace[]): Cell[] {
  return [...foldMatrices(0, faces).values()].map((m) => {
    const p = new Vector3().applyMatrix4(m);
    return [Math.round(p.x), Math.round(p.y)];
  });
}
export const NET_ATLAS = (() => {
  const originals = CUBE_NETS.map((net) => ({ ...net, cells: normalize(planarCells(net.faces)) }));
  const known = new Set(originals.map((net) => canonicalNet(net.cells)));
  for (const cells of hexominoes()) {
    const code = canonicalNet(cells);
    if (known.has(code)) continue;
    const inspected = inspectNet(cells);
    if (inspected.valid) {
      const number = originals.length + 1;
      originals.push({ id: 'net-' + number, name: '折り方 ' + number, cells, faces: inspected.faces });
      known.add(code);
    }
  }
  return originals;
})();

export const faceCorners = [
  [-0.5, -0.5],
  [0.5, -0.5],
  [0.5, 0.5],
  [-0.5, 0.5],
] as const;
export type Feature = { face: FaceId; type: 'edge' | 'corner'; index: number };
export function correspondingFeatures(faces: readonly BoxFace[], source: Feature): Feature[] {
  const matrices = foldMatrices(1, faces);
  const point = (id: FaceId, i: number) =>
    new Vector3(...faceCorners[i], 0)
      .applyMatrix4(matrices.get(id)!)
      .toArray()
      .map((n) => Math.round(n * 2))
      .join(',');
  const signature = (id: FaceId, i: number) =>
    source.type === 'corner' ? point(id, i) : [point(id, i), point(id, (i + 1) % 4)].sort().join('|');
  const match = signature(source.face, source.index);
  return faces.flatMap((f) =>
    faceCorners.flatMap((_, i) =>
      signature(f.id, i) === match ? [{ face: f.id, type: source.type, index: i }] : []
    )
  );
}
