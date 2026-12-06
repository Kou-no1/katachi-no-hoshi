import { SHAPES, BLOCK_SETS, type Silhouette, type Shape } from './catalog';
export interface Spot {
  r: number;
  c: number;
}
export interface Tile extends Spot {
  shape: Shape;
}
export type Board = ({ piece: number; size: number } | null)[][];
type Rng = () => number;
export interface Round {
  silhouette: Silhouette;
  board: Board;
  region: Set<string>;
  tiles: Tile[];
  tray: (Shape | null)[];
  piece: number;
}

/** Saved rounds use the decimal representation of an unsigned 32-bit seed. */
export function parseRoundSeed(value?: string | null): number | undefined {
  if (!value || !/^(0|[1-9]\d{0,9})$/.test(value)) return undefined;
  const seed = Number(value);
  return seed <= 0xffffffff ? seed : undefined;
}

export function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function cellsOf(shape: Shape): number[][] {
  const cells: number[][] = [];
  shape.forEach((line, r) => {
    for (let c = 0; c < line.length; c++) {
      if (line[c] === '#') cells.push([r, c]);
    }
  });
  return cells;
}

export function orientations(shape: Shape): Shape[] {
  const unique = new Map<string, Shape>();
  let current = shape;
  for (let turn = 0; turn < 4; turn++) {
    const key = current.join('/');
    if (unique.has(key)) break;
    unique.set(key, current);
    const bottomToTop = current.slice().reverse();
    current = Array.from(current[0], (_, c) => bottomToTop.map((line) => line[c]).join(''));
  }
  return [...unique.values()];
}

const variants = Object.fromEntries(
  Object.entries(SHAPES).map(([id, shape]) => [id, orientations(shape)])
);

export function regionOf(shape: Shape) {
  return new Set(cellsOf(shape).map(([r, c]) => r + ',' + c));
}

function fits(region: Set<string>, cells: number[][], r: number, c: number) {
  return cells.every(([dr, dc]) => region.has(r + dr + ',' + (c + dc)));
}

export function canPlace(region: Set<string>, shape: Shape, r: number, c: number) {
  return fits(region, cellsOf(shape), r, c);
}

export function positionsIn(region: Set<string>, shape: Shape): Spot[] {
  const cells = cellsOf(shape);
  // The top-left corner of an L or T can be empty. Anchor on its first filled cell.
  const [anchorR, anchorC] = cells[0];
  const result = [];
  for (const key of region) {
    const [cellR, cellC] = key.split(',').map(Number);
    const r = cellR - anchorR;
    const c = cellC - anchorC;
    if (fits(region, cells, r, c)) result.push({ r, c });
  }
  return result;
}

export function place(
  board: Board,
  region: Set<string>,
  shape: Shape,
  r: number,
  c: number,
  piece: number
) {
  const cells = cellsOf(shape);
  if (!fits(region, cells, r, c)) return null;
  const nextBoard = board.map((row) => row.slice());
  const nextRegion = new Set(region);
  for (const [dr, dc] of cells) {
    nextBoard[r + dr][c + dc] = { piece, size: cells.length };
    nextRegion.delete(r + dr + ',' + (c + dc));
  }
  return { board: nextBoard, region: nextRegion };
}

export function nearestSpot(spots: Spot[], r: number, c: number, radius = 1) {
  let nearest = null;
  let shortest = Infinity;
  for (const spot of spots) {
    const distance = (spot.r - r) ** 2 + (spot.c - c) ** 2;
    if (distance <= radius * radius && distance < shortest) {
      nearest = spot;
      shortest = distance;
    }
  }
  return nearest;
}

export function tileRegion(region: Set<string>): Tile[] {
  const remaining = new Set(region);
  const tiles = [];
  const shapes = BLOCK_SETS[1]
    .flatMap((id) => variants[id])
    .sort((a, b) => cellsOf(b).length - cellsOf(a).length);
  for (const shape of shapes) {
    const cells = cellsOf(shape);
    for (const { r, c } of positionsIn(remaining, shape)) {
      if (!fits(remaining, cells, r, c)) continue;
      tiles.push({ shape, r, c });
      for (const [dr, dc] of cells) remaining.delete(r + dr + ',' + (c + dc));
    }
  }
  return tiles;
}

export function spotsFor(round: Round, shape: Shape): Spot[] {
  if (round.silhouette.level !== 1) return positionsIn(round.region, shape);
  const signature = shape.join('/');
  return round.tiles
    .filter(
      (tile) => tile.shape.join('/') === signature && canPlace(round.region, shape, tile.r, tile.c)
    )
    .map(({ r, c }) => ({ r, c }));
}

function weightedChoice<T>(options: T[], weight: (option: T) => number, rng: Rng) {
  let ticket = rng() * options.reduce((total, option) => total + weight(option), 0);
  for (const option of options) {
    ticket -= weight(option);
    if (ticket < 0) return option;
  }
  return options[options.length - 1];
}

export function refillTray(round: Round, rng: Rng) {
  if (!round.region.size) return [];
  const tray = round.tray.map((shape) => (shape && spotsFor(round, shape).length ? shape : null));
  if (round.silhouette.level === 1) {
    const available = round.tiles.filter((tile) => canPlace(round.region, tile.shape, tile.r, tile.c));
    // Reserve the matching outlines for pieces already in hand, when possible.
    const unreserved = available.slice();
    for (const shape of tray) {
      if (!shape) continue;
      const match = unreserved.findIndex((tile) => tile.shape.join('/') === shape.join('/'));
      if (match >= 0) unreserved.splice(match, 1);
    }
    return tray.map((shape) => {
      if (shape) return shape;
      const choices = unreserved.length ? unreserved : available;
      const tile = weightedChoice(choices, (choice) => cellsOf(choice.shape).length, rng);
      if (unreserved.length) unreserved.splice(unreserved.indexOf(tile), 1);
      return tile.shape;
    });
  }

  const families = BLOCK_SETS[round.silhouette.level]
    .map((id) => variants[id].filter((shape) => positionsIn(round.region, shape).length))
    .filter((family) => family.length);
  return tray.map((shape) => {
    if (shape) return shape;
    // Weight the type by its area, then choose among its playable orientations.
    const family = weightedChoice(families, (group) => cellsOf(group[0]).length, rng);
    return family[Math.floor(rng() * family.length)];
  });
}

export function createRound(silhouette: Silhouette, rng: Rng): Round {
  const region = regionOf(silhouette.rows);
  const tiles = silhouette.level === 1 ? tileRegion(region) : [];
  const tray: Round['tray'] = [null, null, null];
  if (tiles.length <= tray.length)
    tiles.forEach((tile, i) => {
      tray[i] = tile.shape;
    });
  const round = {
    silhouette,
    region,
    board: silhouette.rows.map((line) => Array(line.length).fill(null)),
    tiles,
    tray,
    piece: 0,
  };
  return { ...round, tray: refillTray(round, rng) };
}

export function putPiece(round: Round, slot: number, r: number, c: number, rng: Rng): Round {
  const shape = round.tray[slot];
  if (!shape || !spotsFor(round, shape).some((spot) => spot.r === r && spot.c === c)) return round;
  const piece = round.piece + 1;
  const tray = round.tray.slice();
  tray[slot] = null;
  const placed = place(round.board, round.region, shape, r, c, piece);
  if (!placed) return round;
  const next = { ...round, ...placed, piece, tray };
  return { ...next, tray: refillTray(next, rng) };
}
