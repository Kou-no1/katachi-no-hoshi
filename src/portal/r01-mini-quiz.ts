/** Three freely selectable practice questions per topic. No journal or mastery writes. */
import { type MiniTopic, cw, mirrorX, NET_FACES, NET_OPPOSITE, STRIP_FACES, STRIP_OPPOSITE } from './r01-mini-lab';
import './r01-mini-quiz.css';
import { guideJumpBack, focusGuideControl } from './r01-guide-jump';
import { quizGuide, handleQuizGuide } from './r01-mini-quiz-guide';
import { visualHint, handleVisualHint } from './r01-mini-quiz-visual';
import { EXTRA_TOPICS, extraBank, extraAlternatives, extraFigure, type ExtraTopic, type ExtraGeometry } from './r01-mini-quiz-extra';
export const QUIZ_TOPICS=['left-right','rotate','mirror','net',...EXTRA_TOPICS] as const;
export type QuizTopic=MiniTopic|ExtraTopic;
export function isQuizTopic(value:unknown):value is QuizTopic{return typeof value==='string' && QUIZ_TOPICS.includes(value as QuizTopic);}
type Point = readonly [number,number];
type Face = keyof typeof NET_OPPOSITE;
type Choice = { id: string; label: string; point?: Point; face?: Face };
type Person = { kind:'person'; turns:0|1|2|3; hand:'right'|'left' };
type Turn = { kind:'turn'; origin:Point; point:Point; turns:1|2|3 };
type Mirror = { kind:'mirror'; point:Point; axis:'x'|'y'; offset:number };
type Net = { kind:'net'; base:Face; layout:'cross'|'strip' };
type Geometry = Person|Turn|Mirror|Net|ExtraGeometry;
export type Quiz = { title:string; prompt:string; hint:string; reason:string; geometry:Geometry; choices:readonly Choice[]; correct:string };
const keys=['A','B','C'] as const;
const position=([x,y]:Point)=> (x===0?'よこは 中心':x<0?'ひだり '+(-x)+'マス':'みぎ '+x+'マス')+'、'+(y===0?'たては 中心':y<0?'うえ '+(-y)+'マス':'した '+y+'マス');
const eq=([x,y]:Point,[a,b]:Point)=>x===a&&y===b;
export function turnPoint(p:Point,origin:Point,turns:number):Point {
  let r:Point=[p[0]-origin[0],p[1]-origin[1]];
  for(let i=0;i<turns;i++)r=cw(r);
  return [r[0]+origin[0],r[1]+origin[1]];
}
export function reflectedPoint(p:Point,axis:'x'|'y',offset:number):Point {
  if(axis==='x') { const r=mirrorX([p[0]-offset,p[1]]);return [r[0]+offset,r[1]]; }
  return [p[0],2*offset-p[1]];
}
export function handPoint(turns:number,hand:'right'|'left'):Point {
  return turnPoint([hand==='right'?2:-2,0],[0,0],turns);
}
export { STRIP_FACES, STRIP_OPPOSITE } from './r01-mini-lab';
function pointQuestion(title:string,prompt:string,hint:string,reason:string,geometry:Person|Turn|Mirror,points:readonly Point[],answer:Point):Quiz {
  const screenSide=([x,y]:Point)=>'がめんの '+(x<0?'ひだり':x>0?'みぎ':y<0?'うえ':'した');
  const labelFor=(p:Point)=>geometry.kind==='person'?screenSide(p):geometry.kind==='turn'?
    'O から '+position([p[0]-geometry.origin[0],p[1]-geometry.origin[1]]):'ずの まんなかから '+position(p);
  const choices=points.map((p,i)=>({id:keys[i],label:labelFor(p),point:p}));
  const correct=choices.filter(c=>eq(c.point,answer));
  if(points.length!==3||new Set(points.map(p=>p.join(','))).size!==3||correct.length!==1)throw Error('invalid mini quiz choices');
  return {title,prompt,hint,reason,geometry,choices,correct:correct[0].id};
}
function personQuiz(turns:Person['turns'],hand:Person['hand'],points:readonly Point[],title:string,reason:string):Quiz {
  return pointQuestion(title,'この ひとの '+(hand==='right'?'みぎ手':'ひだり手')+'は どこかな？',
    'ひとと おなじ むきに なって、じぶんの 手を あげてみよう。',reason,{kind:'person',turns,hand},points,handPoint(turns,hand));
}
function turnQuiz(title:string,origin:Point,p:Point,turns:Turn['turns'],points:readonly Point[],reason:string):Quiz {
  const instruction=turns===1?'みぎへ 90°':turns===3?'ひだりへ 90°':'180°';
  return pointQuestion(title,'O の まわりに '+instruction+' まわすと、● は どこへ いく？',
    '中心 O は うごかさないよ。O からの きょりを かえず、てんを まわそう。',reason,{kind:'turn',origin,point:p,turns},points,turnPoint(p,origin,turns));
}
function mirrorQuiz(title:string,p:Point,axis:Mirror['axis'],offset:number,points:readonly Point[],reason:string):Quiz {
  return pointQuestion(title,'おりめで かさなる てんは どれかな？','おりめに まっすぐ すすんで、はんたいがわの おなじ きょりを さがそう。',reason,{kind:'mirror',point:p,axis,offset},points,reflectedPoint(p,axis,offset));
}
function netQuiz(title:string,base:Face,layout:Net['layout'],faces:readonly Face[],reason:string):Quiz {
  const opposite=(layout==='cross'?NET_OPPOSITE:STRIP_OPPOSITE)[base];
  const choices=faces.map((face,i)=>({id:keys[i],label:face+' の めん',face}));
  if(faces.length!==3||new Set(faces).size!==3||faces.includes(base)||!faces.includes(opposite))throw Error('invalid net quiz');
  return {title,prompt:base+' と むかいあう めんは どれかな？',hint:'えらんだ めんを そこに して、まわりの めんを たちあげよう。',reason,geometry:{kind:'net',base,layout},choices,correct:choices.find(c=>c.face===opposite)!.id};
}
const bank:Record<QuizTopic,readonly Quiz[]>={
  ...extraBank,
  'left-right':[
    personQuiz(0,'right',[[-2,0],[2,0],[0,2]],'おなじ むき','ひとは うえを むいているから、みぎ手は がめんの みぎがわ。'),
    personQuiz(2,'right',[[0,-2],[2,0],[-2,0]],'はんぶん まわる','ひとは したを むいているから、ひと じしんの みぎ手は がめんの ひだりがわ。'),
    personQuiz(1,'left',[[0,-2],[0,2],[-2,0]],'よこを むく','ひとは みぎを むいているよ。ひと じしんの ひだり手は がめんの うえがわ。'),
  ],
  rotate:[
    turnQuiz('みぎへ 90°',[0,0],[0,-2],1,[[-2,0],[2,0],[0,2]],'O の うえ 2マスの てんは、みぎ 2マスに うつる。'),
    turnQuiz('ひだりへ 90°',[0,0],[2,-1],3,[[1,2],[-2,1],[-1,-2]],'O から みぎ2、うえ1の てんは、ひだり1、うえ2に うつる。'),
    turnQuiz('中心が ちがう 180°',[1,0],[-1,-1],2,[[3,1],[-3,1],[1,2]],'O を はさんで まはんたい。O から みぎ2、した1に なるよ。'),
  ],
  mirror:[
    mirrorQuiz('たての おりめ',[-2,-1],'x',0,[[2,-1],[2,1],[1,-1]],'おりめから みぎに 2マス。もとの てんと たかさは おなじ。'),
    mirrorQuiz('よこの おりめ',[1,-2],'y',0,[[-1,2],[1,-1],[1,2]],'おりめから したに 2マス。もとの てんと よこの ばしょは おなじ。'),
    mirrorQuiz('おりめが うごく',[-1,1],'x',1,[[2,1],[3,1],[3,-1]],'おりめは 中心より みぎ1マス。もとの てんは おりめの ひだり2マスだから、みぎ2マスの てんと かさなる。'),
  ],
  net:[
    netQuiz('そこ と ふた','B','cross',['A','F','E'],'B の 4へんに つながる めんは よこ。F が ふたに なる。'),
    netQuiz('そこを かえる','A','cross',['E','B','C'],'A と C は B の りょうがわ。おると むかいあう めんに なる。'),
    netQuiz('ちがう てんかいず','D','strip',['E','C','F'],'4つ よこに つながった めんを まくと、D と E が りょうはしを ふさぐ。'),
  ],
};
/** Each of the three skill slots has three finite, checked conditions.
 * Variants preserve the exercise type and change the question, not just the answer order.
 */
