import { focusGuideControl } from './r01-guide-jump';
/** Optional, question-specific two-step scaffolding. No writes or grading credit. */
import type { Quiz,QuizTopic } from './r01-mini-quiz';
import { missingCells, unfoldedHoles, blockTotal, blockVisibleAbove } from './r01-mini-quiz-extra';

export type GuideStep={prompt:string;options:readonly [string,string];correct:0|1;hint:string;reason:string};
const pair=(prompt:string,answer:string,other:string,hint:string,reason:string,swap=false):GuideStep=>{
  if(answer===other)throw Error('ambiguous guide answer');
  return {prompt,options:swap?[other,answer]:[answer,other],correct:swap?1:0,hint,reason};
};
const count=(prompt:string,n:number,unit:string,hint:string,reason:string):GuideStep=>
  pair(prompt,n+unit,(n+1)+unit,hint,reason,n%2===0);
const directionNames=['うえ','みぎ','した','ひだり'] as const;

/** Each step asks for an observable input or an intermediate relationship.
 * It never selects the answer to the original question.
 */
export function guideSteps(topic:QuizTopic,q:Quiz,level:number):readonly [GuideStep,GuideStep]{
  const g=q.geometry;
  if(g.kind==='person'){
    const direction=directionNames[g.turns],other=directionNames[(g.turns+2)%4];
    return [
      pair('ひとは どちらを むいている？',direction,other,'あたまの さきに ある さんかくの しるしを みよう。','ひとは '+direction+'を むいているね。',g.turns%2===1),
      pair('ひとが むきを かえたら、ひと じしんの みぎ手と ひだり手は？','おなじ 手の まま','みぎ手と ひだり手が いれかわる','じぶんの みぎ手を あげて、からだだけ まわしてみよう。','がめんからの みえかたは かわっても、ひと じしんの みぎ手・ひだり手は かわらないよ。',true),
    ];
  }
  if(g.kind==='turn'){
    const instruction=g.turns===1?'みぎへ 90°':g.turns===3?'ひだりへ 90°':'180°';
    return [
      pair('どの まわしかたかな？',instruction,g.turns===1?'ひだりへ 90°':g.turns===3?'180°':'みぎへ 90°','もんだいの ぶんと、ずの うえの しるしを たしかめよう。',instruction+' まわすよ。',g.turns!==1),
      pair('中心 O と てんの きょりは、まわすと どうなる？','おなじ きょり','ちがう きょりに なる','O を おさえたまま、ひもを まわす ところを おもいうかべよう。','O は うごかないよ。O と てんの きょりも かわらない。',true),
    ];
  }
  if(g.kind==='mirror'){
    const distance=Math.abs((g.axis==='x'?g.point[0]:g.point[1])-g.offset);
    const vertical=g.axis==='x';
    return [
      pair('おりめは どちらの むき？',vertical?'たて':'よこ',vertical?'よこ':'たて','はいいろの ますめと、こい てんせんを みくらべよう。',vertical?'たての おりめだから、よこの きょりを みよう。':'よこの おりめだから、たての きょりを みよう。',!vertical),
      count('もとの てんは、おりめから なんマス はなれている？',distance,'マス','おりめに まっすぐ むかって、ますめを かぞえよう。','はんたいがわも、おりめから '+distance+'マスに なるよ。'),
    ];
  }
  if(g.kind==='net'){
    const other=q.choices.map(c=>c.face).find(f=>f!==undefined&&f!==g.base)!;
    return [
      pair('どの めんから かんがえる？',g.base+' の めん',other+' の めん','もんだいの ぶんと、ふとい わくの めんを みよう。',g.base+' を きじゅんに かんがえるよ。',level%2===1),
      pair('きじゅんの めんと むかいあう めんは、おった はこの なかで？','へんを きょうゆうしない','へんを きょうゆうする','はこの そこ と ふたを てで さわる ところを おもいうかべよう。','むかいあう 2めんは はこの はんたいがわに あり、へんを きょうゆうしないよ。',true),
    ];
  }
  const p=g.sample;
  if(topic==='lines'){
    const dots=p.dots!.length,edges=p.edges?.length??0;
    return [
      count('みほんに てんは いくつ ある？',dots,'こ','てんだけを ひとつずつ かぞえよう。','みほんの てんは '+dots+'こ。'),
      edges?count('みほんの せんは なんぼん ある？',edges,'ほん','むすばれている てんの くみを 1つずつ みよう。',edges+'ほん あるね。つないだ てんの くみも みくらべよう。'):
      count('てんは ひだりから なんばんめの マス？',p.dots![0][0]+1,'ばんめ','ひだりの マスから てんの ところまで かぞえよう。','よこの ばしょを たしかめたね。うえからの ばしょも みよう。'),
    ];
  }
  if(topic==='compose'){
    const total=p.outline!.length,missing=missingCells(p.outline!,p.cells!).length;
    return [
      count('かんせいさせる わくは ぜんぶで なんマス？',total,'マス','あいている マスも、いろが ついた マスも かぞえよう。','わくは '+total+'マスだね。'),
      count('あいている ところは なんマス？',missing,'マス','すでに うまっている マスを のぞいて かぞえよう。',missing+'マス たりないね。ばしょと むきも みくらべよう。'),
    ];
  }
  if(topic==='fold'){
    const folds=p.folds!,holes=unfoldedHoles(p.dots![0],folds).length;
    return [
      count('かみは なんかい おってある？',folds.length,'かい','まんなかの てんせんと、おった あとの いろの ついた ぶぶんを みよう。',folds.length+'かい おってあるね。'),
      count('ぜんぶ ひらくと、あなは いくつに なる？',holes,'こ','1かい ひらくたびに、はんたいがわの あなも あらわれるよ。',holes+'こに なるね。あなの ばしょも たしかめよう。'),
    ];
  }
  const h=p.heights!;
  if(level===0){
    const a=h[0].reduce((x,y)=>x+y,0),b=h[1].reduce((x,y)=>x+y,0);
    return [
      count('たかさ ちずの おく（うえ）の れつは、ぜんぶで なんこ？',a,'こ','うえの 2つの かずを たそう。','おくの れつは '+a+'こ。'),
      count('たかさ ちずの まえ（した）の れつは、ぜんぶで なんこ？',b,'こ','したの 2つの かずを たそう。','まえの れつは '+b+'こ。2つの れつを あわせて みよう。'),
    ];
  }
  if(level===1){
    const total=blockTotal(h),visible=blockVisibleAbove(h);
    return [
      count('つみきは ぜんぶで なんこ？',total,'こ','たかさ ちずの かずを すべて たそう。','ぜんぶで '+total+'こ。'),
      count('うえから みえる つみきは なんこ？',visible,'こ','0 いがいの マスを ひとつずつ かぞえよう。','うえから みえるのは '+visible+'こ。ぜんぶの かずから ひこう。'),
    ];
  }
  const left=Math.max(...h.map(r=>r[0])),right=Math.max(...h.map(r=>r[1]));
  return [
    count('しょうめんの ひだりがわは なんだん？',left,'だん','ひだりの たての れつで、いちばん おおきい かずを みよう。','ひだりは '+left+'だん みえるよ。'),
    count('しょうめんの みぎがわは なんだん？',right,'だん','みぎの たての れつで、いちばん おおきい かずを みよう。','みぎは '+right+'だん。2つの だんを ならべた ずを さがそう。'),
  ];
}
const esc=(v:string)=>v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
function stageMarkup(steps:readonly GuideStep[],index:0|1):string{
 const s=steps[index];
 return '<div data-guide-stage="'+index+'" data-guide-status="ready"><p class="r01-guide-counter">かんがえる '+(index+1)+' / 2</p>'+
   '<h3 data-guide-heading tabindex="-1">'+esc(s.prompt)+'</h3>'+
   '<div class="r01-guide-choices" role="group" aria-label="小さな問いの答え">'+s.options.map((label,i)=>'<button type="button" data-guide-choice="'+i+'" aria-pressed="false">'+esc(label)+'</button>').join('')+'</div>'+
   '<p data-guide-feedback role="status" aria-live="polite"></p>'+
   '<div class="r01-guide-actions">'+(index===1?'<button type="button" data-guide-back>まえの かんがえ</button>':'')+
   '<button type="button" data-guide-next hidden>'+(index===0?'つぎの かんがえ →':'もんだいに もどる →')+'</button>'+
   '<button type="button" data-guide-skip>ここは とばす</button></div></div>';
}
export function quizGuide(topic:QuizTopic,q:Quiz,level:number):string{
 return '<details class="r01-quiz-guide" data-quiz-guide><summary>ひとつずつ かんがえる（2つの ヒント）</summary>'+
  '<div class="r01-guide-body"><p>うえの ずを みながら、ちいさな といを 2つ たしかめよう。とばしても いいよ。</p>'+
  stageMarkup(guideSteps(topic,q,level),0)+'</div></details>';
}
/** All state lives in this question's optional disclosure. Rebuilding a question
 * removes it. No event is passed to the main quiz grading state.
 */
