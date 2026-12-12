import { describe,it,expect } from 'vitest';
import { QUIZ_TOPICS,QUIZ_VARIANTS,miniQuestions,miniQuiz } from './r01-mini-quiz';
import { guideSteps,quizGuide } from './r01-mini-quiz-guide';
const read=(s:ReturnType<typeof guideSteps>[number])=>s.options[s.correct];
describe('question-specific tiny thinking steps',()=>{
 it('gives two distinct optional questions with one valid answer for all 72 patterns',()=>{
  let n=0;
  for(const topic of QUIZ_TOPICS)for(let variant=0;variant<QUIZ_VARIANTS;variant++){
   const qs=miniQuestions(topic,variant);
   qs.forEach((q,level)=>{
    const steps=guideSteps(topic,q,level);
    expect(steps).toHaveLength(2);
    expect(steps[0].prompt).not.toBe(steps[1].prompt);
    for(const s of steps){
     expect(s.options).toHaveLength(2);
     expect(new Set(s.options).size).toBe(2);
     expect([0,1]).toContain(s.correct);
     expect(s.prompt.length).toBeGreaterThan(5);
     expect(s.hint.length).toBeGreaterThan(5);
     expect(s.reason.length).toBeGreaterThan(5);
    }
    const markup=quizGuide(topic,q,level);
    expect(markup).toContain('data-guide-stage="0"');
    expect(markup.match(/data-guide-choice=/g)).toHaveLength(2);
    expect(markup).toContain('data-guide-next hidden');
    expect(markup).not.toContain('data-guide-answer');
    n+=steps.length;
   });
   expect(miniQuiz(topic)).toContain('data-quiz-guide-host');
  }
  expect(n).toBe(144);
 });
 it('uses actual facing direction, turn instruction, fold direction and reference face',()=>{
  const right=miniQuestions('left-right',1)[2],turn=miniQuestions('rotate',0)[1],mirror=miniQuestions('mirror',1)[0],net=miniQuestions('net',0)[1];
  expect(guideSteps('left-right',right,2).map(read)).toEqual(['ひだり','おなじ 手の まま']);
  expect(guideSteps('rotate',turn,1).map(read)).toEqual(['ひだりへ 90°','おなじ きょり']);
  expect(guideSteps('mirror',mirror,0).map(read)).toEqual(['たて','1マス']);
  expect(guideSteps('net',net,1).map(read)).toEqual(['A の めん','へんを きょうゆうしない']);
 });
 it('uses actual counts from points, missing squares and unfolding',()=>{
  expect(guideSteps('lines',miniQuestions('lines')[0],0).map(read)).toEqual(['1こ','2ばんめ']);
  expect(guideSteps('lines',miniQuestions('lines')[2],2).map(read)).toEqual(['4こ','3ほん']);
  expect(guideSteps('compose',miniQuestions('compose')[1],1).map(read)).toEqual(['6マス','2マス']);
  expect(guideSteps('fold',miniQuestions('fold')[2],2).map(read)).toEqual(['2かい','4こ']);
 });
 it('breaks block totals, hidden cubes and projections into independent correct subtotals',()=>{
  expect(guideSteps('blocks',miniQuestions('blocks')[0],0).map(read)).toEqual(['3こ','3こ']);
  expect(guideSteps('blocks',miniQuestions('blocks')[1],1).map(read)).toEqual(['6こ','3こ']);
  expect(guideSteps('blocks',miniQuestions('blocks')[2],2).map(read)).toEqual(['2だん','3だん']);
  expect(guideSteps('blocks',miniQuestions('blocks',1)[2],2).map(read)).toEqual(['3だん','2だん']);
 });
});