export const QUIZ_VARIANTS=3;
const QUIZ_LEVELS=3;
export const QUIZ_TRAIL_TOTAL=QUIZ_LEVELS*QUIZ_VARIANTS;
/** Session-only completion, not independent mastery or a saved learning record. */
function practiceIndex(level:number,variant:number):number {
  if(!Number.isInteger(level)||level<0||level>=QUIZ_LEVELS||!Number.isInteger(variant)||variant<0||variant>=QUIZ_VARIANTS)
    throw RangeError('mini quiz practice position outside bank');
  return level*QUIZ_VARIANTS+variant;
}
export function completePractice(mask:number,level:number,variant:number):number {
  return mask | (1<<practiceIndex(level,variant));
}
export function completedPracticeCount(mask:number):number {
  let count=0;
  for(let i=0;i<QUIZ_TRAIL_TOTAL;i++)if(mask&(1<<i))count++;
  return count;
}
/** Finish the current drawing first; then try another condition of the same skill before advancing. */
export function nextUnfinishedPractice(mask:number,level:number,variant:number):{level:number;variant:number}|undefined {
  const current=practiceIndex(level,variant);
  if(!(mask&(1<<current)))return;
  for(let offset=1;offset<QUIZ_TRAIL_TOTAL;offset++){
    const next=(current+offset)%QUIZ_TRAIL_TOTAL;
    if(!(mask&(1<<next)))return {level:Math.floor(next/QUIZ_VARIANTS),variant:next%QUIZ_VARIANTS};
  }
}
/** A normal retry does not erase the review queue. Only a fresh review attempt,
 * with no incorrect check in that attempt, removes the drawing. Hints are allowed. */
