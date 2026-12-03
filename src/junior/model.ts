import { grade1 } from './grade1';
import { grade2 } from './grade2';
import { grade3 } from './grade3';
import { juniorSeed } from './catalog';
import type { Question } from './types';
const factories = { ...grade1, ...grade2, ...grade3 };
export function juniorQuestion(id: string, seed: number): Question {
  const key = id.startsWith('jr-') ? id.slice(3) : '';
  if (!Object.hasOwn(factories, key)) throw new Error('Unknown junior geometry task: ' + id);
  const n = juniorSeed(seed);
  return factories[key]({ seed: n, tier: Math.floor(n / 2), k: n + 1, flip: n % 2 === 1 });
}
