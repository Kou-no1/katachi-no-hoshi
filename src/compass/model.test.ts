import {describe,expect,it} from 'vitest';
import {circleCircle,drawing,isSolution,lineCircle,reference,setup,TASK_IDS} from './model';

describe('ruler and compass',()=>{
  for(const id of TASK_IDS)it(id+' admits two actual arc constructions for all eight diagrams',()=>{
    for(let seed=0;seed<8;seed++){
      const p=setup(id,seed);
      for(const which of [1,2]){
        const steps=reference(p,which),g=drawing(p,steps);
        expect(steps.filter(a=>a.kind==='arc').length).toBeGreaterThanOrEqual(2);
        expect([...g.pins].length).toBeGreaterThan(0);
        expect(g.lines).toHaveLength(1);
        expect(isSolution(p,g,g.lines[0])).toBe(true);
        expect(drawing(p,steps.slice(0,-1)).lines).toHaveLength(0);
        expect(drawing(p,steps).lines).toEqual(g.lines);
        const bad={a:p.points[0].id,b:p.points[1].id};
        expect(isSolution(p,g,bad)).toBe(false);
      }
    }
  });
  it('allows a tangent arc to yield one point, and disjoint and concentric arcs yield none',()=>{
    const o={x:0,y:0};
    expect(circleCircle(o,1,{x:2,y:0},1)).toEqual([{x:1,y:0}]);
    expect(circleCircle(o,1,o,1)).toEqual([]);
    expect(circleCircle(o,1,{x:3,y:0},1)).toEqual([]);
    expect(lineCircle(o,{x:1,y:0},o,1,true)).toEqual([{x:1,y:0}]);
  });
  it('requires a selected intersection and preserves point identity under reversed drawing order',()=>{
    const p=setup('jr-bisector',0),r=p.widths[1];
    const a={kind:'arc' as const,center:'A',radius:r}, b={kind:'arc' as const,center:'B',radius:r};
    const g=drawing(p,[a,b]), h=drawing(p,[b,a]);
    expect(new Set(g.points.map(p=>p.id))).toEqual(new Set(h.points.map(p=>p.id)));
    const x=g.points.find(q=>!q.given)!;
    expect(drawing(p,[a,b,{kind:'line',a:'A',b:x.id}]).lines).toHaveLength(0);
  });
});
