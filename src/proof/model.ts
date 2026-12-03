import type { Diagram } from '../geometry/diagram';

export interface Fact {
  id: string;
  text: string;
  entities: string[];
}
export interface Rule {
  id: string;
  name: string;
  needs: string[];
  yields: string;
  /** The listed triangles determine a bijection, not a single required spelling. */
  pair?: [string, string];
}
export interface ProofTask {
  id: string;
  title: string;
  prompt: string;
  plain: string;
  diagram: Diagram;
  facts: Fact[];
  givens: string[];
  goal: string;
  rules: Rule[];
  route: string[];
  pairSelection: [string, string];
  focusText: string;
  vertex: { ask: string; choices: string[]; answer: string };
  theorem: { ask: string; choices: string[]; answer: string };
}
export interface Step {
  rule: string;
  claim: string;
  needs: string[];
  pair?: [string, string];
}
export const fact = (id: string, text: string, entities: string[]): Fact => ({ id, text, entities });
export const rule = (
  id: string,
  name: string,
  needs: string[],
  yields: string,
  pair?: [string, string]
): Rule => ({ id, name, needs, yields, pair });

export function validPair(expected: [string, string], entered: [string, string]) {
  const clean = (s: string) =>
    s
      .normalize('NFKC')
      .toUpperCase()
      .replace(/[△Δ\s]/gu, '');
  const [a, b] = entered.map(clean);
  if (a.length !== 3 || b.length !== 3 || new Set(a).size !== 3 || new Set(b).size !== 3)
    return false;
  function matches(first: string, second: string) {
    return [...a].every((c, i) => first.includes(c) && second[first.indexOf(c)] === b[i]);
  }
  return matches(...expected) || matches(expected[1], expected[0]);
}
export function ruleStep(r: Rule): Step {
  return {
    rule: r.id,
    claim: r.yields,
    needs: [...r.needs],
    ...(r.pair ? { pair: [...r.pair] as [string, string] } : {}),
  };
}
export function checkStep(task: ProofTask, known: ReadonlySet<string>, step: Step) {
  const r = task.rules.find((x) => x.id === step.rule);
  if (!r || r.yields !== step.claim) return 'その定理から、この事実はまだ言えません。';
  if (known.has(step.claim)) return 'その事実はすでに確かめています。';
  if (step.needs.includes(step.claim)) return '示したいことを、その根拠には使えません。';
  if (step.needs.some((x) => !known.has(x))) return '先に確かめる必要がある事実があります。';
  if (
    new Set(step.needs).size !== step.needs.length ||
    step.needs.length !== r.needs.length ||
    r.needs.some((x) => !step.needs.includes(x))
  )
    return '定理に必要な条件の組をもう一度見よう。';
  if (r.pair && (!step.pair || !validPair(r.pair, step.pair)))
    return '対応する頂点を、左右で同じ順に並べよう。';
  return '';
}
export function checkProof(task: ProofTask, steps: Step[]) {
  const known = new Set(task.givens);
  for (let i = 0; i < steps.length; i++) {
    const error = checkStep(task, known, steps[i]);
    if (error) return { valid: false, known, error, index: i };
    known.add(steps[i].claim);
  }
  return {
    valid: known.has(task.goal),
    known,
    error: known.has(task.goal) ? '' : '結論に届く根拠を続けよう。',
    index: steps.length,
  };
}
export function sampleSteps(task: ProofTask) {
  return task.route.map((id) => ruleStep(task.rules.find((r) => r.id === id)!));
}
