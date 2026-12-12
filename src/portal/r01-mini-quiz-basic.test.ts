import { describe,it,expect } from 'vitest';
import { QUIZ_VARIANTS,miniQuestions,handPoint,miniQuiz } from './r01-mini-quiz';
import { cellKey,patternKey,missingCells } from './r01-mini-quiz-extra';
import { basicHintFrames,basicHintInner,markedHand } from './r01-mini-quiz-basic';
import { visualHintFrames } from './r01-mini-quiz-visual';
describe('R01 remaining foundation visual hints',()=>{
 it('marks the same anatomical hand after the true orientation change, all nine conditions',()=>{
  for(let v=0;v<QUIZ_VARIANTS;v++)for(const q of miniQuestions('left-right',v)){
   const g=q.geometry;if(g.kind!=='person')throw Error('wrong kind');
   const frames=basicHintFrames('left-right',q);
   expect(frames).toHaveLength(3);
   frames.forEach((f,i)=>{
    if(f.kind!=='person')throw Error('wrong frame');
    expect(f.turns).toBe(i===1?0:g.turns);expect(f.hand).toBe(g.hand);
    expect(f.mark).toEqual(i===0?null:handPoint(f.turns,g.hand));
    if(i===2)expect(f.mark).toEqual(q.choices.find(c=>c.id===q.correct)?.point);
   });
  }
  expect(markedHand(0,'right')).toEqual([2,0]);expect(markedHand(1,'right')).toEqual([0,2]);
  expect(markedHand(2,'right')).toEqual([-2,0]);expect(markedHand(3,'right')).toEqual([0,-2]);
  expect(markedHand(3,'left')).toEqual([0,2]);
 });
 it('copies the exact point locations and undirected edges without prematurely drawing the result',()=>{
  for(let v=0;v<QUIZ_VARIANTS;v++)for(const q of miniQuestions('lines',v)){
   const g=q.geometry;if(g.kind!=='extra')throw Error('wrong kind');
   const frames=basicHintFrames('lines',q);expect(frames).toHaveLength(3);
   frames.forEach((f,i)=>{
    if(f.kind!=='lines')throw Error('wrong frame');
    expect(f.dots).toEqual(g.sample.dots);expect(f.edges).toEqual(g.sample.edges??[]);
    if(i===0){expect(f.copiedDots).toEqual([]);expect(f.copiedEdges).toEqual([]);expect(f.guideCell).toBeNull();}
    if(i===1){expect(f.copiedEdges).toEqual([]);if(!f.edges.length){expect(f.guideCell).toEqual(f.dots[0]);expect(f.copiedDots).toEqual([]);}else expect(f.copiedDots).toEqual(f.dots);}
    if(i===2){
     const actual=patternKey({dots:f.copiedDots,edges:f.copiedEdges});
     expect(actual).toBe(patternKey(g.sample));expect(actual).toBe(g.options[q.choices.findIndex(c=>c.id===q.correct)].value);
    }
   });
  }
 });
 it('fills exactly the missing squares in place, with no overlaps or outside cells',()=>{
  for(let v=0;v<QUIZ_VARIANTS;v++)for(const q of miniQuestions('compose',v)){
   const g=q.geometry;if(g.kind!=='extra')throw Error('wrong kind');
   const frames=basicHintFrames('compose',q);expect(frames).toHaveLength(3);
   frames.forEach((f,i)=>{
    if(f.kind!=='compose')throw Error('wrong frame');
    expect(f.target).toEqual(g.sample.outline);expect(f.filled).toEqual(g.sample.cells);
    expect(f.missing).toEqual(missingCells(f.target,f.filled));
    if(i<2)expect(f.placed).toEqual([]);
    else{
     expect(cellKey(f.placed)).toBe(g.options[q.choices.findIndex(c=>c.id===q.correct)].value);
     const joined=[...f.filled,...f.placed];
     expect(new Set(joined.map(c=>c.join(','))).size).toBe(joined.length);expect(cellKey(joined)).toBe(cellKey(f.target));
    }
   });
  }
 });
 it('exposes 27 new conditions and 81 step states through the shared visual panel',()=>{
  let n=0;
  for(const topic of ['left-right','lines','compose'] as const)for(let v=0;v<QUIZ_VARIANTS;v++)for(const [level,q] of miniQuestions(topic,v).entries()){
   const frames=basicHintFrames(topic,q);
   expect(visualHintFrames(topic,q,level)).toEqual(frames);expect(frames.map(f=>f.phase)).toEqual([0,1,2]);
   expect(new Set(frames.map(basicHintInner)).size,topic+' '+v+' '+level).toBe(3);
   for(const f of frames)expect(basicHintInner(f)).not.toMatch(/NaN|Infinity/);
   expect(miniQuiz(topic)).toContain('data-visual-hint');n+=frames.length;
  }
  expect(n).toBe(81);
 });
});
