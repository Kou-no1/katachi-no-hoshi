import { describe, expect, it } from 'vitest';
import { LESSON_TASKS, LESSON_THEMES, LESSON_REUSE, EXAMPLES, type Model } from './catalog';
import {
  question,
  mirrorResult,
  quadFacts,
  turnResult,
  lineDirections,
  rotationChoices,
} from './questions';
import { sceneSvg } from './scenes';
import { LEGACY_MISSIONS } from '../learning/legacy';
import { LEARNING_TASKS } from '../learning/catalog';
import { readingSegments } from '../shared/furigana';

describe('Nine lesson themes', () => {
  it('the rendered protractor rays measure the keyed angle, including reversed scales and short rays', () => {
    for(const {model} of LESSON_TASKS) {
      if(model.kind!=='angle')continue;
      const svg=sceneSvg(model,0,true);
      const lines=[...svg.matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g)]
        .map(match=>match.slice(1).map(Number));
      function measured(x:number,y:number) {
        const rays=lines.filter(line=>line[0]===x && line[1]===y);
        const [, , x1,y1]=rays[0], [, , x2,y2]=rays.at(-1)!;
        const a=x1-x,b=y1-y,c=x2-x,d=y2-y;
        return Math.atan2(Math.abs(a*d-b*c),a*c+b*d)*180/Math.PI;
      }
      if(model.query==='compare') {
        expect(measured(85,121)).toBeCloseTo(measured(218,121),9);
        expect(question(model).answer).toBe('おなじ');
      } else expect(measured(150,112)).toBeCloseTo(parseFloat(question(model).answer),9);
    }
  });
  it('reuses exactly 26 original IDs and fills 108 distinct fixed slots', () => {
    const old = new Set([...LEGACY_MISSIONS, ...LEARNING_TASKS].map((t) => t.id));
    const slots = Object.values(LESSON_REUSE).flat();
    expect(slots).toHaveLength(26);
    expect(slots.every((id) => old.has(id))).toBe(true);
    expect(LESSON_TASKS).toHaveLength(82);
    expect(new Set([...slots, ...LESSON_TASKS.map((t) => t.id)]).size).toBe(108);
    for (const theme of LESSON_THEMES) {
      const tasks = LESSON_TASKS.filter((t) => t.themeId === theme.id);
      expect(tasks.length + LESSON_REUSE[theme.id].length).toBe(12);
      const models = new Set(tasks.map((t) => JSON.stringify(t.model)));
      expect(models.size).toBe(tasks.length);
      expect(models.has(JSON.stringify(EXAMPLES[theme.id]))).toBe(false);
      expect(tasks.filter((t) => t.level === 'transfer')).toHaveLength(2);
    }
  });
  it('every diagram has exactly one selectable keyed answer and finite rendered coordinates', () => {
    for (const { id, model } of LESSON_TASKS) {
      const q = question(model);
      expect(q.choices.length, id).toBeGreaterThan(1);
      expect(new Set(q.choices).size, id).toBe(q.choices.length);
      expect(
        q.choices.filter((a) => a === q.answer),
        id
      ).toHaveLength(1);
      expect(sceneSvg(model, 0, true), id).not.toMatch(/NaN|Infinity|undefined/);
    }
    for (const model of Object.values(EXAMPLES)) {
      for (const f of [0, 0.25, 0.5, 0.75, 1])
        expect(sceneSvg(model, f)).not.toMatch(/NaN|Infinity|undefined/);
      expect(sceneSvg(model, 0)).not.toBe(sceneSvg(model, 1));
    }
  }, 60_000);
  it('keeps all authored diagram and question text readable with the shared furigana dictionary', () => {
    const texts = LESSON_THEMES.flatMap((t) => [
      t.title,
      t.introduction,
      t.reason,
      t.realActivity,
      t.misconception,
    ]);
    for (const t of LESSON_TASKS) {
      const q = question(t.model);
      texts.push(t.title, q.prompt, q.description, q.explanation, ...q.choices, ...q.hints);
    }
    for (const item of texts) {
      const missing = readingSegments(item).filter(
        (s) => !s.reading && /[\p{Script=Han}々]/u.test(s.text)
      );
      expect(missing, item).toEqual([]);
    }
  });
  it('reaches all prerequisites without cycles or references to missing units', () => {
    for (const t of LESSON_THEMES) {
      const visit = (id: string, seen: string[]) => {
        expect(seen).not.toContain(id);
        const node = LESSON_THEMES.find((n) => n.id === id);
        expect(node).toBeDefined();
        node!.prerequisiteIds.forEach((id) => visit(id, [...seen, node!.id]));
      };
      visit(t.id, []);
    }
  });
});
describe('Scene invariants', () => {
  it('moves and reflects compass points consistently with cartesian rotation and reflection', () => {
    for (const { model: m } of LESSON_TASKS) {
      if (m.kind !== 'turn' && m.kind !== 'mirror') continue;
      const point = (i: number) => [Math.sin((i * Math.PI) / 4), Math.cos((i * Math.PI) / 4)];
      const [x, y] = point(m.start);
      if (m.kind === 'turn') {
        const r = (m.turn * Math.PI) / 180,
          out = point(turnResult(m));
        expect(out[0]).toBeCloseTo(x * Math.cos(r) + y * Math.sin(r));
        expect(out[1]).toBeCloseTo(-x * Math.sin(r) + y * Math.cos(r));
        expect(turnResult({ ...m, start: turnResult(m), turn: -m.turn })).toBe(m.start);
        if (m.compareShapes) {
          const candidates = rotationChoices(m);
          expect(candidates.filter((c) => c.angle === 45 * m.start + m.turn && !c.mirror)).toHaveLength(
            1
          );
          expect(candidates.filter((c) => c.mirror)).toHaveLength(1);
        }
      } else {
        const [a, b] = point(m.axis),
          dot = x * a + y * b,
          out = point(mirrorResult(m));
        expect(out[0]).toBeCloseTo(2 * dot * a - x);
        expect(out[1]).toBeCloseTo(2 * dot * b - y);
        expect(mirrorResult({ ...m, start: mirrorResult(m) })).toBe(m.start);
      }
    }
  });
  it('keyed line relations agree with dot and cross products independent of rotation', () => {
    for (const { model: m } of LESSON_TASKS)
      if (m.kind === 'lines') {
        const answer = question(m).answer;
        const theta = (lineDirections(m)['ABC'.indexOf(answer)] * Math.PI) / 180;
        const phi = (m.base * Math.PI) / 180;
        const diff =
          m.relation === 'parallel'
            ? Math.sin(theta) * Math.cos(phi) - Math.cos(theta) * Math.sin(phi)
            : Math.sin(theta) * Math.sin(phi) + Math.cos(theta) * Math.cos(phi);
        expect(diff).toBeCloseTo(0);
      }
  });
  it('keeps four equal sides distinct from four right angles and accepts the most specific name', () => {
    const rhombus: Model = { kind: 'quad', width: 5, height: 4, shear: 3, tilt: 17, query: 'name' };
    expect(quadFacts(rhombus)).toEqual({ equal: true, right: false, name: 'ひしがた' });
    expect(question({ ...rhombus, width: 4, shear: 0 }).answer).toBe('せいほうけい');
    expect(question({ ...rhombus, shear: 0 }).answer).toBe('ちょうほうけい');
    expect(question({ ...rhombus, width: 6 }).answer).toBe('へいこうしへんけい');
  });
  it('L shapes have the independently enumerated area and perimeter', () => {
    for (const { model: m } of LESSON_TASKS)
      if (m.kind === 'area') {
        const cells = new Set<string>();
        for (let i = 0; i < m.width; i++)
          for (let j = 0; j < m.height; j++)
            if (i < m.width - m.cutWidth || j >= m.cutHeight) cells.add(i + ',' + j);
        let perimeter = 0;
        for (const cell of cells) {
          const [x, y] = cell.split(',').map(Number);
          for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ])
            if (!cells.has(x + dx + ',' + (y + dy))) perimeter++;
        }
        expect(question(m).answer).toBe(m.query === 'area' ? cells.size + ' cm²' : perimeter + ' cm');
      }
  });
  it('reads the three views from the independent maximum row/column heights', () => {
    for (const { model: m } of LESSON_TASKS)
      if (m.kind === 'view') {
        const [a, b, c, d] = m.heights;
        const expected =
          m.view === 'front'
            ? Math.max(a, c) + Math.max(b, d)
            : m.view === 'side'
              ? Math.max(a, b) + Math.max(c, d)
              : m.heights.filter((h) => h > 0).length;
        expect(question(m).answer).toBe(String(expected));
      }
  });
  it('distinguishes adjacent and opposite faces after relabelling all three cube nets', () => {
    const nets = LESSON_TASKS.filter((t) => t.themeId === 'E11').map((t) => question(t.model));
    expect(nets.map((q) => q.answer)).toEqual(['はい', 'C', 'いいえ']);
  });
});
