import type { Figure } from '../junior/figures';

export type LabKind =
  | 'trig'
  | 'triangle'
  | 'circle'
  | 'line'
  | 'integral'
  | 'vector'
  | 'conic'
  | 'complex'
  | 'space';

export type Answer =
  | { kind: 'scalar'; value: string }
  | { kind: 'tuple' | 'set'; values: string[] }
  | { kind: 'approx'; value: number; tolerance: number }
  | { kind: 'choice'; value: string; choices: string[] }
  | { kind: 'proof'; reference: string };

export interface SeniorQuestion {
  given: string;
  ask: string;
  figure: Figure;
  answer: Answer;
  hint: string;
  reason: string;
  unit?: string;
}
export interface SeniorFamily {
  id: string;
  title: string;
  topic: string;
  prerequisites: string[];
  lab: LabKind;
  workshop?: string;
  assessment?: 'graded' | 'self';
  make: (seed: number) => SeniorQuestion;
}