export function updateReviewQueue(mask:number,level:number,variant:number,correct:boolean,review:boolean,hadError:boolean):number {
  const bit=1<<practiceIndex(level,variant);
  if(!correct)return mask|bit;
  return review&&!hadError?mask&~bit:mask;
}
export function nextReviewPractice(mask:number,after?:{level:number;variant:number}):{level:number;variant:number}|undefined {
  const start=after?practiceIndex(after.level,after.variant)+1:0;
  for(let i=0;i<QUIZ_TRAIL_TOTAL;i++){
    const index=(start+i)%QUIZ_TRAIL_TOTAL;
    if(mask&(1<<index))return {level:Math.floor(index/QUIZ_VARIANTS),variant:index%QUIZ_VARIANTS};
  }
}
export const STUDY_STEPS=[
  {id:'observe',label:'1. ひとつずつ みる',description:'もとの ずを みながら、ちいさな といを たしかめよう。'},
  {id:'move',label:'2. ずを うごかす',description:'ボタンで ずを かえて たしかめよう。さいごに こたえの ずも みえるよ。'},
  {id:'try',label:'3. じぶんで ためす',description:'まず じぶんで かんがえよう。こまったら ヒントを みていいよ。'},
] as const;
export type StudyStep=typeof STUDY_STEPS[number]['id'];
export function isStudyStep(value:unknown):value is StudyStep{return STUDY_STEPS.some(step=>step.id===value);}
/** A different, already-authored drawing of the same skill, preferring one not yet completed. */
export function nextChallengeVariant(mask:number,level:number,variant:number):number{
  practiceIndex(level,variant);
  for(let offset=1;offset<QUIZ_VARIANTS;offset++){
    const next=(variant+offset)%QUIZ_VARIANTS;
    if(!(mask&(1<<practiceIndex(level,next))))return next;
  }
  return (variant+1)%QUIZ_VARIANTS;
}
type CoreTopic=Exclude<QuizTopic,ExtraTopic>;
const directions=['うえ','みぎ','した','ひだり'] as const;
function personVariant(turns:Person['turns'],hand:Person['hand'],points:readonly Point[],title:string):Quiz {
  const p=handPoint(turns,hand);
  const side=p[0]<0?'ひだり':p[0]>0?'みぎ':p[1]<0?'うえ':'した';
  return personQuiz(turns,hand,points,title,'ひとは '+directions[turns]+'を むくよ。ひと じしんの '+(hand==='right'?'みぎ手':'ひだり手')+'は がめんの '+side+'がわ。');
}
function turnVariant(title:string,origin:Point,p:Point,turns:Turn['turns'],points:readonly Point[]):Quiz {
  const q=turnPoint(p,origin,turns);
  return turnQuiz(title,origin,p,turns,points,'O から '+position([p[0]-origin[0],p[1]-origin[1]])+' の てんが、'+position([q[0]-origin[0],q[1]-origin[1]])+' に うつるよ。');
}
function mirrorVariant(title:string,p:Point,axis:Mirror['axis'],offset:number,points:readonly Point[]):Quiz {
  const distance=Math.abs((axis==='x'?p[0]:p[1])-offset);
  const q=reflectedPoint(p,axis,offset);
  const side=axis==='x'?(q[0]>offset?'みぎ':'ひだり'):(q[1]>offset?'した':'うえ');
  return mirrorQuiz(title,p,axis,offset,points,'おりめから はんたいがわの '+side+'へ '+distance+'マス。'+(axis==='x'?'たかさ':'よこの ばしょ')+'は おなじだよ。');
}
function netVariant(title:string,base:Face,layout:Net['layout'],choices:readonly Face[]):Quiz {
  const other=(layout==='cross'?NET_OPPOSITE:STRIP_OPPOSITE)[base];
  return netQuiz(title,base,layout,choices,base+' と '+other+' は おった ときに むかいあうよ。2つの めんは となりあわないね。');
}
const coreAlternatives:Record<CoreTopic,readonly [readonly Quiz[],readonly Quiz[]]>={
  'left-right':[
    [personVariant(0,'left',[[2,0],[0,2],[-2,0]],'おなじ むき'),personVariant(2,'left',[[2,0],[-2,0],[0,-2]],'はんぶん まわる'),personVariant(3,'right',[[0,-2],[0,2],[2,0]],'よこを むく')],
    [personVariant(1,'right',[[0,-2],[0,2],[-2,0]],'むきを たしかめる'),personVariant(3,'right',[[0,2],[-2,0],[0,-2]],'むきを かえる'),personVariant(3,'left',[[0,-2],[2,0],[0,2]],'よこを むく')],
  ],
  rotate:[
    [turnVariant('みぎへ 90°',[0,0],[-2,0],1,[[0,-2],[0,2],[2,0]]),turnVariant('ひだりへ 90°',[0,0],[0,2],3,[[-2,0],[0,-2],[2,0]]),turnVariant('中心が ちがう 180°',[-1,0],[1,-1],2,[[3,1],[-3,1],[-1,2]])],
    [turnVariant('みぎへ 90°',[0,0],[1,1],1,[[1,-1],[-1,-1],[-1,1]]),turnVariant('ひだりへ 90°',[0,0],[-1,-2],3,[[-2,1],[2,-1],[1,2]]),turnVariant('中心が ちがう 180°',[0,1],[-1,0],2,[[-1,2],[1,0],[1,2]])],
  ],
  mirror:[
    [mirrorVariant('たての おりめ',[1,-2],'x',0,[[1,2],[-1,-2],[-1,2]]),mirrorVariant('よこの おりめ',[-2,1],'y',0,[[-2,-1],[2,-1],[-1,-1]]),mirrorVariant('おりめが うごく',[1,1],'x',-1,[[0,1],[-3,-1],[-3,1]])],
    [mirrorVariant('たての おりめ',[-3,1],'x',0,[[3,1],[3,-1],[1,1]]),mirrorVariant('よこの おりめ',[2,2],'y',0,[[2,-1],[-2,-2],[2,-2]]),mirrorVariant('おりめが うごく',[0,-1],'x',1,[[2,1],[2,-1],[1,-1]])],
  ],
  net:[
    [netVariant('そこ と ふた','F','cross',['B','A','D']),netVariant('そこを かえる','C','cross',['D','A','B']),netVariant('ちがう てんかいず','E','strip',['A','F','D'])],
    [netVariant('そこ と ふた','D','cross',['A','E','B']),netVariant('そこを かえる','E','cross',['D','F','B']),netVariant('ちがう てんかいず','B','strip',['A','F','C'])],
  ],
};
const variantBanks:readonly Readonly<Record<QuizTopic,readonly Quiz[]>>[]=[bank,
  {...extraAlternatives[0],'left-right':coreAlternatives['left-right'][0],rotate:coreAlternatives.rotate[0],mirror:coreAlternatives.mirror[0],net:coreAlternatives.net[0]},
  {...extraAlternatives[1],'left-right':coreAlternatives['left-right'][1],rotate:coreAlternatives.rotate[1],mirror:coreAlternatives.mirror[1],net:coreAlternatives.net[1]}];
