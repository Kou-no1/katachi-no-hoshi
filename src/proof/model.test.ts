import { describe, expect, it } from 'vitest';
import { makeProof, PROOF_IDS } from './catalog';
import { checkProof, checkStep, ruleStep, sampleSteps, validPair } from './model';
import { diagramSvg } from '../geometry/diagram';

describe('proof workspaces', () => {
  it('the drawn vertices satisfy every prescribed congruence or similarity correspondence and right-angle premise', () => {
    for(const id of PROOF_IDS)for(let seed=0;seed<8;seed++){
      const t=makeProof(id,seed), points=new Map(t.diagram.points.map(p=>[p.id,p]));
      const distance=(a:string,b:string)=>Math.hypot(points.get(a)!.x-points.get(b)!.x,points.get(a)!.y-points.get(b)!.y);
      for(const rule of t.rules){
        if(!rule.pair)continue;
        const [u,v]=rule.pair;
        const ratios=[0,1,2].map(i=>distance(u[i],u[(i+1)%3])/distance(v[i],v[(i+1)%3]));
        expect(ratios[1]).toBeCloseTo(ratios[0],10);
        expect(ratios[2]).toBeCloseTo(ratios[0],10);
        if(rule.yields==='cong')expect(ratios[0]).toBeCloseTo(1,10);
      }
      for(const a of t.diagram.angles.filter(a=>a.right)){
        const u=distance(a.from,a.at),v=distance(a.to,a.at),w=distance(a.from,a.to);
        expect((u*u+v*v)/(w*w)).toBeCloseTo(1,10);
      }
    }
  });
  it('provides real complete arguments, linked geometry and eight nondegenerate poses for each workspace', () => {
    for (const id of PROOF_IDS) {
      const svg = new Set();
      for (let seed = 0; seed < 8; seed++) {
        const t = makeProof(id, seed);
        expect(checkProof(t, sampleSteps(t)).valid).toBe(true);
        expect(t.givens.includes(t.goal)).toBe(false);
        const ids = new Set(
          [...t.diagram.points, ...t.diagram.edges, ...t.diagram.angles].map((x) => x.id)
        );
        for (const f of t.facts)
          for (const e of f.entities) expect(ids.has(e), id + ' ' + e).toBe(true);
        svg.add(diagramSvg(t.diagram));
      }
      expect(svg.size).toBe(8);
    }
  });
  it('accepts independent reordered steps and multiple valid complete solutions', () => {
    const paths: Record<string, string[]> = {
      'jr-proof': ['alt2', 'alt1', 'asa', 'cor'],
      'jr-congruence': ['sas', 'cor'],
      'jr-right-congruence': ['pyth', 'ninety', 'sas', 'cor'],
      'jr-similarity-criteria': ['ray', 'ratio-sas', 'cor'],
      'jr-cyclic': ['angleD', 'thalesD', 'angleC', 'thalesC', 'diameter'],
    };
    for (const [id, path] of Object.entries(paths)) {
      const t = makeProof(id);
      expect(
        checkProof(
          t,
          path.map((i) => ruleStep(t.rules.find((r) => r.id === i)!))
        ).valid
      ).toBe(true);
    }
  });
  it('rejects assuming the goal, circular dependencies, unstated equalities, and invalid criteria', () => {
    const t = makeProof('jr-proof'),
      steps = sampleSteps(t),
      known = new Set(t.givens);
    expect(checkProof(t, [steps.at(-1)!]).valid).toBe(false);
    expect(checkStep(t, known, { ...steps[0], needs: ['goal'] })).not.toBe('');
    expect(checkStep(t, known, { ...steps[0], needs: [steps[0].claim] })).not.toBe('');
    expect(checkStep(t, known, { ...steps[0], rule: 'appearance' })).not.toBe('');
    expect(
      checkProof(t, [steps[0], steps[1], { ...steps[2], needs: ['angle1', 'shared'] }]).valid
    ).toBe(false);
    expect(
      checkProof(t, [steps[0], steps[1], { ...steps[2], pair: ['ABC', 'CAD'] }, steps[3]]).valid
    ).toBe(false);
  });
  it('compares bijections, permitting reversed, permuted, and swapped triangle names', () => {
    for (const actual of [
      ['BCA', 'DAC'],
      ['ACB', 'CAD'],
      ['CDA', 'ABC'],
    ] as [string, string][])
      expect(validPair(['ABC', 'CDA'], actual)).toBe(true);
    for (const actual of [
      ['ABC', 'CAD'],
      ['AAA', 'CCC'],
      ['0BC', 'CDA'],
    ] as [string, string][])
      expect(validPair(['ABC', 'CDA'], actual)).toBe(false);
  });
});
