import {projectBlocks} from '../geometry/blocks';
import {RECONSTRUCTION_TASKS,type ReconstructionTask} from '../geometry/reconstruction';
import {toBlocks,solve,type Heights} from './solver';

export const families=['corner','square','stairs'] as const;
export type Family=typeof families[number];
export type Index=0|1|2|3;
type Axis=0|1|2;
export interface PracticeProblem {
  family:Family; index:Index; stage:'build'|'paper'; heights:Heights;
  reason?:{x:Axis;z:Axis}; ask:'total'|'min'|'max';
}
const build:Heights[]=[
 [[2,1,0],[1,0,0],[0,0,0]], [[1,0,0],[2,1,0],[0,0,0]],
 [[0,2,0],[1,1,0],[0,0,0]], [[1,2,1],[0,1,0],[0,0,0]],
 [[2,1,0],[1,2,0],[0,0,0]], [[1,2,1],[2,1,1],[0,0,0]],
 [[2,0,1],[1,1,2],[0,0,0]], [[2,1,1],[1,2,1],[1,1,2]],
 [[1,2,3],[0,0,1],[0,0,0]], [[1,3,0],[0,1,2],[0,0,0]],
 [[3,1,0],[1,2,0],[1,0,1]], [[1,2,3],[1,1,2],[0,0,1]],
];
const reason:[Axis,Axis][]=[[1,0],[0,0],[1,1],[0,0],[0,0],[2,0],[1,1],[0,0],[1,0],[1,1],[1,0],[1,0]];
const paper:Heights[]=[
 [[1,2,0],[0,1,0],[0,0,0]], [[0,1,0],[1,2,0],[0,0,0]],
 [[2,1,1],[1,0,0],[0,0,0]], [[1,0,0],[2,1,1],[0,0,0]],
 [[0,1,2],[0,2,1],[0,0,0]], [[2,1,1],[1,1,2],[0,0,0]],
 [[1,2,0],[0,1,2],[0,0,0]], [[2,1,0],[1,1,0],[0,2,1]],
 [[3,2,1],[1,0,0],[0,0,0]], [[1,0,3],[1,2,1],[0,0,0]],
 [[1,3,1],[2,1,0],[0,0,1]], [[2,1,3],[1,2,1],[1,0,1]],
];
export function parseSeed(raw='') {
  const valid=/^(paper:)?[0-3]$/.test(raw)?raw:'0';
  return {paper:valid.startsWith('paper:'),index:Number(valid.slice(-1)) as Index};
}
export function problem(family:Family,index:Index,stage:PracticeProblem['stage']){
  const k=families.indexOf(family)*4+index;
  const heights=(stage==='paper'?paper:build)[k];
  const {solutions,min,max}=solve(heights);
  const ask=solutions.length===1?'total':stage==='paper' && index%2?'max':'min';
  const answer=ask==='max'?max:min;
  const first=answer-((index+families.indexOf(family)+(stage==='paper'?1:0))%4);
  const blocks=toBlocks(heights);
  const task:ReconstructionTask={...RECONSTRUCTION_TASKS.find(t=>t.id===family)!,projections:{
    front:projectBlocks(blocks,'front'),side:projectBlocks(blocks,'side'),top:projectBlocks(blocks,'top'),
  }};
  const [x,z]=reason[k];
  const spec:PracticeProblem={family,index,stage,heights,ask,...(stage==='build'?{reason:{x,z}}:{})};
  return {...spec,task,answer,choices:[first,first+1,first+2,first+3],
    example:solutions[ask==='max'?solutions.length-1:0]};
}
export type Problem=ReturnType<typeof problem>;