export function miniQuestions(topic:QuizTopic,variant=0):readonly Quiz[] {
  if(!Number.isInteger(variant)||variant<0||variant>=QUIZ_VARIANTS)throw RangeError('mini quiz variant outside bank');
  return variantBanks[variant][topic];
}
const esc=(v:string)=>v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const ink='#29496c',gold='#99651d',paper='#fffdf8',blue='#b8d4ec';
const unit=28,ox=160,oy=116;
const px=(p:Point)=>ox+p[0]*unit,py=(p:Point)=>oy+p[1]*unit;
const tx=(x:number,y:number,v:string,size=14)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+size+'" font-weight="700" fill="'+ink+'">'+esc(v)+'</text>';
const line=(x1:number,y1:number,x2:number,y2:number,stroke=ink,extra='')=>'<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" fill="none" stroke="'+stroke+'" stroke-width="2" '+extra+'/>';
function grid(){
  let out='';
  for(let i=-4;i<=4;i++)out+=line(ox+i*unit,oy-3*unit,ox+i*unit,oy+3*unit,'#dce5ed');
  for(let i=-3;i<=3;i++)out+=line(ox-4*unit,oy+i*unit,ox+4*unit,oy+i*unit,'#dce5ed');
  return out;
}
const originMark=(p:Point)=>'<circle cx="'+px(p)+'" cy="'+py(p)+'" r="4" fill="'+ink+'"/>'+tx(px(p)-11,py(p)+16,'O',12);
const sourceMark=(p:Point)=>'<circle cx="'+px(p)+'" cy="'+py(p)+'" r="6" fill="'+ink+'"/>';
/** Selection is independent of correctness. Only reveal the true answer after a correct check. */
export function quizFigure(q:Quiz,selected:string|null=null,solved=false):string {
  const g=q.geometry;
  if(g.kind==='extra')return extraFigure({...q,geometry:g},selected,solved);
  let desc='',drawing='';
  if(g.kind==='person'){
    const direction=directions[g.turns];
    desc='上から見た人物。'+direction+'を向く。';
    drawing='<g transform="rotate('+(g.turns*90)+' 160 116)" stroke="'+ink+'" stroke-width="3" stroke-linecap="round"><path d="M160 29L151 41H169Z" fill="#d7a450"/><rect x="143" y="104" width="34" height="40" rx="10" fill="'+blue+'"/><circle cx="160" cy="86" r="18" fill="#efd5a7"/><path d="M143 116H104M177 116H216M151 144V164M169 144V164" fill="none"/></g>'+tx(160,218,direction+'を むく');
  }else if(g.kind==='turn'){
    desc='方眼の回転中心Oは図の中央から '+position(g.origin)+'。元の点はOから '+position([g.point[0]-g.origin[0],g.point[1]-g.origin[1]])+'。';
    drawing=grid()+originMark(g.origin)+sourceMark(g.point)+tx(160,18,g.turns===1?'みぎへ 90°':g.turns===3?'ひだりへ 90°':'180°');
  }else if(g.kind==='mirror'){
    const offsetText=g.offset===0?'中心を通る': '中心から'+(g.axis==='x'?(g.offset>0?'右':'左'):(g.offset>0?'下':'上'))+Math.abs(g.offset)+'マス';
    desc=(g.axis==='x'?'縦':'横')+'の折り目は'+offsetText+'。元の点は '+position(g.point)+'。';
    drawing=grid()+(g.axis==='x'?line(px([g.offset,0]),27,px([g.offset,0]),203,gold,'stroke-dasharray="7 4"'):line(45,py([0,g.offset]),275,py([0,g.offset]),gold,'stroke-dasharray="7 4"'))+originMark([0,0])+sourceMark(g.point)+tx(160,18,'おりめ');
  }else{
    const faces=g.layout==='cross'?NET_FACES:STRIP_FACES;
    desc='展開図。'+faces.map(f=>f.name+'は左から'+(f.x+1)+'列目、上から'+(f.y+1)+'行目').join('、')+'。基準面は'+g.base+'。';
    const size=40,x0=80,y0=22;
    drawing=faces.map(f=>{
      const x=x0+f.x*size,y=y0+f.y*size;
      const chosen=q.choices.find(c=>c.face===f.name)?.id===selected;
      const answer=solved&&f.name===(g.layout==='cross'?NET_OPPOSITE:STRIP_OPPOSITE)[g.base];
      return '<rect x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'" fill="'+(answer||f.name===g.base?'#efd5a7':blue)+'" stroke="'+ink+'" stroke-width="'+(chosen||answer||f.name===g.base?3:1.5)+'" '+(chosen&&!answer?'stroke-dasharray="5 2"':'')+'/>'+tx(x+size/2,y+24,f.name,16);
    }).join('')+tx(160,211,'きじゅん：'+g.base);
  }
  if(g.kind!=='net')drawing+=q.choices.map(c=>{
    const p=c.point!,active=c.id===selected,answer=solved&&c.id===q.correct;
    const x=px(p),y=py(p);
    return '<circle cx="'+x+'" cy="'+y+'" r="11" fill="'+(answer?'#efd5a7':paper)+'" stroke="'+ink+'" stroke-width="'+(active||answer?3:1.5)+'" '+(active&&!answer?'stroke-dasharray="4 2"':'')+'/>'+tx(x,y+5,c.id,12);
  }).join('');
  desc+=' 選択肢：'+q.choices.map(c=>c.id+' '+c.label).join('。')+'。'+(solved?' 正解は'+q.correct+'。':'');
  return '<svg class="r01-mini-figure" viewBox="0 0 320 224" role="img" aria-label="'+esc(desc)+'" focusable="false"><rect x="1" y="1" width="318" height="222" rx="12" fill="'+paper+'" stroke="#cfdae4"/>'+drawing+'</svg>';
}
function choices(q:Quiz){
  return q.choices.map(c=>'<button type="button" data-quiz-choice="'+c.id+'" aria-pressed="false" aria-label="'+esc(c.id+' '+c.label)+'"><strong>'+c.id+'</strong><span>'+esc(q.geometry.kind==='extra'&&q.geometry.options.find(o=>o.label===c.label)?.picture ? 'ずを えらぶ' : c.label)+'</span></button>').join('');
}
export type QuizStart={level:number;variant:number};
export function validQuizStart(start:QuizStart|undefined):QuizStart|undefined{
  if(!start||!Number.isInteger(start.level)||start.level<0||start.level>=QUIZ_LEVELS||
    !Number.isInteger(start.variant)||start.variant<0||start.variant>=QUIZ_VARIANTS)return;
  return start;
}
export function miniQuiz(topic:string,start?:QuizStart):string {
  if(!isQuizTopic(topic))return '';
  const entry=validQuizStart(start),level=entry?.level??0,variant=entry?.variant??0;
  const qs=miniQuestions(topic,variant),q=qs[level];
  return '<details class="r01-quiz" data-r01-quiz="'+topic+'"'+(entry?' open data-quiz-start-level="'+level+'" data-quiz-start-variant="'+variant+'"':'')+'><summary'+(entry?' data-r01-paper-return-focus':'')+'>じぶんで よそうして こたえよう（3つの れんしゅう）</summary>'+
    '<div class="r01-quiz-body"><p>3つの れんしゅうに、3しゅるいの ずが あるよ。じかんの せいげんは ないよ。</p>'+
    '<div class="r01-quiz-levels" role="group" aria-label="問題を選ぶ">'+qs.map((_,i)=>'<button type="button" data-quiz-level="'+i+'" aria-pressed="'+(i===level)+'">'+(i+1)+'もんめ</button>').join('')+'</div>'+
    '<p class="r01-quiz-trail" data-quiz-trail-count role="status" aria-live="polite" data-completed="0">できた ず 0 / '+QUIZ_TRAIL_TOTAL+'（この がめん）</p>'+
    '<div class="r01-quiz-review" data-quiz-review-panel hidden><p data-quiz-review-count role="status" aria-live="polite" data-pending="0">ふくしゅうする ず 0こ</p>'+
    '<p>もういちど たしかめよう。ヒントを みても いいよ。</p><button type="button" data-quiz-review-next>ふくしゅうする →</button></div>'+
    '<div class="r01-quiz-variant-row"><span data-quiz-variant-label role="status" aria-live="polite" data-variant="'+variant+'">ず '+(variant+1)+' / '+QUIZ_VARIANTS+'</span><button type="button" data-quiz-variant>ちがう ずで ためす</button></div>'+
    '<p data-quiz-review-mode hidden>いまは ふくしゅうちゅう</p><h2 data-quiz-title>'+esc(q.title)+'</h2><p data-quiz-prompt tabindex="-1">'+esc(q.prompt)+'</p>'+
    '<div data-quiz-figure>'+quizFigure(q)+'</div>'+
    '<div class="r01-study-steps"><h3>じぶんに あう やりかたを えらぼう</h3><p>どこからでも はじめられるよ。</p>'+
    '<div class="r01-study-options" role="group" aria-label="学び方を選ぶ">'+STUDY_STEPS.map(step=>'<button type="button" data-quiz-study-step="'+step.id+'" aria-pressed="false">'+step.label+'</button>').join('')+'</div>'+
    '<p data-quiz-study-note role="status" aria-live="polite"></p></div>'+
    '<div data-quiz-guide-host>'+quizGuide(topic,q,level)+'</div>'+
    '<div data-quiz-visual-host>'+visualHint(topic,q,level)+'</div>'+
    '<div class="r01-quiz-choices" data-quiz-choices role="group" aria-label="答えを選ぶ">'+choices(q)+'</div>'+
    '<div class="r01-quiz-actions"><button type="button" data-quiz-check disabled>たしかめる</button><button type="button" data-quiz-reset>もういちど</button><button type="button" data-quiz-next hidden>つぎの もんだい →</button></div>'+
    '<p data-quiz-feedback role="status" aria-live="polite"></p>'+
    '<button type="button" data-quiz-study-next hidden>ちがう ずに じぶんで チャレンジ →</button>'+
    '<button type="button" data-quiz-trail-next hidden>まだ できていない ずへ →</button>'+
    '<p class="r01-mini-note">この がめんで できた ずの 数だよ。ヒントを つかった ずも ふくむよ。ふくしゅうも この がめんだけだよ。がめんを はなれると 数は もどり、きろくや スタンプは ふえないよ。</p>'+
    '<a class="r01g-link" href="./r01-course/index.html?topic='+topic+'">きほんの れんしゅうへ →</a>'+guideJumpBack()+'</div></details>';
}
type State={level:number; variant:number; completed:number; pending:number; review:boolean; reviewHadError:boolean; study:StudyStep|null; selected:string|null; solved:boolean; feedback:string; status:'ready'|'retry'|'correct'};
const initial=(level=0,variant=0,completed=0,pending=0,review=false):State=>({level,variant,completed,pending,review,reviewHadError:false,study:null,selected:null,solved:false,feedback:'',status:'ready'});
const restart=(s:State,level:number,variant:number,review=false):State=>initial(level,variant,s.completed,s.pending,review);
export function mountMiniQuiz(host:HTMLElement):()=>void {
  const abort=new AbortController(),states=new WeakMap<HTMLElement,State>();
  function render(lab:HTMLElement,topic:QuizTopic,s:State,rebuild:boolean){
    const q=miniQuestions(topic,s.variant)[s.level];
    const get=<T extends HTMLElement>(selector:string)=>lab.querySelector<T>(selector)!;
    if(rebuild){
      get('[data-quiz-title]').textContent=q.title;
      get('[data-quiz-prompt]').textContent=q.prompt;
      get('[data-quiz-choices]').innerHTML=choices(q);
      get('[data-quiz-guide-host]').innerHTML=quizGuide(topic,q,s.level);
      get('[data-quiz-visual-host]').innerHTML=visualHint(topic,q,s.level);
    }
    get('[data-quiz-figure]').innerHTML=quizFigure(q,s.selected,s.solved);
    const variantLabel=get('[data-quiz-variant-label]');
    if(variantLabel.dataset.variant!==String(s.variant)){
      variantLabel.dataset.variant=String(s.variant);
      variantLabel.textContent='ず '+(s.variant+1)+' / '+QUIZ_VARIANTS;
    }
    for(const b of lab.querySelectorAll<HTMLButtonElement>('[data-quiz-level]'))b.setAttribute('aria-pressed',String(Number(b.dataset.quizLevel)===s.level));
    for(const b of lab.querySelectorAll<HTMLButtonElement>('[data-quiz-choice]')){
      b.setAttribute('aria-pressed',String(b.dataset.quizChoice===s.selected));
      b.disabled=s.solved;
    }
    get<HTMLButtonElement>('[data-quiz-check]').disabled=!s.selected||s.solved;
    get<HTMLButtonElement>('[data-quiz-next]').hidden=!s.solved||s.level===2;
    const count=completedPracticeCount(s.completed);
    const trail=get('[data-quiz-trail-count]');
    if(trail.dataset.completed!==String(count)){
      trail.dataset.completed=String(count);
      trail.textContent='できた ず '+count+' / '+QUIZ_TRAIL_TOTAL+'（この がめん）'+(count===QUIZ_TRAIL_TOTAL?' ぜんぶ ためせたね！':'');
    }
    get<HTMLButtonElement>('[data-quiz-trail-next]').hidden=!nextUnfinishedPractice(s.completed,s.level,s.variant);
    const pendingCount=completedPracticeCount(s.pending);
    const reviewPanel=get('[data-quiz-review-panel]');
    reviewPanel.hidden=pendingCount===0;
    const reviewCount=get('[data-quiz-review-count]');
    if(reviewCount.dataset.pending!==String(pendingCount)){
      reviewCount.dataset.pending=String(pendingCount);
      reviewCount.textContent='ふくしゅうする ず '+pendingCount+'こ';
    }
    get('[data-quiz-review-mode]').hidden=!s.review;
    const reviewNext=get<HTMLButtonElement>('[data-quiz-review-next]');
    const reviewLabel=s.review?'つぎの ふくしゅうへ →':'ふくしゅうする →';
    if(reviewNext.textContent!==reviewLabel)reviewNext.textContent=reviewLabel;
    for(const button of lab.querySelectorAll<HTMLButtonElement>('[data-quiz-study-step]'))
      button.setAttribute('aria-pressed',String(button.dataset.quizStudyStep===s.study));
    const studyNote=get('[data-quiz-study-note]');
    const note=STUDY_STEPS.find(step=>step.id===s.study)?.description??'';
    if(studyNote.textContent!==note)studyNote.textContent=note;
    get<HTMLButtonElement>('[data-quiz-study-next]').hidden=!s.solved||s.review||(s.study!=='observe'&&s.study!=='move');
    const feedback=get('[data-quiz-feedback]');
    feedback.dataset.status=s.status;
    feedback.textContent=s.feedback;
  }
  host.addEventListener('click',event=>{
    if(!(event.target instanceof Element))return;
    const b=event.target.closest<HTMLButtonElement>('button');
    const lab=b?.closest<HTMLElement>('[data-r01-quiz]');
    if(!b||!lab||b.disabled||!host.contains(lab))return;
    const topic=lab.dataset.r01Quiz;if(!isQuizTopic(topic))return;
    const start=lab.hasAttribute('data-quiz-start-level')&&lab.hasAttribute('data-quiz-start-variant')?validQuizStart({level:Number(lab.dataset.quizStartLevel),variant:Number(lab.dataset.quizStartVariant)}):undefined;
    let s=states.get(lab)??initial(start?.level??0,start?.variant??0);
    const activeQuestion=miniQuestions(topic,s.variant)[s.level];
    if(handleVisualHint(lab,b,topic,activeQuestion,s.level))return;
    if(handleQuizGuide(lab,b,topic,activeQuestion,s.level))return;
    let rebuild=false,focus='',setStudyPanels=false;
    if(b.hasAttribute('data-quiz-study-step')){
      const step=b.dataset.quizStudyStep;
      if(!isStudyStep(step))return;
      s={...s,study:step};setStudyPanels=true;
      focus=step==='observe'?'[data-quiz-guide] > summary':step==='move'?'[data-visual-hint] > summary':'[data-quiz-prompt]';
    }else if(b.hasAttribute('data-quiz-study-next')){
      if(!s.solved||s.review||(s.study!=='observe'&&s.study!=='move'))return;
      const variant=nextChallengeVariant(s.completed,s.level,s.variant);
      s={...restart(s,s.level,variant),study:'try'};rebuild=true;setStudyPanels=true;focus='[data-quiz-prompt]';
    }else if(b.hasAttribute('data-quiz-level')){
      const v=b.dataset.quizLevel;
      if(!['0','1','2'].includes(v??'')||Number(v)===s.level)return;
      s=restart(s,Number(v),0);rebuild=true;
    }else if(b.hasAttribute('data-quiz-choice')){
      if(s.solved||!miniQuestions(topic,s.variant)[s.level].choices.some(c=>c.id===b.dataset.quizChoice))return;
      s={...s,selected:b.dataset.quizChoice!,feedback:'',status:'ready'};
    }else if(b.hasAttribute('data-quiz-check')){
      if(s.solved||!s.selected)return;
      const q=miniQuestions(topic,s.variant)[s.level],ok=s.selected===q.correct;
      const pending=updateReviewQueue(s.pending,s.level,s.variant,ok,s.review,s.reviewHadError);
      const reviewed=ok&&pending!==s.pending;
      s={...s,pending,reviewHadError:s.reviewHadError||(!ok&&s.review),completed:ok?completePractice(s.completed,s.level,s.variant):s.completed,solved:ok,status:ok?'correct':'retry',feedback:ok?(reviewed?'ふくしゅう できたね！ ':'できた！ ')+q.reason:'もういちど かんがえよう。 '+q.hint};
      if(ok)focus=s.review&&pending!==0?'[data-quiz-review-next]':s.level===2?'[data-quiz-reset]':'[data-quiz-next]';
    }else if(b.hasAttribute('data-quiz-variant')){
      s=restart(s,s.level,(s.variant+1)%QUIZ_VARIANTS);rebuild=true;
    }else if(b.hasAttribute('data-quiz-reset')){
      s=restart(s,s.level,s.variant,s.review);rebuild=true;
    }else if(b.hasAttribute('data-quiz-next')){
      if(!s.solved||s.level>=2)return;
      s=restart(s,s.level+1,0);rebuild=true;focus='[data-quiz-level="'+s.level+'"]';
    }else if(b.hasAttribute('data-quiz-trail-next')){
      const next=nextUnfinishedPractice(s.completed,s.level,s.variant);
      if(!next)return;
      s=restart(s,next.level,next.variant);rebuild=true;focus='[data-quiz-choice="A"]';
    }else if(b.hasAttribute('data-quiz-review-next')){
      const next=nextReviewPractice(s.pending,s.review?{level:s.level,variant:s.variant}:undefined);
      if(!next)return;
      s=restart(s,next.level,next.variant,true);rebuild=true;focus='[data-quiz-choice="A"]';
    }else return;
    states.set(lab,s);render(lab,topic,s,rebuild);
    if(setStudyPanels){
      const guide=lab.querySelector<HTMLDetailsElement>('[data-quiz-guide]');
      const visual=lab.querySelector<HTMLDetailsElement>('[data-visual-hint]');
      if(guide)guide.open=s.study==='observe';
      if(visual)visual.open=s.study==='move';
    }
    if(focus)focusGuideControl(lab.querySelector<HTMLElement>(focus));
  },{signal:abort.signal});
  return ()=>abort.abort();
}
