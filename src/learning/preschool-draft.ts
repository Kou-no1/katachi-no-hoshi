import type { Block } from '../geometry/blocks';
import { CONSTRUCTION_LIMITS, matchConstruction } from '../geometry/construction';
import { transformPolygon, type PiecePose } from '../geometry/puzzle';
import { initialState, type PlayState } from './render';
import type { LearningTask } from './types';

const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const index = (value: unknown, count: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < count;
const gridCoordinate = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value * 2) && value >= -1.5 && value <= 7.5;
const validPose = (value: unknown): value is PiecePose =>
  record(value) && gridCoordinate(value.x) && gridCoordinate(value.y) &&
  typeof value.rotation === 'number' && index(value.rotation / 90, 4);
const validBlock = (value: unknown): value is Block =>
  record(value) && index(value.x, CONSTRUCTION_LIMITS.width) &&
  index(value.y, CONSTRUCTION_LIMITS.height) && index(value.z, CONSTRUCTION_LIMITS.depth);

export function restorePreschoolDraft(task: LearningTask, value: unknown): PlayState | undefined {
  if (!record(value)) return;
  const state = initialState(task);
  state.hint = value.hint === 1 || value.hint === 2 ? value.hint : 0;
  state.aligned = task.kind === 'length' && value.aligned === true;
  state.units = task.kind === 'length' && value.units === true;
  state.normalized = task.kind === 'shape' && value.normalized === true;
  state.support = value.support === true || state.aligned || state.units || state.normalized;

  if (task.kind === 'position') {
    const cell = value.cell;
    if (index(cell, task.size ** 2) && !task.anchors.some(anchor => anchor.cell === cell)) state.cell = cell;
  } else if (task.kind === 'compose') {
    const poses = value.poses;
    if (!Array.isArray(poses) || poses.length !== task.pieces.length || !poses.every(validPose)) return;
    if (!poses.every((pose, i) => transformPolygon(task.pieces[i].points, pose)
      .every(point => point.x >= -1.5 && point.x <= 7.5 && point.y >= -1.5 && point.y <= 7.5))) return;
    state.poses = poses.map(({ x, y, rotation }) => ({ x, y, rotation }));
    if (index(value.piece, state.poses.length)) state.piece = value.piece;
  } else if (task.kind === 'build') {
    const blocks = value.blocks;
    const { width, depth, height } = CONSTRUCTION_LIMITS;
    if (!Array.isArray(blocks) || blocks.length > width * depth * height || !blocks.every(validBlock) ||
      !matchConstruction(blocks, blocks).matches) return;
    state.blocks = blocks.map(({ x, y, z }) => ({ x, y, z }));
    if (value.view === 'diagonal' || value.view === 'front' || value.view === 'side' || value.view === 'top')
      state.view = value.view;
    if (value.action === 'remove') state.action = 'remove';
  } else {
    const count = task.kind === 'length' ? task.rods.length : task.options.length;
    if (index(value.choice, count)) state.choice = value.choice;
  }
  return state;
}
