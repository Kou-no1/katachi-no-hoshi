import {describe,it,expect} from 'vitest';
import {RECONSTRUCTION_TASKS,validateReconstruction,RECONSTRUCTION_VIEWS} from './reconstruction';
import {compareReconstructionCells,comparisonCounts,rayColumns} from './reconstruction-compare';
import type {Block} from './blocks';
const model=(heights:number[]):Block[]=>heights.flatMap((h,i)=>Array.from({length:h},(_,y)=>({x:i%3,y,z:Math.floor(i/3)})));
describe('three view comparison and ray-to-floor links',()=>{
 it('retains orientation, row, column and exact candidate locations',()=>{
  expect(rayColumns('front',{u:1,v:2})).toEqual([1,4,7]);
  expect(rayColumns('side',{u:-2,v:1})).toEqual([6,7,8]);
  expect(rayColumns('side',{u:0,v:0})).toEqual([0,1,2]);
  expect(rayColumns('top',{u:2,v:-1})).toEqual([5]);
  const rows=compareReconstructionCells(model([2,1,0,1,0,0,0,0,0]),RECONSTRUCTION_TASKS[0],'side');
  expect(rows[8].columns).toEqual([0,1,2]);
  expect(rows[8].blocks).toHaveLength(2);
  expect(rows[7].blocks).toHaveLength(1);
  expect(rows[5].status).toBe('match');
 });
 it('distinguishes missing and extra on a fixed grid, without requiring a hidden building',()=>{
  const target=RECONSTRUCTION_TASKS[0],empty=compareReconstructionCells([],target,'front');
  expect(comparisonCounts(empty)).toEqual({matching:0,missing:3,extra:0});
  const shifted=model([0,2,1,0,1,0,0,0,0]);
  const counts=comparisonCounts(compareReconstructionCells(shifted,target,'front'));
  expect(counts).toEqual({matching:1,missing:2,extra:2});
  for(const h of [[2,1,0,1,2,0,0,0,0],[2,2,0,2,2,0,0,0,0]]){
   const blocks=model(h);
   expect(validateReconstruction(blocks,RECONSTRUCTION_TASKS[1]).matches).toBe(true);
   for(const v of RECONSTRUCTION_VIEWS){
    const c=comparisonCounts(compareReconstructionCells(blocks,RECONSTRUCTION_TASKS[1],v));
    expect(c.missing+c.extra).toBe(0);
   }
  }
 });
 it('checks 1000 supported boards against independent maxima and existing grading counts',()=>{
  for(let seed=0;seed<1000;seed++){
   let n=seed+1;const h=Array.from({length:9},()=>{n=(n*1664525+1013904223)>>>0;return n>>>30;});
   const blocks=model(h);
   const task=RECONSTRUCTION_TASKS[seed%3],result=validateReconstruction(blocks,task);
   for(const v of RECONSTRUCTION_VIEWS){
    const cells=compareReconstructionCells(blocks,task,v),counts=comparisonCounts(cells);
    expect(counts.missing).toBe(result.views[v].missing);expect(counts.extra).toBe(result.views[v].extra);
    for(const c of cells){
     const independent=v==='top'?h[c.row*3+c.column]:v==='front'?[h[c.column],h[c.column+3],h[c.column+6]].filter(y=>y>2-c.row).length:h.slice((2-c.column)*3,(3-c.column)*3).filter(y=>y>2-c.row).length;
     expect(c.blocks.length).toBe(independent);
     expect(c.actual).toBe(independent>0);
    }
   }
  }
 });
});
