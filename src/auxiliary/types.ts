import type { Diagram } from '../geometry/diagram';

export interface AuxSolution {
  segments: [string, string][];
  reason: string;
  /** This worked example may also be realized by any full altitude between these bases. */
  heightBetween?: [[string, string], [string, string]];
}
export interface AuxProblem {
  diagram: Diagram;
  prompt: string;
  prediction: string;
  predictionOptions: string[];
  predictionIndex: number;
  hints: [string, string, string];
  discovery: string;
  discoveryOptions: string[];
  discoveryIndex: number;
  answer: string;
  choices?: string[];
  unit?: string;
  explanation: string;
  solutions: AuxSolution[];
  givens: string[];
}
