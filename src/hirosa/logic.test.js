import { test } from 'vitest';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import * as logic from './logic';
import { SHAPES, SILHOUETTES, BLOCK_SETS, COLORS } from './catalog';
import {
  orientations,
  cellsOf,
  regionOf,
  canPlace,
  positionsIn,
  place,
  nearestSpot,
  tileRegion,
  mulberry32,
  createRound,
  spotsFor,
  putPiece,
} from './logic';

test('15種類から回転の重複を除いた37通りができ、広さごとに色が決まる', () => {
  assert.equal(Object.keys(SHAPES).length, 15);
  const all = Object.values(SHAPES).flatMap(orientations);
  assert.equal(all.length, 37);
  assert.equal(new Set(all.map((shape) => shape.join('/'))).size, 37);
  for (const shape of all) assert.ok(COLORS[cellsOf(shape).length]);
  assert.equal(orientations(SHAPES.o4).length, 1);
  assert.equal(orientations(SHAPES.l3).length, 4);
});

test('各レベル4枚の絵は、指定の大きさでつながり、目が絵の中にある', () => {
  const sizes = { 1: [4, 8], 2: [8, 14], 3: [12, 24] };
  assert.equal(new Set(SILHOUETTES.map((picture) => picture.id)).size, 12);
  for (const level of [1, 2, 3]) {
    const pictures = SILHOUETTES.filter((picture) => picture.level === level);
    assert.equal(pictures.length, 4);
    for (const { rows, eye, move, id } of pictures) {
      assert.ok(rows.length <= 7 && rows[0].length <= 7, id);
      assert.ok(
        rows.every((line) => /^[.#]+$/.test(line) && line.length === rows[0].length),
        id
      );
      assert.ok(['jump', 'sway', 'swim'].includes(move), id);
      const cells = cellsOf(rows);
      assert.ok(sizes[level][0] <= cells.length && cells.length <= sizes[level][1], id);
      const region = regionOf(rows);
      for (const [r, c] of eye) assert.ok(region.has(r + ',' + c), id);
      const queue = [cells[0]];
      const visited = new Set();
      for (const [r, c] of queue) {
        const key = r + ',' + c;
        if (visited.has(key) || !region.has(key)) continue;
        visited.add(key);
        queue.push([r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]);
      }
      assert.deepEqual(visited, region, id);
    }
  }
});

test('ことりの点線は2×2と1マス2こ。違う点線や絵の外には置けない', () => {
  const bird = SILHOUETTES.find((picture) => picture.id === 'kotori');
  const rng = mulberry32(4);
  const round = createRound(bird, rng);
  assert.deepEqual(
    tileRegion(round.region).map((tile) => tile.shape),
    [SHAPES.o4, SHAPES.o1, SHAPES.o1]
  );
  assert.deepEqual(round.tray, [SHAPES.o4, SHAPES.o1, SHAPES.o1]);
  assert.deepEqual(spotsFor(round, SHAPES.o4), [{ r: 0, c: 1 }]);
  assert.deepEqual(spotsFor(round, SHAPES.o1), [
    { r: 1, c: 0 },
    { r: 2, c: 1 },
  ]);
  assert.equal(putPiece(round, 1, 0, 1, rng), round);
  assert.equal(putPiece(round, 1, 0, 0, rng), round);
  const afterSquare = putPiece(round, 0, 0, 1, rng);
  assert.equal(afterSquare.region.size, 2);
  assert.deepEqual(afterSquare.tray, [SHAPES.o1, SHAPES.o1, SHAPES.o1]);
  const oneLeft = putPiece(afterSquare, 2, 1, 0, rng);
  assert.equal(putPiece(oneLeft, 0, 1, 0, rng), oneLeft);
  for (const slot of [0, 1, 2]) {
    assert.equal(putPiece(oneLeft, slot, 2, 1, rng).region.size, 0);
  }
  assert.equal(round.region.size, 6);
  assert.equal(round.board.flat().filter(Boolean).length, 0);
});

test('左上が空の形を置ける位置もすべて見つかり、置いた記録を保てる', () => {
  const region = regionOf(['.#.', '###', '.#.']);
  const shape = ['.#', '##'];
  assert.deepEqual(positionsIn(region, shape), [{ r: 0, c: 0 }]);
  assert.equal(canPlace(region, shape, 0, 0), true);
  assert.equal(canPlace(region, shape, -1, 0), false);
  const board = Array.from({ length: 3 }, () => Array(3).fill(null));
  assert.equal(place(board, region, shape, 1, 0, 1), null);
  const placed = place(board, region, shape, 0, 0, 1);
  assert.deepEqual(placed.board[0][1], { piece: 1, size: 3 });
  assert.equal(placed.board[0][0], null);
  assert.deepEqual(placed.region, new Set(['1,2', '2,1']));
  assert.equal(canPlace(placed.region, shape, 0, 0), false);
});

test('最寄りの位置へのすいつきは1マス以内に限る', () => {
  const spots = [
    { r: 0, c: 1 },
    { r: 2, c: 1 },
  ];
  assert.deepEqual(nearestSpot(spots, 1.15, 1.1), spots[1]);
  assert.deepEqual(nearestSpot(spots, 0, 2), spots[0]);
  assert.equal(nearestSpot(spots, 0, 2.01), null);
  assert.equal(nearestSpot(spots, 0.8, 1.8), null);
  assert.equal(nearestSpot([], 0, 0), null);
});

test('種を変えた500回の遊びで、手元の3こが毎回置け、12枚すべてで最後までうまる', () => {
  const allowed = Object.fromEntries(
    Object.entries(BLOCK_SETS).map(([level, ids]) => [
      level,
      new Set(ids.flatMap((id) => orientations(SHAPES[id])).map((shape) => shape.join('/'))),
    ])
  );
  const visited = new Set();
  for (let seed = 0; seed < 500; seed++) {
    const rng = mulberry32(seed);
    const picture = SILHOUETTES[seed % SILHOUETTES.length];
    visited.add(picture.id);
    let round = createRound(picture, rng);
    while (round.region.size) {
      assert.equal(round.tray.length, 3);
      const options = round.tray.map((shape) => {
        assert.ok(allowed[picture.level].has(shape.join('/')));
        const spots = spotsFor(round, shape);
        assert.ok(spots.length > 0, picture.id + ' seed=' + seed);
        return spots;
      });
      const slot = Math.floor(rng() * 3);
      const { r, c } = options[slot][Math.floor(rng() * options[slot].length)];
      const after = putPiece(round, slot, r, c, rng);
      assert.equal(after.region.size, round.region.size - cellsOf(round.tray[slot]).length);
      assert.equal(after.piece, round.piece + 1);
      round = after;
    }
    assert.deepEqual(round.tray, []);
    picture.rows.forEach((line, r) =>
      Array.from(line, (cell, c) => {
        assert.equal(Boolean(round.board[r][c]), cell === '#');
      })
    );
  }
  assert.equal(visited.size, 12);
}, 60_000);

test('同じ種で同じ手元から遊び始められる', () => {
  const picture = SILHOUETTES.find((shape) => shape.id === 'neko');
  assert.deepEqual(createRound(picture, mulberry32(123)), createRound(picture, mulberry32(123)));
});

// Expected traces from the original, unmodified CommonJS modules in the supplied ZIP.
// Each digest covers trays, choices, placements, remaining areas and the final board.
const originalTraces = {
  kotori: '1b98da5f722838f6e546330c0d88fc1a9f718734ce064385e8fc62a2208263e5',
  katatsumuri: 'e7bdbfc30ce877c6f1a4bea217b05a2751113cbacc5007d40b6cec3b95f4c67c',
  usagi: '523f44a29626309fff4455a9a7c9bbca773090f5497684dba37d37fec13259fb',
  hiyoko: '17398e8020106818a5404d023f01603d23f4c9e7f298559e5b7a76fc566f113e',
  sakana: 'e21f0e9db66e2182f777401c1585062c8aca2d955c2b81da22b521f31a55d633',
  kame: '9d3dcb06587b1e114bee91a72aaf6cc7180b6280941bab3879cae84d30eefcf2',
  chouchou: '9cf1390b12b72605b7ff9e8e4d01c417c4463f739dc8c8b36b8c0ffc6c5e46bc',
  pengin: '332472967ca0547b4500a827522c0129af0c1b62941b4cb2409087c071c42d14',
  neko: 'd5712ef6d0d321efe3f7bc48747927194fe5ebf80dd0dde4e6561dc841053e8f',
  kujira: '8032831f1f38a5c263099936320aaab124c9350794298e56878d454bb6e32ea5',
  kirin: 'f53daf8b345103b5570c91c7dce4402ac2aa1b7791785cfb3f694b5e848ef55a',
  zou: '0c06040e14a4ca985d8269c94fb97f03fd0dd3e9f1990cf54787e08c35d10d58',
};
function digest(picture, seeds) {
  const hash = crypto.createHash('sha256');
  for (const seed of seeds) {
    const rng = logic.mulberry32(seed);
    let round = logic.createRound(picture, rng);
    while (round.region.size) {
      hash.update(JSON.stringify(round.tray));
      const slot = Math.floor(rng() * 3);
      const spots = logic.spotsFor(round, round.tray[slot]);
      const spot = spots[Math.floor(rng() * spots.length)];
      hash.update(JSON.stringify([slot, spot, round.region.size]));
      round = logic.putPiece(round, slot, spot.r, spot.c, rng);
    }
    hash.update(JSON.stringify(round.board));
  }
  return hash.digest('hex');
}

test('12枚すべてで元アプリと同じ種・操作列の結果になる', () => {
  for (const picture of SILHOUETTES) {
    assert.equal(digest(picture, [0, 123, 20261202]), originalTraces[picture.id]);
  }
});
