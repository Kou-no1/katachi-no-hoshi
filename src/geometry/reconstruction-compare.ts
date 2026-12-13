import type {Block,BlockView,ProjectedCell} from './blocks';
import {projectionRays} from '../projection-lab/model';
import type {ReconstructionTask} from './reconstruction';
export type CellStatus='match'|'missing'|'extra'|'empty';
export const CELL_SYMBOLS:Readonly<Record<CellStatus,string>>={match:'✓',missing:'＋',extra:'×',empty:'・'};
export const CELL_LABELS:Readonly<Record<CellStatus,string>>={match:'おなじ',missing:'たりない',extra:'はみだし',empty:'どちらも なし'};
/** A highlighted ray is a set of floor positions, not a prescribed answer. */
export function rayColumns(view:BlockView,cell:ProjectedCell):number[]{
 const {u,v}=cell;
 return Array.from({length:9},(_,i)=>i).filter(i=>{
  const x=i%3,z=Math.floor(i/3);
  return view==='front'?x===u:view==='side'?-z===u:x===u&&-z===v;
 });
}
export function compareReconstructionCells(blocks:readonly Block[],task:ReconstructionTask,view:BlockView){
 const target=new Set(task.projections[view].map(({u,v})=>u+','+v));
 return projectionRays(blocks,view).map(ray=>{
  const expected=target.has(ray.u+','+ray.v),actual=ray.blocks.length>0;
  const status:CellStatus=expected?(actual?'match':'missing'):(actual?'extra':'empty');
  return {...ray,expected,actual,status,columns:rayColumns(view,ray)};
 });
}
export function comparisonCounts(cells:readonly {status:CellStatus}[]){
 return {matching:cells.filter(c=>c.status==='match').length,missing:cells.filter(c=>c.status==='missing').length,extra:cells.filter(c=>c.status==='extra').length};
}
