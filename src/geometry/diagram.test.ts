import { expect, it } from 'vitest';
import { blankDiagram, diagramSvg } from './diagram';

it('can add and highlight a named auxiliary line without mutating the base figure', () => {
  const d = blankDiagram('二点の間');
  d.points.push({ id: 'P', x: 1, y: 4, label: '<P>' }, { id: 'Q', x: 43, y: 68 });
  const raw = JSON.stringify(d);
  const svg = diagramSvg(d, {
    extraSegments: [{ id: 'PQ', a: 'P', b: 'Q', dashed: true }],
    selectable: ['PQ', 'P'],
    selected: ['PQ'],
  });
  expect(svg).toContain('data-choice="PQ"');
  expect(svg).toContain('aria-pressed="true"');
  expect(svg).toContain('stroke-dasharray');
  expect(svg).toContain('&lt;P&gt;');
  expect(JSON.stringify(d)).toBe(raw);
  expect(diagramSvg(d)).not.toContain('data-entity="PQ"');
  expect(() => diagramSvg(d, { extraSegments: [{ id: 'invalid', a: 'P', b: 'missing' }] })).toThrow(
    /Unknown diagram point/
  );
  expect(() => diagramSvg(d, { extraSegments: [{ id: 'zero', a: 'P', b: 'P' }] })).toThrow(/distinct/);
});
