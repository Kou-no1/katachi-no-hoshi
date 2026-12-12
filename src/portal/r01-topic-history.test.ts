import { describe, it, expect } from 'vitest';
import { COURSE_PREFIX, COURSE_RESET, COURSE_SEEDS, TOPIC_STEPS, readTopicHistory, readCourseHistory, courseRecommendations, courseRecommendationPanel, parentCourseSummary, parentCoursePanel } from './r01-topic-history';
const row = (id: string, step='points', seed=7, flags: Record<string, unknown>={}) =>
  ({version:1,id,step,seed,started:1,updated:2,hint:false,support:false,wrong:false,reveal:false,complete:true,...flags});
function storage(entries: Record<string,string>) {
  const m = new Map(Object.entries(entries));
  return {get length(){return m.size;},key:(i:number)=>[...m.keys()][i]??null,getItem:(key:string)=>m.get(key)??null};
}
const saved = (...rows: ReturnType<typeof row>[]) => Object.fromEntries(rows.map(r=>[COURSE_PREFIX+r.id,JSON.stringify(r)]));
describe('read-only existing course journal on topic entrances',()=>{
  it('maps every one of the 15 steps to one topic, not to school',()=>{
    expect(Object.keys(TOPIC_STEPS)).toHaveLength(8);
    const steps=Object.values(TOPIC_STEPS).flat();
    expect(steps).toHaveLength(15);
    expect(new Set(steps).size).toBe(15);
    expect([...steps].sort()).toEqual(Object.keys(COURSE_SEEDS).sort());
    expect(readTopicHistory(storage({})).size).toBe(0);
  });
  it('preserves actual support, retry, answer viewing and no credit for opening',()=>{
    const history=readTopicHistory(storage(saved(
      row('points-001'),row('left-0001','left-right',7,{hint:true}),
      row('rotate001','rotate',11,{wrong:true}),
      row('mirror001','mirror',8,{reveal:true}),
      row('fold00001','fold-one',11,{complete:false,hint:true}),
      row('blocks001','total',9,{complete:false,wrong:true}),
      row('net000001','net',17,{complete:false})
    )));
    expect([...history.entries()].map(([k,v])=>[k,v.result])).toEqual([
      ['lines','direct'],['left-right','supported'],['rotate','supported'],['mirror','observed'],['fold','help-only'],['blocks','retry']]);
    expect(history.get('mirror')?.label).toBe('こたえを みた');
  });
  it('shows latest attempt by course ordering and its actual step, not best outcome',()=>{
    const h=readTopicHistory(storage(saved(row('points-001','points',7,{started:1,updated:100}),
      row('lines-0001','lines',44,{started:2,updated:3,complete:false,hint:true}))));
    expect(h.get('lines')).toMatchObject({step:'lines',title:'せんを つなぐ',result:'help-only'});
  });
  it('retains the last observation for each individual step independently of the theme summary',()=>{
    const s=storage(saved(row('points-001','points',7),row('lines-0001','lines',44,{started:3,updated:4,complete:false,hint:true})));
    const history=readCourseHistory(s);
    expect(history.topics.get('lines')?.step).toBe('lines');
    expect(history.steps.get('points')?.result).toBe('direct');
    expect(history.steps.get('lines')?.result).toBe('help-only');
    expect(history.steps.has('compose')).toBe(false);
  });
  it('excludes stale generations, malformed records, unknown steps, invalid seeds and key mismatches',()=>{
    const entries={...saved(row('old-00001'),row('new-00001','net',17,{epoch:'reset-new'}),
      row('bad-seed1','points',999,{epoch:'reset-new'}),row('bad-step1','constructor',7,{epoch:'reset-new'}),
      row('bad-flag1','mirror',8,{epoch:'reset-new',hint:'true'}),row('bad-time1','fold-one',11,{epoch:'reset-new',started:3,updated:2})),
      [COURSE_RESET]:'reset-new',[COURSE_PREFIX+'mismatch']:JSON.stringify(row('real-id01','points',7,{epoch:'reset-new'})),
      [COURSE_PREFIX+'bad-json1']:'{','unrelated':JSON.stringify(row('unrelated','points',7))};
    expect([...readTopicHistory(storage(entries)).keys()]).toEqual(['net']);
  });
  it('does not show stale records when reset changes during the scan or storage is unavailable',()=>{
    const s=storage(saved(row('points-001')));let reads=0;
    expect(readTopicHistory({...s,getItem:key=>key===COURSE_RESET?(++reads===1?null:'reset-new'):s.getItem(key)}).size).toBe(0);
    expect(readTopicHistory({length:1,key:()=>{throw Error('denied')},getItem:()=>null}).size).toBe(0);
    const partial=storage(saved(row('points-001'),row('mirror001','mirror',8)));
    expect(readTopicHistory({...partial,getItem:key=>key===COURSE_PREFIX+'mirror001'?(()=>{throw Error('denied')})():partial.getItem(key)}).size).toBe(0);
  });
});

