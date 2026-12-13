import {BUILDINGS,projectBlocks,type Block,type BlockView} from '../geometry/blocks';
export const RAY_VIEWS=['front','side','top'] as const;
export const VIEW_LABELS={front:'まえ',side:'みぎよこ',top:'うえ',diagonal:'ななめ'} as const;
export type RayCell={row:number;column:number;u:number;v:number;blocks:readonly Block[]};
export const RAY_BUILDINGS=BUILDINGS;
/** All nine cells in a fixed 3x3 orthographic frame. Order nearest to farthest.
 * Model is independent of camera/rendering and never writes learning records. */
export function projectionRays(blocks:readonly Block[],view:BlockView):RayCell[]{
 if(!RAY_VIEWS.includes(view))throw RangeError('unknown projection direction');
 if(blocks.some(b=>![b.x,b.y,b.z].every(v=>Number.isInteger(v)&&v>=0&&v<3)))throw RangeError('3 by 3 board required');
 const cells=projectBlocks(blocks,view);
 return Array.from({length:9},(_,i)=>{
  const row=Math.floor(i/3),column=i%3,u=column+(view==='side'?-2:0),v=(view==='top'?0:2)-row;
  const members=cells.some(c=>c.u===u&&c.v===v)?blocks.filter(b=>view==='front'?b.x===u&&b.y===v:view==='side'?-b.z===u&&b.y===v:b.x===u&&-b.z===v):[];
  const depth=(b:Block)=>view==='front'?b.z:view==='side'?b.x:b.y;
  return {row,column,u,v,blocks:[...members].sort((a,b)=>depth(b)-depth(a))};
 });
}
export function heightMap(blocks:readonly Block[]):number[][]{
 return Array.from({length:3},(_,z)=>Array.from({length:3},(_,x)=>blocks.filter(b=>b.x===x&&b.z===z).length));
}
export function comparePrediction(cell:RayCell,prediction:number){
 if(!cell.blocks.length||!Number.isInteger(prediction)||prediction<1||prediction>3)throw RangeError('invalid prediction');
 return {correct:cell.blocks.length===prediction,total:cell.blocks.length,behind:Math.max(0,cell.blocks.length-1)};
}
