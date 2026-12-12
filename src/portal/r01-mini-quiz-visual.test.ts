import { describe,it,expect } from 'vitest';
import { QUIZ_TOPICS, QUIZ_VARIANTS, miniQuestions, miniQuiz, turnPoint, reflectedPoint } from './r01-mini-quiz';
import { cellKey, unfoldedHoles } from './r01-mini-quiz-extra';
import { VISUAL_HINT_TOPICS, visualHintFrames, visualHintFigure, visualHint, rotateAt, foldPaper } from './r01-mini-quiz-visual';

describe('question-specific manually stepped visual hints',()=>{
 it('keeps the true rotation center and radius at every frame, including displaced centers',()=>{
  for(let v=0;v<QUIZ_VARIANTS;v++)for(const q of miniQuestions('rotate',v)){
   const g=q.geometry;if(g.kind!=='turn')throw Error('wrong kind');
   const frames=visualHintFrames('rotate',q);
   expect(frames).toHaveLength(3);
   const target=g.turns===3?-90:g.turns*90;
   const radius2=(g.point[0]-g.origin[0])**2+(g.point[1]-g.origin[1])**2;
   frames.forEach((f,i)=>{
    if(f.kind!=='turn')throw Error('wrong frame');
    expect(f.center).toEqual(g.origin);
    expect(f.angle).toBe([0,target/2,target][i]);
    expect((f.point[0]-f.center[0])**2+(f.point[1]-f.center[1])**2).toBeCloseTo(radius2,7);
    if(i===0)expect(f.point).toEqual(g.point);
    if(i===2){
     expect(f.point).toEqual(turnPoint(g.point,g.origin,g.turns));
     expect(f.point).toEqual(q.choices.find(c=>c.id===q.correct)?.point);
    }
   });
  }
  expect(rotateAt([0,-2],[0,0],45)).toEqual([1.414213562,-1.414213562]);
 });
 it('constructs a perpendicular through the original point and equal distances across the actual axis',()=>{
  for(let v=0;v<QUIZ_VARIANTS;v++)for(const q of miniQuestions('mirror',v)){
   const g=q.geometry;if(g.kind!=='mirror')throw Error('wrong kind');
   const frames=visualHintFrames('mirror',q);expect(frames).toHaveLength(3);
   frames.forEach((f,i)=>{
    if(f.kind!=='mirror')throw Error('wrong frame');
    expect(f.phase).toBe(i);
    const axis=g.axis==='x'?0:1,other=1-axis;
    expect(f.foot[axis]).toBe(g.offset);
    expect(f.foot[other]).toBe(g.point[other]);
    expect(Math.abs(f.source[axis]-f.foot[axis])).toBe(Math.abs(f.reflected[axis]-f.foot[axis]));
    expect(f.reflected).toEqual(reflectedPoint(g.point,g.axis,g.offset));
    expect(f.reflected).toEqual(q.choices.find(c=>c.id===q.correct)?.point);
   });
  }
 });
 it('opens actual folds in reverse order, with holes only on present paper and final answer exact',()=>{
  for(let v=0;v<QUIZ_VARIANTS;v++)for(const q of miniQuestions('fold',v)){
   const g=q.geometry;if(g.kind!=='extra')throw Error('wrong kind');
   const folds=g.sample.folds!,source=g.sample.dots![0];
   const frames=visualHintFrames('fold',q);expect(frames).toHaveLength(folds.length+1);
   frames.forEach((f,i)=>{
    if(f.kind!=='fold')throw Error('wrong frame');
    expect(f.remaining).toEqual(folds.slice(0,folds.length-i));
    expect(f.paper).toHaveLength(16/2**(folds.length-i));
    expect(f.holes).toHaveLength(2**i);
    const paper=new Set(f.paper.map(c=>c.join(',')));
    expect(f.holes.every(c=>paper.has(c.join(',')))).toBe(true);
    if(i===0)expect(cellKey(f.paper)).toBe(cellKey(g.sample.cells!));
    else expect(f.opened).toBe(folds[folds.length-i]);
    if(f.final){
     expect(cellKey(f.holes)).toBe(cellKey(unfoldedHoles(source,folds)));
     expect(cellKey(f.holes)).toBe(g.options[q.choices.findIndex(c=>c.id===q.correct)].value);
    }
   });
  }
  expect(foldPaper([])).toHaveLength(16);
 });
 it('covers exactly 45 existing patterns with accessible, different frames and no initial answer reveal',()=>{
  let count=0,frameCount=0;
  for(const topic of QUIZ_TOPICS)for(let v=0;v<QUIZ_VARIANTS;v++)for(const [level,q] of miniQuestions(topic,v).entries()){
   const frames=visualHintFrames(topic,q,level),enabled=VISUAL_HINT_TOPICS.some(t=>t===topic);
   if(!enabled){expect(frames).toHaveLength(0);expect(visualHint(topic,q)).toBe('');continue;}
   count++;frameCount+=frames.length;
   expect(frames.map(f=>f.final)).toEqual(frames.map((_,i)=>i===frames.length-1));
   const markup=visualHint(topic,q,level);
   expect(markup).toContain('data-hint-step="0"');
   expect(markup).toContain('data-hint-last="false"');
   expect(markup).not.toContain('data-hint-last="true"');
   expect(markup).toContain('data-visual-prev disabled');
   expect(new Set(frames.map(visualHintFigure)).size).toBe(frames.length);
   for(const f of frames){
    const svg=visualHintFigure(f);
    expect(svg).toContain('role="img" aria-label="');
    expect(svg).not.toMatch(/NaN|Infinity/);
   }
   expect(miniQuiz(topic)).toContain('data-quiz-visual-host');
  }
  expect(count).toBe(45);
  expect(frameCount).toBe(75+27+44);
 });
});
