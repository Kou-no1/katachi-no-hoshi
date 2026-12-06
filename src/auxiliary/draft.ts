import { TOOLS, type Construction, type Tool } from './engine';
import type { AuxProblem } from './types';

export interface AuxiliaryDraft {
  phase: 'predict' | 'draw' | 'answer';
  commands: Construction[];
  prediction: number;
  discovery: number;
  result: string;
  forecast: string;
  forecastDraft: string;
  observation: string;
  hints: number;
  referenceShown: boolean;
  self: boolean;
}

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown, limit: number) => typeof value === 'string' ? value.slice(0, limit) : '';
const index = (value: unknown, count: number) =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < count ? value : -1;

function construction(value: unknown): Construction | undefined {
  if (!record(value) || typeof value.tool !== 'string' || !Object.hasOwn(TOOLS, value.tool)) return;
  const tool = value.tool as Tool;
  const refs: unknown = value.refs;
  if (!Array.isArray(refs) || refs.length !== TOOLS[tool].needs.length ||
      !refs.every(ref => typeof ref === 'string' && ref.length <= 160)) return;
  const fraction = value.fraction;
  return { tool, refs, fraction: typeof fraction === 'number' && fraction >= 0 && fraction <= 1 ? fraction : undefined };
}

export function restoreAuxiliaryDraft(raw: unknown, problem: AuxProblem): AuxiliaryDraft | undefined {
  if (!record(raw) || (raw.phase !== 'predict' && raw.phase !== 'draw' && raw.phase !== 'answer')) return;
  const result = text(raw.result, 80);
  return {
    phase: raw.phase,
    commands: Array.isArray(raw.commands)
      ? raw.commands.slice(0, 64).map(construction).filter(command => command !== undefined) : [],
    prediction: index(raw.prediction, problem.predictionOptions.length),
    discovery: index(raw.discovery, problem.discoveryOptions.length),
    result: problem.choices && !problem.choices.includes(result) ? '' : result,
    forecast: text(raw.forecast, 120),
    forecastDraft: text(raw.forecastDraft, 120),
    observation: text(raw.observation, 240),
    hints: Math.max(0, index(raw.hints, 4)),
    referenceShown: raw.referenceShown === true,
    self: raw.self === true && raw.referenceShown === true,
  };
}
