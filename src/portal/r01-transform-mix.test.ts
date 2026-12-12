import {describe,it,expect} from 'vitest';
import {MIX_ACTIONS,MIX_QUESTIONS,MIX_TOPICS,cellKey,transformCells,transformMix,mixFigure,type MixAction} from './r01-transform-mix';
describe('R01 mixed rotation and reflection',()=>{
 it('has three asymmetric shapes and exactly four distinguishable transforms per shape',()=>{
  expect(MIX_QUESTIONS).toHaveLength(12);
  expect(MIX_TOPICS).toEqual(['left-right','rotate','mirror']);
  for(let i=0;i<12;i+=4){
   const group=MIX_QUESTIONS.slice(i,i+4),source=group[0].source;
   expect(new Set(group.map(q=>q.answer)).size).toBe(4);
   expect(new Set([cellKey(source),...group.map(q=>cellKey(q.target))]).size).toBe(5);
   for(const q of group){
    const candidates=MIX_ACTIONS.filter(a=>cellKey(transformCells(source,a.id))===cellKey(q.target));
    expect(candidates.map(a=>a.id)).toEqual([q.answer]);
   }
  }
 });
 it('checks each answer using independent coordinate formulas and fixed center',()=>{
  const formulas:Record<MixAction,(p:readonly [number,number])=>readonly [number,number]>={right:([x,y])=>[-y,x],left:([x,y])=>[y,-x],half:([x,y])=>[-x,-y],mirror:([x,y])=>[-x,y]};
  for(const q of MIX_QUESTIONS){
   expect(cellKey(q.target)).toBe(cellKey(q.source.map(formulas[q.answer])));
   expect(q.source.length).toBe(q.target.length);
   expect(q.target.some(([x,y])=>x===0&&y===0)).toBe(true);
   expect(q.target.every(([x,y])=>Math.abs(x)<=3&&Math.abs(y)<=3)).toBe(true);
  }
 });
 it('uses the correct fixed-center direction for an independently specified shape',()=>{
  const p=[[0,-2],[1,0]] as const;
  expect(transformCells(p,'right')).toEqual([[2,0],[0,1]]);
  expect(transformCells(p,'left')).toEqual([[-2,0],[0,-1]]);
  expect(cellKey(transformCells(p,'mirror'))).toBe('-1,0;0,-2');
  expect(cellKey(transformCells(p,'half'))).toBe('-1,0;0,2');
 });
 it('only exposes the optional panel for its three themes, without announcing answers',()=>{
  for(const topic of MIX_TOPICS){
   const html=transformMix(topic);
   expect(html.match(/data-mix-choice=/g)).toHaveLength(4);
   expect(html).toContain('data-mix-check disabled');
   expect(html).toContain('data-count="0"');
   expect(html).not.toContain('正解は');
  }
  for(const topic of ['school','fold','constructor','__proto__',''])expect(transformMix(topic)).toBe('');
  const image=mixFigure([[0,0],[1,1]],'図');
  expect(image).toContain('role="img"');expect(image).toContain('右1マス');expect(image).toContain('中心O');
 });
});
