import {describe,it,expect} from 'vitest';
import {BUILDINGS,projectBlocks,validateBuilding} from '../geometry/blocks';
import {projectionRays,heightMap,comparePrediction,RAY_VIEWS} from './model';
describe('R01 fixed-frame orthographic ray observation',()=>{
 it('preserves all cubes and occupied cells in each of the nine building/view combinations',()=>{
  for(const building of BUILDINGS)for(const view of RAY_VIEWS){
   expect(validateBuilding(building.blocks)).toEqual([]);
   const rays=projectionRays(building.blocks,view);
   expect(rays).toHaveLength(9);
   expect(rays.flatMap(c=>c.blocks)).toHaveLength(building.blocks.length);
   expect(rays.filter(c=>c.blocks.length).map(c=>c.u+','+c.v).sort()).toEqual(projectBlocks(building.blocks,view).map(c=>c.u+','+c.v).sort());
   expect(new Set(rays.flatMap(c=>c.blocks.map(b=>[b.x,b.y,b.z].join(',')))).size).toBe(building.blocks.length);
  }
 });
 it('uses independent sightline fixtures for the first building and correct nearest-first order',()=>{
  const b=BUILDINGS[0].blocks;
  const f=projectionRays(b,'front')[6],s=projectionRays(b,'side')[8],t=projectionRays(b,'top')[0];
  expect(f.blocks).toEqual([{x:0,y:0,z:1},{x:0,y:0,z:0}]);
  expect(s.blocks).toEqual([{x:1,y:0,z:0},{x:0,y:0,z:0}]);
  expect(t.blocks).toEqual([{x:0,y:1,z:0},{x:0,y:0,z:0}]);
  expect(comparePrediction(f,1)).toEqual({correct:false,total:2,behind:1});
  expect(comparePrediction(f,2).correct).toBe(true);
  expect(heightMap(b)).toEqual([[2,1,0],[1,0,0],[0,0,0]]);
 });
 it('independently verifies every projection of 1000 supported height maps',()=>{
  for(let seed=0;seed<1000;seed++){
   let n=seed+1;const h=Array.from({length:3},()=>Array.from({length:3},()=>{n=(n*1664525+1013904223)>>>0;return n>>>30;}));
   const blocks=h.flatMap((row,z)=>row.flatMap((count,x)=>Array.from({length:count},(_,y)=>({x,y,z}))));
   for(const v of RAY_VIEWS){
    const rays=projectionRays(blocks,v);
    for(const c of rays){
     const expected=v==='top'?h[c.row][c.column]:v==='front'?h.filter(row=>row[c.column]>2-c.row).length:h[2-c.column].filter(height=>height>2-c.row).length;
     expect(c.blocks.length).toBe(expected);
    }
   }
  }
 });
 it('rejects out-of-range positions and invalid predictions',()=>{
  expect(()=>projectionRays([{x:3,y:0,z:0}],'front')).toThrow(RangeError);
  expect(()=>comparePrediction(projectionRays([],'top')[0],1)).toThrow(RangeError);
  expect(()=>comparePrediction(projectionRays(BUILDINGS[0].blocks,'front')[6],4)).toThrow(RangeError);
 });
});
