import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import {
  canonicalNet,
  correspondingFeatures,
  faceCorners,
  hexominoes,
  inspectNet,
  NET_ATLAS,
  type Cell,
} from './net-atlas';
import { foldMatrices, type FaceId } from './box';

describe('all free hexominoes', () => {
  it('recovers the 35 shapes and exactly 11 distinct cube nets', () => {
    const all = hexominoes();
    expect(all).toHaveLength(35);
    expect(all.filter((cells) => inspectNet(cells).valid)).toHaveLength(11);
    expect(NET_ATLAS).toHaveLength(11);
    const identity = NET_ATLAS.map((n) => canonicalNet(n.cells));
    expect(new Set(identity).size).toBe(11);
    for (const n of NET_ATLAS) {
      const mirror: Cell[] = n.cells.map(([x, y]) => [6 - y, 9 - x]);
      expect(canonicalNet(mirror)).toBe(canonicalNet(n.cells));
      expect(inspectNet(mirror).valid).toBe(true);
    }
  });
  it('rejects disconnected, overlapping, duplicate and cyclic figures', () => {
    expect(
      inspectNet([
        [0, 0],
        [1, 0],
        [2, 0],
        [0, 1],
        [1, 1],
        [2, 1],
      ])
    ).toEqual({ valid: false, reason: 'loop' });
    expect(
      inspectNet([
        [0, 0],
        [1, 0],
        [2, 0],
        [3, 0],
        [4, 0],
        [5, 0],
      ])
    ).toEqual({ valid: false, reason: 'overlap' });
    expect(
      inspectNet([
        [0, 0],
        [1, 0],
        [2, 0],
        [9, 0],
        [9, 1],
        [9, 2],
      ])
    ).toEqual({ valid: false, reason: 'disconnected' });
    expect(
      inspectNet([
        [0, 0],
        [0, 0],
        [1, 0],
        [2, 0],
        [3, 0],
        [4, 0],
      ]).valid
    ).toBe(false);
  });
  it('pairs every edge and joins three corners at each of the eight cube vertices', () => {
    for (const net of NET_ATLAS) {
      const vertices = new Map<string, number>();
      for (const [face, matrix] of foldMatrices(1, net.faces)) {
        for (let i = 0; i < 4; i++) {
          const pos = new Vector3(...faceCorners[i], 0).applyMatrix4(matrix);
          const code = pos
            .toArray()
            .map((n) => Math.round(n * 2))
            .join(',');
          vertices.set(code, 1 + (vertices.get(code) ?? 0));
          expect(
            correspondingFeatures(net.faces, { type: 'edge', face: face as FaceId, index: i })
          ).toHaveLength(2);
          expect(
            correspondingFeatures(net.faces, { type: 'corner', face: face as FaceId, index: i })
          ).toHaveLength(3);
        }
      }
      expect(vertices.size).toBe(8);
      expect([...vertices.values()]).toEqual(Array(8).fill(3));
    }
  });
});
