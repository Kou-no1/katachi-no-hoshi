import {describe,it,expect} from 'vitest';
import {PAPER_FOLLOWUPS,paperFollowup,paperCycle} from './r01-paper-cycle';
import {guidePage} from './r01-guide';
import {miniQuestions,miniQuiz,validQuizStart} from './r01-mini-quiz';
import {MIX_QUESTIONS,transformMix} from './r01-transform-mix';
describe('R01 paper learning cycle',()=>{
 it('maps exactly four sheets, and only their matching topic can request a follow-up',()=>{
  expect(PAPER_FOLLOWUPS.map(x=>x.sheet)).toEqual(['quarter','turn','mirror','mixed']);
  for(const row of PAPER_FOLLOWUPS){
   expect(paperFollowup(row.topic,row.sheet)).toBe(row);
   expect(paperFollowup(row.topic==='rotate'?'mirror':'rotate',row.sheet)).toBeUndefined();
   const html=paperCycle(row.topic);
   expect(html).toContain('./r01-family-paper/index.html?sheet='+row.sheet);
   expect(html).toContain('#check/'+row.topic+'?paper='+row.sheet);
  }
  for(const v of ['constructor','__proto__','',null,undefined])expect(paperFollowup('rotate',v)).toBeUndefined();
  expect(paperCycle('fold')).toBe('');
 });
 it('opens a validated existing question with matching operation and zero completion',()=>{
  const expected=['A','B','A','mirror'];
  for(const [i,row] of PAPER_FOLLOWUPS.entries()){
   const html=guidePage(row.topic,row.sheet),practice=row.practice;
   expect(html.match(/data-r01-paper-return-focus/g)).toHaveLength(1);
   expect(html).toContain('data-paper-return-note');
   if(practice.kind==='quiz'){
    const q=miniQuestions(row.topic,practice.variant)[practice.level];
    expect(q.correct).toBe(expected[i]);
    expect(html).toContain('open data-quiz-start-level="'+practice.level+'" data-quiz-start-variant="'+practice.variant+'"');
    expect(html).toContain('data-completed="0"');
    expect(html).toContain('data-quiz-check disabled');
   }else{
    expect(MIX_QUESTIONS[practice.index].answer).toBe(expected[i]);
    expect(html).toContain('open data-mix-start="'+practice.index+'"');
    expect(html).toContain('data-count="0"');
   }
  }
 });
 it('preserves the original default entry and rejects out-of-range positions',()=>{
  expect(guidePage('rotate')).not.toContain('data-r01-paper-return-focus');
  expect(guidePage('rotate','mirror')).not.toContain('data-r01-paper-return-focus');
  expect(guidePage('mirror','unknown')).not.toContain('data-r01-paper-return-focus');
  expect(guidePage('school','quarter')).not.toContain('data-r01-paper-return-focus');
  for(const start of [{level:-1,variant:0},{level:3,variant:1},{level:0,variant:3},{level:1,variant:0.5}]){
   expect(validQuizStart(start)).toBeUndefined();
   expect(miniQuiz('rotate',start)).not.toContain('data-r01-paper-return-focus');
  }
  for(const index of [-1,12,1.5,NaN])expect(transformMix('rotate',index)).not.toContain('data-r01-paper-return-focus');
 });
});