describe('optional read-only course recommendations',()=>{
  it('has no recommendations for absent, direct or help-only observations',()=>{
    for(const entries of [{},saved(row('direct001'),row('help00001','rotate',11,{complete:false,hint:true}))]){
      expect(courseRecommendations(readCourseHistory(storage(entries)).steps)).toEqual([]);
    }
    expect(courseRecommendationPanel()).toContain('data-r01-recommend hidden');
  });
  it('prioritizes an unfinished retry, then answer viewing, then supported completion',()=>{
    const h=readCourseHistory(storage(saved(row('rot-00001','rotate',11,{hint:true}),
      row('fold-0001','fold-two',12,{complete:false,wrong:true}),row('net-00001','net',17,{reveal:true}))));
    const rec=courseRecommendations(h.steps);
    expect(rec.map(r=>[r.sourceStep,r.targetStep,r.topic,r.result])).toEqual([['fold-two','fold-one','fold','retry'],['net','net','net','observed']]);
    expect(rec[0].href).toBe('./r01-course/index.html?topic=fold&step=fold-one');
    expect(rec[0].reason).toContain('みなおしちゅう');
  });
  it('uses a more basic step unless its latest attempt was direct',()=>{
    const r=row('transform1','transform',19,{complete:false,wrong:true});
    const rec=(...rows:ReturnType<typeof row>[])=>courseRecommendations(readCourseHistory(storage(saved(...rows))).steps)[0];
    expect(rec(r).targetStep).toBe('rotate');
    expect(rec(r,row('rotate001','rotate',11)).targetStep).toBe('transform');
    expect(rec(row('fold-one1','fold-one',11,{complete:false,wrong:true}))).toMatchObject({targetStep:'mirror',topic:'mirror'});
    expect(rec(row('blocks001','hidden',9,{complete:false,wrong:true}))).toMatchObject({targetStep:'total',topic:'blocks'});
  });
  it('selects at most one per source and destination theme, and only real mapped steps',()=>{
    const entries=Object.entries(COURSE_SEEDS).map(([step,seeds],i)=>row('review-'+String(i).padStart(4,'0'),step,seeds[0],{complete:false,wrong:true}));
    for(const entry of entries){
      const rec=courseRecommendations(readCourseHistory(storage(saved(entry))).steps);
      expect(rec).toHaveLength(1);
      expect(TOPIC_STEPS[rec[0].topic]).toContain(rec[0].targetStep);
    }
    const rec=courseRecommendations(readCourseHistory(storage(saved(...entries))).steps);
    expect(rec).toHaveLength(2);
    expect(new Set(rec.map(r=>r.topic)).size).toBe(2);
  });
  it('stops suggesting a step after the latest real attempt is direct and ignores reset records',()=>{
    const old=row('rotate001','rotate',11,{complete:false,wrong:true});
    const fresh=row('rotate002','rotate',12,{started:3,updated:4});
    expect(courseRecommendations(readCourseHistory(storage(saved(old,fresh))).steps)).toEqual([]);
    expect(courseRecommendations(readCourseHistory(storage({...saved(old),[COURSE_RESET]:'new-epoch'})).steps)).toEqual([]);
  });
});

describe('parent course dashboard',()=>{
 it('includes exactly the 8 groups and 15 existing steps, not a mastery measure',()=>{
  const s=parentCourseSummary(new Map());
  expect(s.groups).toHaveLength(8);
  expect(s.total).toBe(15);
  expect(s.counts).toEqual({direct:0,supported:0,observed:0,retry:0,'help-only':0,unrecorded:15});
  expect(s.groups.flatMap(g=>g.steps.map(r=>r.step)).sort()).toEqual(Object.keys(COURSE_SEEDS).sort());
  const html=parentCoursePanel();
  expect(html.match(/data-parent-step-link=/g)).toHaveLength(15);
  expect(html).toContain('正答率・能力・習得度を判定するものではありません');
  for(const g of s.groups)for(const r of g.steps)expect(html).toContain('href="./r01-course/index.html?topic='+g.topic+'&amp;step='+r.step+'"');
 });
 it('uses only the latest actual observation of each step, keeping every outcome distinct',()=>{
  const rows=saved(row('points001','points',7,{complete:false,wrong:true}),row('points002','points',8,{started:3,updated:4}),
   row('lines0001','lines',44,{hint:true}),row('mirror001','mirror',8,{reveal:true}),
   row('fold00001','fold-one',11,{complete:false,wrong:true}),row('blocks001','total',9,{complete:false,support:true}),
   row('net000001','net',17,{complete:false}),row('badseed01','compose',999));
  const summary=parentCourseSummary(readCourseHistory(storage(rows)).steps);
  expect(summary.counts).toEqual({direct:1,supported:1,observed:1,retry:1,'help-only':1,unrecorded:10});
  expect(summary.groups.find(g=>g.topic==='lines')?.steps.map(s=>s.status)).toEqual(['direct','supported']);
  expect(summary.groups.find(g=>g.topic==='net')?.steps[0].status).toBe('unrecorded');
  expect(parentCourseSummary(readCourseHistory(storage({...rows,[COURSE_RESET]:'new'})).steps).counts.unrecorded).toBe(15);
 });
});
