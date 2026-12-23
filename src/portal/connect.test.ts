import {it,expect} from 'vitest';
import {ELEMENTARY_TASKS as list,elementaryHref} from '../elementary/catalog';
import {makeProblem} from '../elementary/model';
import {AUX_TASKS} from '../auxiliary/catalog';
import {SENIOR_TASKS} from '../senior/catalog';
import {JUNIOR_TASKS} from '../junior/catalog';
import {LESSON_TASKS,LESSON_THEMES} from '../lessons/catalog';
import type {Episode} from '../progress/evidence';
import type {DailyPlan} from '../daily/session';
import {nextStep,messages} from './next-step';
import {courseResume} from './home-cards';
import {growthSummary} from './learner-growth';
import {autoEnabled} from './clear-notice';
import {COURSE_PREFIX,COURSE_RESET,readCourseAchievements} from './r01-topic-history';
const row=(taskId:string,n:number,checks=1)=>({taskId,seed:String(n),checks,correct:true,firstCorrect:checks===1,version:1,source:'portal',supported:false,updatedAt:1} as Episode);
const [a,b,c]=list;
const go=(t:typeof a,history:Episode[],n=0)=>nextStep(t.id,n,'task',history)!;
it('has exactly one pair of messages per family',()=>expect(Object.keys(messages)).toEqual(list.map(t=>t.id)));
for(const t of list)it('covers every generated figure '+t.id,()=>{
  for(let i=0;i<t.variantCount;i++){
    const p=makeProblem(t.id,i);
    expect(p.explanation).toBeTruthy();
    expect(p.diagram).toBeDefined();
  }
});
it('moves through 19 families, first unseen seed, and then finishes',()=>{
  const rows:Episode[]=[];
  for(const [i,t] of list.entries()){
    rows.push(row(t.id,0));
    expect(go(t,rows).primary?.href).toBe(elementaryHref(t.id,1));
    rows.push(row(t.id,1));
    const plan=go(t,rows,1),next=list[i+1];
    expect(plan.primary?.href).toBe(next?elementaryHref(next.id,0):'#records');
    expect(plan.secondary?.href).toBe(elementaryHref(t.id,2));
    if(next&&t.grade!==next.grade){
      expect(Number(next.grade[1])-Number(t.grade[1])).toBe(1);
      expect(plan.reason).toContain(next.grade);
    }
  }
});
it('wraps only to an unfinished peer and skips completed tasks',()=>{
  const both=(t:typeof a)=>[row(t.id,0),row(t.id,1)];
  expect(go(a,[...both(a),...both(b),row(c.id,0)]).primary?.href).toBe(elementaryHref(c.id,1));
  const rows=list.slice(1).flatMap(both);
  expect(go(b,rows).primary?.href).toBe(elementaryHref(a.id));
  expect(go(a,[...both(a),...rows]).primary?.href).toBe('#records');
});
it('offers prerequisite after two mistakes but not one',()=>{
  expect(go(c,[row(c.id,0,3)]).secondary?.href).toBe(elementaryHref(a.id));
  expect(go(c,[row(c.id,0,2)]).secondary).toBeUndefined();
  expect(go(a,[row(a.id,0,3)]).secondary).toBeUndefined();
});
it('assisted solutions advance only after all figures',()=>{
 const rows=Array.from({length:4},(_,i)=>({...row(a.id,i),supported:true}));
 expect(go(a,rows.slice(1),3).primary?.href).toBe(elementaryHref(a.id,0));
 expect(go(a,rows).primary?.href).toBe(elementaryHref(b.id));
 expect(go(a,rows).secondary).toBeUndefined();
});
it('ignores examples, old versions and imported completions',()=>{
 const r=row(a.id,1);
 expect(go(a,[row(a.id,0),{...r,version:2},{...r,mode:'example'},{...r,source:'completion'}]).progress.count).toBe(1);
});
for(const t of [AUX_TASKS[0],JUNIOR_TASKS[0],SENIOR_TASKS.find(t=>t.assessment!=='self')!])it('eight unique seeds '+t.id,()=>{
 const rows:Episode[]=[];
 for(let i=0;i<8;i++){
   rows.push(row(t.id,i));
   const p=nextStep(t.id,i,'task',rows)!;
   if(i<7)expect(p.primary?.href).toContain('seed='+(i+1));
   else expect(p.primary?.href).not.toContain('/'+t.id+'?');
 }
});
it('preserves special routes and self checks',()=>{
 for(const route of ['proof','compass'])expect(nextStep(JUNIOR_TASKS[0].id,1,route,[])).toBeUndefined();
 for(const t of SENIOR_TASKS.filter(t=>t.assessment==='self'))expect(nextStep(t.id,0,'task',[])).toBeUndefined();
});
it('respects lesson boundaries',()=>{
 const target=LESSON_THEMES.find(t=>t.prerequisiteIds.length)!;
 const group=LESSON_TASKS.filter(t=>t.themeId===target.prerequisiteIds[0]);
 expect(nextStep(group[0].id,0,'task',[])?.primary).toBeUndefined();
 expect(nextStep(group.at(-1)!.id,0,'task',[])?.primary?.href).toContain('#task/');
 expect(nextStep(group.at(-1)!.id,0,'task',LESSON_TASKS.map(t=>row(t.id,0)))?.primary?.href).toBe('#records');
});
function course(values:object[],changing=false){
 const db=new Map<string,string>();let reads=0;
 values.forEach((v,i)=>{
  const id='attempt_'+i;
  db.set(COURSE_PREFIX+id,JSON.stringify({id,step:'points',version:1,started:1,updated:2+i,seed:7,hint:false,wrong:false,support:false,reveal:false,complete:true,...v}));
 });
 db.set(COURSE_PREFIX+'invalid1','{');
 return readCourseAchievements({length:db.size,key:i=>[...db.keys()][i],getItem:k=>k===COURSE_RESET&&changing&&reads++?'new':db.get(k)??null});
}
it('counts successes, latest outcome and unique seeds within one reset epoch',()=>{
 const m=course([{}, {hint:true},{reveal:true},{complete:false,wrong:true},{epoch:'old'}]);
 expect(m.get('points')).toMatchObject({count:2,last:3,updated:5,result:'supported'});
 expect(m.get('points')!.figures.size).toBe(1);
 expect(course([{}],true).size).toBe(0);
 expect(course([{reveal:true}]).get('points')?.count).toBe(0);
 expect(course([{}]).get('points')?.result).toBe('direct');
});
it('combines stamps without counting duplicates as new tasks',()=>{
 const history=[row(a.id,0)];
 for(const rows of [[],history])for(let i=0;i<=3;i++){
  const result=growthSummary(rows,course(Array(i).fill({})));
  expect(result.completed.length).toBe(rows.length+Number(i>0));
  expect(result.repeated).toBe(Number(i>=2));
  expect(result.stamps.get('course:points')??0).toBe(i);
 }
});
it('resumes the newest activity, advancing only for two independent figures',()=>{
 const plan={steps:[]} as unknown as DailyPlan;
 const m=course([{}, {seed:8}]);
 expect(courseResume([],[],plan,m)).toContain('step=lines');
 expect(courseResume([],[],plan,course([{}, {seed:8,hint:true}]))).toContain('step=points');
 expect(courseResume([{...row(a.id,1),updatedAt:4}],[],plan,m)).toBe('');
 expect(courseResume([],[{at:3}],plan,m)).toBe('');
 expect(courseResume([],[],{...plan,steps:[{role:'basic',id:a.id,status:'opened',seed:'0'}]},m)).toContain('daily=1');
});
it('only explicit on enables automatic advance',()=>expect([null,'off','on','invalid'].map(autoEnabled)).toEqual([false,false,true,false]));

import {PortalProgress} from '../progress';
it('keeps the active seed through repeated quota errors and storage recovery',()=>{
  const values=new Map<string,string>();
  let full=true;
  const storage:Storage={
    get length(){return values.size},key:i=>[...values.keys()][i]??null,
    getItem:k=>values.get(k)??null,setItem(k,v){if(full)throw Error('quota');values.set(k,v)},
    removeItem:k=>{values.delete(k)},clear:()=>values.clear()
  };
  const records=new PortalProgress(storage,Date.now,()=>[]);
  for(const seed of ['0','1']){
    records.open(a.id,{seed});
    records.history();
    records.answer(a.id,true,false,'ok');
  }
  expect(go(a,records.history(),1).primary?.href).toBe(elementaryHref(b.id));
  records.open(b.id,{seed:'3'});
  full=false;
  records.answer(b.id,true,false,'ok');
  expect(records.history().filter(r=>r.correct).map(r=>r.seed)).toEqual(['0','1','3']);
});
