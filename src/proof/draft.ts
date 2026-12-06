import { checkStep, type ProofTask, type Step } from './model';

interface ProofDraft {
  level: number;
  selection: string[];
  choice: string;
  order: number[];
  steps: Step[];
  passed: number[];
  ruleChoice: string;
  claimChoice: string;
  needs: string[];
  left: string;
  right: string;
  text: string;
  supported: boolean;
  comparing: boolean;
}

function stringList(value: unknown, allowed: readonly string[], max = allowed.length) {
  if (!Array.isArray(value) || value.length > max) return [];
  return [...new Set(value.filter((item): item is string => typeof item === 'string' && allowed.includes(item)))];
}

function pairText(value: unknown) {
  return typeof value === 'string' && value.length <= 6 ? value : '';
}

function validSteps(task: ProofTask, value: unknown) {
  const steps: Step[] = [];
  if (!Array.isArray(value) || value.length > task.rules.length) return steps;
  const known = new Set(task.givens);
  for (const stored of value) {
    if (!stored || typeof stored !== 'object') break;
    const { rule, claim, needs, pair } = stored as Partial<Step>;
    if (typeof rule !== 'string' || typeof claim !== 'string' || !Array.isArray(needs) ||
      !needs.every(need => typeof need === 'string' && known.has(need))) break;
    const step: Step = { rule, claim, needs };
    if (Array.isArray(pair) && pair.length === 2) step.pair = [pairText(pair[0]), pairText(pair[1])];
    if (checkStep(task, known, step)) break;
    steps.push(step);
    known.add(claim);
  }
  return steps;
}

export function restoreProofDraft(
  stored: unknown,
  task: ProofTask,
  entities: readonly string[],
  clozeChoices: readonly string[],
  orderSize: number
): ProofDraft | undefined {
  if (!stored || typeof stored !== 'object') return;
  const saved = stored as Partial<ProofDraft>;
  const level = saved.level ?? 0;
  if (!Number.isInteger(level) || level < 1 || level > 7) return;
  const choices = level === 2 ? task.vertex.choices : level === 3 ? task.theorem.choices
    : level === 4 ? clozeChoices : [];
  const factIds = task.facts.map(fact => fact.id);
  const savedOrder = saved.order;
  const order = Array.isArray(savedOrder) && savedOrder.length === orderSize &&
    savedOrder.every(index => Number.isInteger(index) && index >= 0 && index < orderSize) &&
    new Set(savedOrder).size === orderSize
    ? savedOrder : Array.from({ length: orderSize }, (_, index) => orderSize - index - 1);
  const passed = Array.isArray(saved.passed)
    ? [...new Set(saved.passed.filter(stage => Number.isInteger(stage) && stage >= 1 && stage <= 5))]
    : [];
  const text = typeof saved.text === 'string' ? saved.text : '';
  return {
    level,
    selection: stringList(saved.selection, entities.filter(entity => entity.length === task.pairSelection[0].length), 2),
    choice: typeof saved.choice === 'string' && choices.includes(saved.choice) ? saved.choice : '',
    order,
    steps: validSteps(task, saved.steps),
    passed,
    ruleChoice: typeof saved.ruleChoice === 'string' &&
      (saved.ruleChoice === 'appearance' || task.rules.some(rule => rule.id === saved.ruleChoice)) ? saved.ruleChoice : '',
    claimChoice: typeof saved.claimChoice === 'string' && factIds.includes(saved.claimChoice) &&
      !task.givens.includes(saved.claimChoice) ? saved.claimChoice : '',
    needs: stringList(saved.needs, factIds),
    left: pairText(saved.left),
    right: pairText(saved.right),
    text,
    supported: saved.supported === true || saved.comparing === true,
    comparing: level === 7 && saved.comparing === true && text.trim().length > 0,
  };
}
