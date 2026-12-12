import { describe,it,expect } from 'vitest';
import { QUIZ_TOPICS, QUIZ_VARIANTS, miniQuestions, quizFigure, miniQuiz, turnPoint, reflectedPoint, handPoint, STRIP_OPPOSITE } from './r01-mini-quiz';
import { NET_OPPOSITE } from './r01-mini-lab';
import { cellKey, patternKey, unfoldedHoles, missingCells, blockTotal, blockVisibleAbove, blockFront } from './r01-mini-quiz-extra';
const expected=[
 {'left-right':['B','C','A'],rotate:['B','C','A'],mirror:['A','C','B'],net:['B','C','A'],lines:['B','C','A'],compose:['B','A','C'],fold:['A','B','C'],blocks:['B','C','A']},
 {'left-right':['C','A','A'],rotate:['A','C','B'],mirror:['B','A','C'],net:['A','B','C'],lines:['C','A','B'],compose:['C','B','A'],fold:['B','B','B'],blocks:['B','B','B']},
 {'left-right':['B','C','C'],rotate:['C','A','C'],mirror:['A','C','B'],net:['B','A','B'],lines:['A','B','C'],compose:['A','C','B'],fold:['C','C','C'],blocks:['A','A','C']}
] as const;
describe('R01 finite repeat-practice condition banks',()=>{
 it('has 72 accessible question patterns with one valid answer each',()=>{
  expect(QUIZ_VARIANTS).toBe(3);
  for(const topic of QUIZ_TOPICS)for(let v=0;v<QUIZ_VARIANTS;v++){
   const qs=miniQuestions(topic,v);
   expect(qs).toHaveLength(3);
   expect(qs.map(q=>q.correct),topic+' variant '+v).toEqual(expected[v][topic]);
   for(const q of qs){
    expect(q.choices.map(c=>c.id)).toEqual(['A','B','C']);
    expect(new Set(q.choices.map(c=>c.label)).size).toBe(3);
    expect(q.choices.filter(c=>c.id===q.correct)).toHaveLength(1);
    expect(quizFigure(q)).not.toContain('正解は');
    expect(quizFigure(q,q.correct,true)).toContain('正解は'+q.correct);
    const g=q.geometry,c=q.choices.find(c=>c.id===q.correct)!;
    if(g.kind==='person')expect(c.point).toEqual(handPoint(g.turns,g.hand));
    else if(g.kind==='turn')expect(c.point).toEqual(turnPoint(g.point,g.origin,g.turns));
    else if(g.kind==='mirror')expect(c.point).toEqual(reflectedPoint(g.point,g.axis,g.offset));
    else if(g.kind==='net')expect(c.face).toBe((g.layout==='cross'?NET_OPPOSITE:STRIP_OPPOSITE)[g.base]);
    else {
     const p=g.sample,o=g.options[q.choices.indexOf(c)];
     if(topic==='lines')expect(o.value).toBe(patternKey(p));
     else if(topic==='compose')expect(o.value).toBe(cellKey(missingCells(p.outline!,p.cells!)));
     else if(topic==='fold')expect(o.value).toBe(cellKey(unfoldedHoles(p.dots![0],p.folds!)));
     else if(q===qs[0])expect(o.value).toBe(String(blockTotal(p.heights!)));
     else if(q===qs[1])expect(o.value).toBe(String(blockTotal(p.heights!)-blockVisibleAbove(p.heights!)));
     else expect(o.value).toBe(cellKey(blockFront(p.heights!)));
     for(const pic of [p,...g.options.flatMap(o=>o.picture?[o.picture]:[])]){
      for(const cell of [...pic.cells??[],...pic.dots??[],...pic.outline??[],...(pic.edges??[]).flat()])
       expect(cell.every(n=>Number.isInteger(n)&&n>=0&&n<4)).toBe(true);
     }
    }
   }
  }
 });
 it('changes the actual source condition in every skill slot, not merely the answer order',()=>{
  for(const topic of QUIZ_TOPICS)for(let level=0;level<3;level++){
   const qs=Array.from({length:QUIZ_VARIANTS},(_,v)=>miniQuestions(topic,v)[level]);
   const conditions=qs.map(q=>JSON.stringify(q.geometry.kind==='extra'?q.geometry.sample:q.geometry));
   expect(new Set(conditions).size,topic+' level '+level).toBe(3);
   expect(new Set(qs.map(q=>quizFigure(q))).size).toBe(3);
  }
 });
 it('does not change the original default or expose an invalid bank',()=>{
  for(const topic of QUIZ_TOPICS){
   expect(miniQuestions(topic)).toBe(miniQuestions(topic,0));
   expect(miniQuiz(topic)).toContain('data-quiz-variant-label');
   expect(miniQuiz(topic)).toContain('data-variant="0"');
  }
  for(const v of [-1,3,1.5,NaN])expect(()=>miniQuestions('rotate',v)).toThrow(RangeError);
 });
});
