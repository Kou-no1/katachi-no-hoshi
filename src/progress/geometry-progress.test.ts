import { describe, it, expect } from 'vitest';
import { PortalProgress } from './index';
import { stampLevel, validEpisode, parseBackup } from './evidence';
import { makePlan, stepHref, reconcile } from '../daily/planner';
import { TASKS, TASK_BY_ID } from '../portal/catalog';
import { AUX_TASKS } from '../auxiliary/catalog';
import { JUNIOR_TASKS } from '../junior/catalog';
const store = () =>
  new PortalProgress(
    undefined,
    () => 100,
    () => [],
  );
describe('research desks and repeat stamps', () => {
  it('keeps 226 existing task ids plus 60 auxiliary and 40 secondary ids', () => {
    expect([...TASK_BY_ID.values()].filter(t=>t.lab!=='senior')).toHaveLength(326);
    expect(TASKS.filter((t) => t.lab !== 'auxiliary' && t.lab !== 'junior' && t.lab!=='senior')).toHaveLength(226);
    for (const t of [...AUX_TASKS, ...JUNIOR_TASKS])
      for (const id of t.prerequisiteIds) expect(TASK_BY_ID.has(id), id).toBe(true);
  });
  it('keeps separate observations and hints through a backup without credit for a tool mistake', () => {
    const s = store(),
      id = 'aux-02-01';
    s.open(id, { seed: '1' });
    s.geometryStep(id, 'line', '調整', false);
    expect(s.history()[0].checks).toBe(0);
    s.geometryStep(id, 'line', 'CD', true);
    s.geometryStep(id, 'discovery', '三角形', true);
    s.support(id, 3);
    s.geometryStep(id, 'theorem', '角', false);
    s.answer(id, true, false, '5');
    const [row] = parseBackup(
      JSON.stringify({ version: 2, migratedV1: true, episodes: s.history() }),
    ).episodes;
    expect(row.geometry?.line).toMatchObject({ attempts: 2, correct: true });
    expect(row.hintLevel).toBe(3);
    expect(row.supported).toBe(true);
    expect(s.summary([id]).independent).toBe(0);
    expect(validEpisode({ ...row, geometry: { line: { attempts: -1, value: '' } } })).toBe(false);
  });
  it('grows once per completed attempt, keeps old stars and survives a tab reload', () => {
    const s = store(),
      id = 'obs-quarter';
    s.complete(id);
    expect(stampLevel(s.history(), id)).toBe(1);
    for (let i = 0; i < 4; i++) {
      s.reopen(id, 'obs.run' + i, { seed: String(i) });
      s.answer(id, true, i === 0, '1');
      s.reopen(id, 'obs.run' + i, { seed: String(i) });
      s.answer(id, true, false, '1');
      expect(stampLevel(s.history(), id)).toBe(Math.min(3, i + 1));
    }
    expect(s.history().filter((e) => e.correct)).toHaveLength(4);
  });
  it('adds genuinely later repeats to a lone migrated star but counts its old answer only once', () => {
    let at = 0;
    const id = 'puzzle-turn',
      s = new PortalProgress(
        undefined,
        () => at,
        () => [],
      );
    s.complete(id);
    at = 100;
    s.open(id);
    s.complete(id);
    s.complete(id);
    expect(stampLevel(s.history(), id)).toBe(2);
    at++;
    s.open(id);
    s.complete(id);
    expect(stampLevel(s.history(), id)).toBe(3);
    const old = { ...s.history()[1], key: 'v1:old', source: 'v1' as const, correct: true };
    expect(stampLevel([s.history()[0], old], id)).toBe(1);
  });
  it('keeps the first mathematical decision and post-proof self-check independently from grading the final answer', () => {
    const s = store(),
      id = 'jr-proof';
    s.open(id, { seed: 'proof:1', level: 'basic' });
    s.geometryStep(id, 'theorem', 'wrong', false);
    s.geometryStep(id, 'theorem', 'ASA', true);
    s.answer(id, true, false, 'ok');
    s.geometryStep(id, 'self', '比較した');
    const row = s.history()[0];
    expect(row.geometry?.theorem).toMatchObject({ firstCorrect: false, correct: true, attempts: 2 });
    expect(row.geometry?.self?.attempts).toBe(1);
    expect(row.checks).toBe(1);
    expect(row.supported).toBe(false);
    expect(s.summary([id]).independent).toBe(0);
    expect(stampLevel([row], id)).toBe(1);
  });
  it('selects basic diagrams for warming up and standard checks for a learner new to secondary geometry', () => {
    for (let offset = 0; offset < 16; offset++) {
      const plan = makePlan([], [], new Date(2026, 10, 1 + offset).getTime(), { grade: '中3' });
      for (const step of plan.steps.filter((s) => /^(jr-|aux-)/.test(s.id) && /^\d$/.test(s.seed))) {
        if (step.role === 'basic') expect(Number(step.seed)).toBeLessThan(2);
        if (step.role === 'check') expect([2, 3]).toContain(Number(step.seed));
      }
    }
  });
  it('uses separate geometry workspace identities for review and daily completion', () => {
    const now = Date.now(),
      p = store(),
      id = 'jr-proof',
      seed = 'proof:2';
    const step = { id, seed, status: 'opened' as const, role: 'check' as const, startedAt: now };
    expect(stepHref(step)).toBe('#proof/jr-proof?view=check&seed=2&daily=1');
    p.open(id, { seed: '2', at: now });
    p.answer(id, true, false, 'ok', { at: now });
    expect(
      reconcile({ version: 1, day: 0, steps: [{ ...step }] }, p.history(), []).steps[0].status,
    ).toBe('opened');
    p.open(id, { seed, at: now });
    p.answer(id, true, false, 'ok', { at: now });
    expect(
      reconcile({ version: 1, day: 0, steps: [{ ...step }] }, p.history(), []).steps[0].status,
    ).toBe('done');
    const plan = makePlan([], [], now, { grade: '中2' });
    expect(plan.steps.some((s) => s.id.startsWith('jr-') || s.id.startsWith('aux-'))).toBe(true);
  });
});
