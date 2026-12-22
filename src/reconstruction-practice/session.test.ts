import {it,expect} from 'vitest';
import {PracticeSession} from './session';
import {PortalProgress} from '../progress';
import {validEpisode,parseBackup} from '../progress/evidence';
import {exportFullBackup,parseFullBackup} from '../progress/full-backup';
import {stepHref} from '../daily/planner';
import {TASKS,taskHref} from '../portal/catalog';
import {elementaryHref} from '../elementary/catalog';
import {seniorById} from '../senior/catalog';
import type {Family} from './problems';
function start(family:Family='corner',seed='0'){
  const log=new PortalProgress(undefined,Date.now,()=>[]);
  const s=new PracticeSession(family,seed,{
    open:(id,seed,level)=>log.open(id,{seed,level,eligible:true}),
    support:(id,n)=>log.support(id,n),
    answer:(id,ok,supported,a)=>log.answer(id,ok,supported,a),
  });
  return {s,log};
}
it('records no check for open, empty, prediction, or navigating back',()=>{
  const {s,log}=start();
  expect(log.history()).toEqual([]);
  s.start(6);s.check();s.back();s.start(7);
  expect(log.history()).toHaveLength(1);
  expect(log.history()[0]).toMatchObject({seed:'0',eligible:true,level:'basic',checks:0,firstAnswer:null});
});
for(const hint of [0,1,2,3])it('first answer, retry, hints '+hint+' and transfer survive backup',()=>{
  const {s,log}=start();
  s.start(5);
  for(let i=0;i<hint;i++)s.support();
  s.edit('add',0);s.check();
  for(const i of [0,1,3])s.edit('add',i);
  s.check();s.explain();s.respond(2);s.openPaper();s.answer(null);s.finish();s.back();s.answer(4);
  const episodes=log.history();
  const a=episodes.find(e=>e.seed==='0')!,b=episodes.find(e=>e.seed==='paper:0')!;
  expect(a).toMatchObject({checks:2,firstCorrect:false,correct:true,hintLevel:hint,supported:hint>0});
  expect(JSON.parse(a.firstAnswer!)).toEqual({v:1,predict:5,heights:[[1,0,0],[0,0,0],[0,0,0]]});
  expect(b).toMatchObject({checks:1,level:'transfer',correct:false,supported:false});
  expect(JSON.parse(b.firstAnswer!)).toEqual({v:1,reason:2,reasonCorrect:true,choice:null});
  expect(episodes.every(validEpisode)).toBe(true);
  const progress=parseBackup(log.exportJSON());
  expect(progress.episodes).toHaveLength(2);
  const old=exportFullBackup();
  expect(parseFullBackup(JSON.stringify(old)).stars).toEqual(old.stars);
  expect(parseFullBackup(JSON.stringify({...old,progress})).progress).toEqual(progress);
});
it('accepts non-minimal correct answers and preserves first success with a wrong prediction',()=>{
  const {s,log}=start('square');
  s.start(5);
  for(const n of [0,0,1,1,3,3,4,4])s.edit('add',n);
  s.check();expect(s.page).toBe('success');
  expect(log.history()[0]).toMatchObject({firstCorrect:true,level:'applied',checks:1});
  s.explain();s.respond(1);s.openPaper();s.answer(6);
  expect(log.history().find(e=>e.seed==='paper:0')).toMatchObject({correct:true});
});
it('paper-only does not invent a reasoning response',()=>{
  const {s,log}=start('stairs','paper:3');s.answer(15);
  expect(JSON.parse(log.history()[0].firstAnswer!)).toEqual({v:1,reason:null,reasonCorrect:null,choice:15});
});
it('preserves the previous addresses outside reconstruction',()=>{
  expect(TASKS).toHaveLength(416);
  for(const {id,lab} of TASKS){
    const step={id,seed:'2',role:'check' as const,status:'ready' as const};
    if(lab==='reconstruction'){
      for(const seed of ['0','1','2','3','paper:0','paper:1','paper:2','paper:3','', '04','paper:9']){
        const suffix=/^(paper:)?[0-3]$/.test(seed)?'&seed='+seed:'';
        expect(stepHref({...step,seed})).toBe(taskHref(id)+'?view=check'+suffix+'&daily=1');
      }
    }else{
      const base=lab==='elementary'?elementaryHref(id,'2'):taskHref(id)+'?view=check'+
        (/^(jr-|aux-)/.test(id)||seniorById.has(id)?'&seed=2':'');
      expect(stepHref(step,false)).toBe(base);
    }
  }
});
