import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { BOX_FACES, foldMatrices } from '../geometry/box';
import { drawingPaint } from '../geometry/paints';
import { SILHOUETTES } from '../hirosa/catalog';
import { cardArt, previewKinds } from './card-art';

describe('教材カードの図版', () => {
  it.each(previewKinds)('%s は静止画だけでも表示でき、時間とともに図形が変わる', (kind) => {
    const poster = cardArt(kind);
    expect(poster).toContain('aria-hidden="true"');
    expect(poster).toContain('viewBox="0 0 240 154"');
    const frames = [0, 0.25, 0.5, 0.75, 1].map((t) => cardArt(kind, t));
    expect(new Set(frames).size).toBe(5);
    for (const svg of [poster, ...frames]) {
      expect(svg).not.toMatch(/NaN|Infinity|<image|<video|<use|<animate|<script|href=/);
    }
    expect(cardArt(kind, -1)).toEqual(frames[0]);
    expect(cardArt(kind, 2)).toEqual(frames[4]);
    expect(cardArt(kind, NaN)).toEqual(poster);
  });
  it('ことりの見本は元教材と同じ6マスを、4・1・1マスのピースで覆う', () => {
    const rectangles = [
      ...cardArt('tiles').matchAll(
        /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)" fill="([^"]+)"/g
      ),
    ];
    const targets = rectangles.filter((rect) => rect[5] === drawingPaint.paper);
    const pieces = rectangles.filter((rect) => rect[5] !== drawingPaint.paper);
    const step = Number(targets[0][3]);
    const left = Math.min(...targets.map((rect) => Number(rect[1])));
    const top = Math.min(...targets.map((rect) => Number(rect[2])));
    const covered: string[] = [];
    for (const [, x, y, width, height] of pieces)
      for (let r = 0; r < Number(height) / step; r++)
        for (let c = 0; c < Number(width) / step; c++)
          covered.push([(Number(y) - top) / step + r, (Number(x) - left) / step + c].join(','));
    const bird = SILHOUETTES.find((picture) => picture.id === 'kotori')!;
    const expected = bird.rows.flatMap((row, r) =>
      [...row].flatMap((cell, c) => (cell === '#' ? [[r, c].join(',')] : []))
    );
    expect(pieces.map((rect) => (Number(rect[3]) * Number(rect[4])) / step ** 2).sort()).toEqual([
      1, 1, 4,
    ]);
    expect(covered.sort()).toEqual(expected.sort());
  });
  it.each([0, 0.2, 0.5, 0.8, 1])('展開図の全24頂点がはこづくり研究所と同じ折り方になる（%s）', (t) => {
    type Pair = [number, number];
    const faces = new Map<number, Pair[]>();
    for (const m of cardArt('net', t).matchAll(/<polygon points="([^"]+)"[^>]* data-face="(\d+)"/g)) {
      faces.set(
        Number(m[2]),
        m[1].split(' ').map((v) => v.split(',').map(Number) as Pair)
      );
    }
    expect(faces.size).toBe(6);
    const reference = foldMatrices(t);
    const corners = [
      [-0.5, -0.5],
      [0.5, -0.5],
      [0.5, 0.5],
      [-0.5, 0.5],
    ];
    // Recover the affine camera from the base and one corner on its right-hand hinge.
    // This validates the fold independently of its framing, camera angle, and zoom.
    const [origin, xEnd, , yEnd] = faces.get(1)!;
    const right = new Vector3(0.5, -0.5, 0).applyMatrix4(reference.get(2)!);
    for (const axis of [0, 1]) {
      const dx = xEnd[axis] - origin[axis],
        dy = yEnd[axis] - origin[axis];
      const base = (x: number, y: number) => origin[axis] + (x + 0.5) * dx + (y + 0.5) * dy;
      const dz = t === 0 ? 0 : (faces.get(2)![1][axis] - base(right.x, right.y)) / right.z;
      for (const face of BOX_FACES)
        for (const [i, [x, y]] of corners.entries()) {
          const p = new Vector3(x, y, 0).applyMatrix4(reference.get(face.id)!);
          expect(Math.abs(base(p.x, p.y) + p.z * dz - faces.get(face.id)![i][axis])).toBeLessThan(0.1);
        }
    }
  });
});