export function handleQuizGuide(lab:HTMLElement,button:HTMLButtonElement,topic:QuizTopic,q:Quiz,level:number):boolean{
 const panel=button.closest<HTMLDetailsElement>('[data-quiz-guide]');
 if(!panel||!lab.contains(panel))return false;
 const stage=panel.querySelector<HTMLElement>('[data-guide-stage]');
 if(!stage)return true;
 const steps=guideSteps(topic,q,level),index=stage.dataset.guideStage==='1'?1:0;
 const item=steps[index];
 function show(next:0|1){
   stage!.outerHTML=stageMarkup(steps,next);
   panel!.querySelector<HTMLElement>('[data-guide-heading]')?.focus();
 }
 function returnToQuiz(){
   panel!.open=false;
   const choice=lab.querySelector<HTMLButtonElement>('[data-quiz-choice]:not(:disabled)');
   (choice??lab.querySelector<HTMLButtonElement>('[data-quiz-reset]'))?.focus();
 }
 if(button.hasAttribute('data-guide-skip')){returnToQuiz();return true;}
 if(button.hasAttribute('data-guide-back')){show(0);return true;}
 if(button.hasAttribute('data-guide-next')){
  if(stage.dataset.guideStatus==='correct'){
   if(index===0)show(1);else returnToQuiz();
  }
  return true;
 }
 const raw=button.dataset.guideChoice;
 if((raw!=='0'&&raw!=='1')||stage.dataset.guideStatus==='correct')return true;
 const ok=Number(raw)===item.correct;
 stage.dataset.guideStatus=ok?'correct':'retry';
 for(const b of stage.querySelectorAll<HTMLButtonElement>('[data-guide-choice]')){
  b.setAttribute('aria-pressed',String(b===button));
  b.disabled=ok;
 }
 stage.querySelector<HTMLElement>('[data-guide-feedback]')!.textContent=ok?'そうだね。 '+item.reason:'もういちど みてみよう。 '+item.hint;
 const next=stage.querySelector<HTMLButtonElement>('[data-guide-next]')!;
 next.hidden=!ok;
 if(ok)focusGuideControl(next);
 return true;
}
