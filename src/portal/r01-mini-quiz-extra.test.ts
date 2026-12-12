import { describe,it,expect } from 'vitest';
import { extraBank, missingCells, unfoldedHoles, cellKey, patternKey, blockTotal, blockVisibleAbove, blockFront, type Cell } from './r01-mini-quiz-extra';
describe('extra foundation quiz geometry',()=>{
 it('compares point and undirected edge sets, not drawing order',()=>{
  const a:Cell=[0,0],b:Cell=[3,0],c:Cell=[0,3];
  expect(patternKey({dots:[a,b,c],edges:[[a,b],[b,c]]})).toBe(patternKey({dots:[c,a,b],edges:[[c,b],[b,a]]}));
  expect(patternKey({dots:[a,b,c],edges:[[a,b],[b,c]]})).not.toBe(patternKey({dots:[a,b,c],edges:[[a,c],[b,c]]}));
 });
 it('computes exact missing cells without treating a rotated piece as the same placement',()=>{
  expect(missingCells([[0,0],[1,0],[0,1],[1,1]],[[0,0],[1,0],[0,1]])).toEqual([[1,1]]);
  expect(cellKey(missingCells([[0,0],[0,1],[0,2],[1,2],[2,2]],[[0,0],[0,1]]))).toBe('0,2;1,2;2,2');
 });
 it('unfolds vertical, horizontal and double folds on cell centers',()=>{
  expect(cellKey(unfoldedHoles([2,1],['x']))).toBe('1,1;2,1');
  expect(cellKey(unfoldedHoles([0,3],['y']))).toBe('0,0;0,3');
  expect(cellKey(unfoldedHoles([3,2],['x','y']))).toBe('0,1;0,2;3,1;3,2');
  for(const x of [2,3])for(const y of [2,3]){
   const holes=unfoldedHoles([x,y],['x','y']);
   expect(holes).toHaveLength(4);
   expect(holes.every(([a,b])=>a>=0&&a<4&&b>=0&&b<4)).toBe(true);
   expect(cellKey(holes)).toBe(cellKey(unfoldedHoles([x,y],['y','x'])));
  }
 });
 it('counts stacks and computes front projections by column maxima, including empty cells',()=>{
  expect(blockTotal([[1,2],[0,3]])).toBe(6);
  expect(blockVisibleAbove([[2,1],[3,0]])).toBe(3);
  expect(blockTotal([[2,1],[3,0]])-blockVisibleAbove([[2,1],[3,0]])).toBe(3);
  expect(cellKey(blockFront([[2,3],[1,1]]))).toBe('0,2;0,3;1,1;1,2;1,3');
  expect(blockFront([[0,1],[0,2]])).toEqual([[1,3],[1,2]]);
 });
 it('authors 12 extra questions with a single answer and all diagram coordinates within the board',()=>{
  expect(Object.values(extraBank).flat()).toHaveLength(12);
  for(const q of Object.values(extraBank).flat()){
   expect(q.choices).toHaveLength(3);
   expect(q.choices.filter(c=>c.id===q.correct)).toHaveLength(1);
   for(const p of [q.geometry.sample,...q.geometry.options.flatMap(o=>o.picture?[o.picture]:[])]){
    for(const c of [...p.cells??[],...p.dots??[],...p.outline??[],...(p.edges??[]).flat()]){
     expect(c.every(n=>Number.isInteger(n)&&n>=0&&n<4)).toBe(true);
    }
   }
  }
 });
});
