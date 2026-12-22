import {it,expect} from 'vitest';
import {RECONSTRUCTION_TASKS,validateReconstruction} from '../geometry/reconstruction';
import {families,problem,parseSeed} from './problems';
import {profile,solve,toBlocks,total} from './solver';
const expected=[
  [1,4,4,1],[1,4,4,1],[1,4,4,1],[1,5,5,1],
  [7,6,8,2],[7,8,10,1],[7,7,9,1],[265,12,18,2],
  [1,7,7,2],[2,7,8,2],[5,9,11,2],[5,10,12,2],
  [1,4,4],[1,4,4],[1,5,5],[1,5,5],
  [7,6,8],[7,8,10],[2,6,7],[2,8,9],
  [1,7,7],[2,8,9],[5,9,11],[17,12,15],
];
const all=(['build','paper'] as const).flatMap(stage=>families.flatMap(family=>
  ([0,1,2,3] as const).map(i=>problem(family,i,stage))));
all.forEach((p,i)=>it(p.stage+' '+p.family+' '+p.index,()=>{
  const [count,lo,hi,limit]=expected[i];
  const {solutions,min,max}=solve(p.heights);
  expect([solutions.length,min,max]).toEqual([count,lo,hi]);
  expect(new Set(solutions.map(h=>h.flat().join(''))).size).toBe(count);
  expect(p.ask).toBe(count===1?'total':i>=12&&i%2?'max':'min');
  expect(p.answer).toBe(p.ask==='max'?hi:lo);
  expect(total(p.example)).toBe(p.answer);
  if(i<12){
    const {x,z}=p.reason!;
    expect(profile(p.heights).limit(x,z)).toBe(limit);
    if(p.index===0)expect(p.task.projections).toEqual(RECONSTRUCTION_TASKS.find(t=>t.id===p.family)!.projections);
  }
  for(const h of solutions)expect(validateReconstruction(toBlocks(h),p.task).matches).toBe(true);
  const few=toBlocks(solutions[0]);few.pop();
  expect(validateReconstruction(few,p.task).matches).toBe(false);
  const high=solutions.at(-1)!;
  const n=high.flat().findIndex(x=>x<3);
  expect(validateReconstruction([...toBlocks(high),{x:n%3,z:Math.floor(n/3),y:high.flat()[n]}],p.task).matches).toBe(false);
  expect(p.choices).toHaveLength(4);
  expect(p.choices[0]).toBeGreaterThan(0);
  expect(p.choices.map((v,j)=>v-j)).toEqual(Array(4).fill(p.choices[0]));
  expect(p.choices.filter(n=>n===p.answer)).toHaveLength(1);
}));
it('uses distinct projections and balanced answer positions',()=>{
  expect(new Set(all.map(p=>JSON.stringify(p.task.projections))).size).toBe(24);
  for(let i=0;i<24;i+=4)expect(all.slice(i,i+4).map(p=>p.choices.indexOf(p.answer)).sort()).toEqual([0,1,2,3]);
});
it('falls back to the first build for invalid seeds',()=>{
  for(const s of [undefined,'','04','paper:4','-1','1x','paper',' 2'])expect(parseSeed(s)).toEqual({paper:false,index:0});
});
