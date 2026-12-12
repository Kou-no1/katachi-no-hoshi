import { describe,it,expect } from 'vitest';
import { QUIZ_VARIANTS, miniQuestions } from './r01-mini-quiz';
import { NET_FACES, STRIP_FACES, NET_OPPOSITE, STRIP_OPPOSITE } from './r01-mini-lab';
import { cellKey, blockFront, blockTotal, blockVisibleAbove } from './r01-mini-quiz-extra';
import { namedNet, netPoses, spatialHintFrames, spatialHintInner, blocksFromHeights } from './r01-mini-quiz-spatial';
import { projectBlocks, validateBuilding } from '../geometry/blocks';

const vertexKey=(v:readonly number[])=>v.map(n=>Math.round(n*2)).join(',');
const exactKey=(v:readonly number[])=>v.map(n=>Math.round(n*1e8)).join(',');
describe('R01 spatial hints based on the actual problem',()=>{
 it('folds both labelled nets about shared edges with every possible reference face',()=>{
  for(const layout of [NET_FACES,STRIP_FACES])for(const root of layout){
   const faces=namedNet(layout,root.name);
   expect(faces).toHaveLength(6);
   expect(faces[0].name).toBe(root.name);
   for(const amount of [0,.5,1]){
    const poses=netPoses(faces,amount);
    expect(poses[0].center).toEqual([0,0,0]);
    for(const f of faces.slice(1)){
     const child=poses.find(p=>p.name===f.name)!;
     const parent=poses.find(p=>p.name===faces.find(g=>g.id===f.parent)!.name)!;
     const keys=new Set(parent.corners.map(exactKey));
     expect(child.corners.filter(p=>keys.has(exactKey(p))).length).toBeGreaterThanOrEqual(2);
    }
    if(amount===0)for(const f of faces){
     expect(poses.find(p=>p.name===f.name)!.center).toEqual([f.cell[0]-root.x,root.y-f.cell[1],0]);
    }
    if(amount===1){
     expect(new Set(poses.map(p=>p.normal.join(','))).size).toBe(6);
     expect(new Set(poses.flatMap(p=>p.corners.map(vertexKey))).size).toBe(8);
     const opposite=(layout===NET_FACES?NET_OPPOSITE:STRIP_OPPOSITE)[root.name];
     expect(poses.find(p=>p.name===opposite)!.center).toEqual([0,0,1]);
     expect(poses.find(p=>p.name===opposite)!.normal).toEqual([0,0,-1]);
    }
   }
  }
 });
 it('uses actual net layout and base, ends at the independently keyed answer',()=>{
  for(let v=0;v<QUIZ_VARIANTS;v++)for(const [level,q] of miniQuestions('net',v).entries()){
   const frames=spatialHintFrames('net',q,level);
   expect(frames).toHaveLength(3);
   frames.forEach((f,i)=>{
    if(f.kind!=='net'||q.geometry.kind!=='net')throw Error('wrong kind');
    expect(f.amount).toBe([0,.5,1][i]);
    expect(f.base).toBe(q.geometry.base);
    expect(f.opposite).toBe(q.choices.find(c=>c.id===q.correct)?.face);
    expect(spatialHintInner(f)).not.toMatch(/NaN|Infinity/);
   });
  }
 });
 it('constructs exact supported stacks one layer at a time for all nine block conditions',()=>{
  for(let v=0;v<QUIZ_VARIANTS;v++)for(const [level,q] of miniQuestions('blocks',v).entries()){
   if(q.geometry.kind!=='extra')throw Error('wrong kind');
   const h=q.geometry.sample.heights!;
   const frames=spatialHintFrames('blocks',q,level);
   const max=Math.max(...h.flat());
   expect(frames).toHaveLength(max+2);
   frames.forEach((f,i)=>{
    if(f.kind!=='blocks')throw Error('wrong kind');
    expect(f.layer).toBe(Math.min(i,max));
    expect(f.blocks).toEqual(blocksFromHeights(h,f.layer));
    expect(f.blocks.length).toBe(h.flat().reduce((s,n)=>s+Math.min(n,f.layer),0));
    if(i>0)expect(validateBuilding(f.blocks)).toEqual([]);
    if(!f.final)expect(f.layerCount).toBe(f.layer===0?0:h.flat().filter(n=>n>=f.layer).length);
    if(f.final){
     expect(f.total).toBe(blockTotal(h));
     expect(f.visible).toBe(blockVisibleAbove(h));
     const option=q.geometry.kind==='extra'?q.geometry.options[q.choices.findIndex(c=>c.id===q.correct)]:undefined;
     if(level===0)expect(option?.value).toBe(String(f.total));
     if(level===1)expect(option?.value).toBe(String(f.total-f.visible));
     if(level===2){
      expect(cellKey(f.projection)).toBe(option?.value);
      expect(cellKey(f.projection)).toBe(cellKey(blockFront(h)));
      expect(cellKey(f.projection)).toBe(cellKey(projectBlocks(f.blocks,'front').map(p=>[p.u,3-p.v])));
     }
    }
    expect(spatialHintInner(f)).not.toMatch(/NaN|Infinity/);
   });
  }
 });
});
