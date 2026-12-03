import type { Figure } from './figures';
export interface Question {
  given: string;
  ask: string;
  figure: Figure;
  answer: string;
  choices?: string[];
  unit: string;
  principle: string;
  hint: string;
  reasoning: string;
  alternate?: string;
}
export interface Variant {
  seed: number;
  tier: number;
  k: number;
  flip: boolean;
}
export type Factory = (v: Variant) => Question;
export function num(
  figure: Figure,
  given: string,
  ask: string,
  answer: number,
  unit: string,
  principle: string,
  hint: string,
  reasoning: string
): Question {
  if (!Number.isFinite(answer)) throw new Error('Invalid numeric geometry problem');
  return { figure, given, ask, answer: String(+answer.toFixed(6)), unit, principle, hint, reasoning };
}
export function choice(
  figure: Figure,
  given: string,
  ask: string,
  right: string,
  wrong: string[],
  principle: string,
  hint: string,
  reasoning: string,
  seed: number
): Question {
  const choices = [...new Set([right, ...wrong])];
  if (choices.length < 3) throw new Error('A geometry choice needs distinct answers');
  const i = (seed * 5 + 1) % choices.length;
  return {
    figure,
    given,
    ask,
    answer: right,
    choices: [...choices.slice(i), ...choices.slice(0, i)],
    unit: '',
    principle,
    hint,
    reasoning,
  };
}
export function matches(q: Question, raw: string) {
  if (q.choices) return raw === q.answer;
  const clean = raw.normalize('NFKC').trim().replace(/−/g, '-');
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:\s*\/\s*[+-]?\d+(?:\.\d*)?)?$/.test(clean)) return false;
  const [a, b = '1'] = clean.split('/').map((x) => x.trim());
  return Number(b) !== 0 && Math.abs(Number(a) / Number(b) - Number(q.answer)) < 1e-7;
}
