import { focusGuideControl } from './r01-guide-jump';
/** Explicit step-by-step diagrams based on the active mini-quiz geometry.
 * These are worked-answer hints, not attempts, animations, or saved progress.
 */
import type { Quiz, QuizTopic } from './r01-mini-quiz';
import { basicHintFrames, basicHintInner, basicHintDescription, basicHintAttrs, type BasicHintFrame } from './r01-mini-quiz-basic';
import { unfoldedHoles, type Cell } from './r01-mini-quiz-extra';
import { spatialHintFrames, spatialHintInner, spatialHintDescription, spatialHintAttrs, type SpatialHintFrame } from './r01-mini-quiz-spatial';

type Point = readonly [number,number];
type Axis = 'x'|'y';
type BaseFrame = {label:string; explanation:string; final:boolean};
type TurnFrame = BaseFrame & {kind:'turn'; center:Point; source:Point; point:Point; angle:number};
type MirrorFrame = BaseFrame & {kind:'mirror'; axis:Axis; offset:number; source:Point; foot:Point; reflected:Point; phase:0|1|2};
type FoldFrame = BaseFrame & {kind:'fold'; paper:readonly Cell[]; holes:readonly Cell[]; remaining:readonly Axis[]; opened?:Axis};
export type HintFrame = TurnFrame|MirrorFrame|FoldFrame|SpatialHintFrame|BasicHintFrame;
export const VISUAL_HINT_TOPICS=['rotate','mirror','fold','blocks','net','left-right','lines','compose'] as const;
const tidy=(v:number)=>Math.round(v*1e9)/1e9 || 0;
export function rotateAt(p:Point,center:Point,angle:number):Point {
 const t=angle*Math.PI/180,x=p[0]-center[0],y=p[1]-center[1];
 return [tidy(center[0]+x*Math.cos(t)-y*Math.sin(t)),tidy(center[1]+x*Math.sin(t)+y*Math.cos(t))];
}
export function foldPaper(remaining:readonly Axis[]):Cell[]{
 const result:Cell[]=[];
 for(let y=0;y<4;y++)for(let x=0;x<4;x++)
  if((!remaining.includes('x')||x>=2)&&(!remaining.includes('y')||y>=2))result.push([x,y]);
 return result;
}
const position=([x,y]:Point)=>'ひだりから '+(x+1)+'ばんめ、うえから '+(y+1)+'ばんめ';
const relative=([x,y]:Point,center:Point)=>{
 const a=x-center[0],b=y-center[1];
 return (a===0?'よこは 中心':(a>0?'みぎ':'ひだり')+' '+Math.abs(a)+'マス')+'、'+
  (b===0?'たては 中心':(b>0?'した':'うえ')+' '+Math.abs(b)+'マス');
};
export function visualHintFrames(topic:QuizTopic,q:Quiz,level=0):readonly HintFrame[]{
 if(topic==='blocks'||topic==='net')return spatialHintFrames(topic,q,level);
 if(topic==='left-right'||topic==='lines'||topic==='compose')return basicHintFrames(topic,q);
 const g=q.geometry;
 if(topic==='rotate'&&g.kind==='turn'){
  const target=g.turns===3?-90:g.turns*90;
  return [0,target/2,target].map((angle,i):TurnFrame=>{
   const point=rotateAt(g.point,g.origin,angle);
   const label=i===0?'もとの ず':i===1?'とちゅうの ず':'まわした あと';
   const direction=angle<0?'ひだりへ':'みぎへ';
   const explanation=i===0?'O を 中心に まわそう。O と てんを むすぶ せんの ながさに ちゅうもく。':
    i===1?direction+' '+Math.abs(angle)+'° まわした ところ。中心からの きょりは おなじだよ。':
    Math.abs(target)+'° まわしたよ。O から '+relative(point,g.origin)+' の ばしょに なるね。'+(target===180?'180°は どちらに まわしても おなじ ばしょだよ。':'');
   return {kind:'turn',center:g.origin,source:g.point,point,angle,label,explanation,final:i===2};
  });
 }
 if(topic==='mirror'&&g.kind==='mirror'){
  const [x,y]=g.point,vertical=g.axis==='x';
  const foot:Point=vertical?[g.offset,y]:[x,g.offset];
  const reflected:Point=[2*foot[0]-x,2*foot[1]-y];
  const d=Math.abs(vertical?x-g.offset:y-g.offset);
  return ([0,1,2] as const).map(phase=>({kind:'mirror',axis:g.axis,offset:g.offset,source:g.point,foot,reflected,phase,final:phase===2,
   label:['もとの てん','おりめまで','はんたいがわ'][phase],
   explanation:phase===0?'てんと '+(vertical?'たて':'よこ')+'の おりめを みよう。':
    phase===1?'おりめに まっすぐ むかうと '+d+'マス。おりめと せんは ちょっかくに なるよ。':
    'おりめの はんたいがわにも '+d+'マス。もとの てんと おなじ きょりで かさなる ばしょだね。'}));
 }
 if(topic==='fold'&&g.kind==='extra'){
  const p=g.sample,folds=p.folds,source=p.dots?.[0];
  if(!folds?.length||!source)return [];
  return Array.from({length:folds.length+1},(_,i):FoldFrame=>{
   const remaining=folds.slice(0,folds.length-i),unfolded=folds.slice(folds.length-i);
   const paper=foldPaper(remaining),holes=unfoldedHoles(source,unfolded);
   const opened=i===0?undefined:folds[folds.length-i];
   const final=i===folds.length;
   return {kind:'fold',paper,holes,remaining,opened,final,label:i===0?'おった かみ':final?'ぜんぶ ひらいた':i+'かい ひらいた',
    explanation:i===0?'いろの ついた ところが、いまの おった かみ。あなは 1つ みえるね。':
    (opened==='x'?'たて':'よこ')+'の おりめで ひらいたよ。あなは '+holes.length+'こ。'+(final?'ぜんぶの あなの ばしょを たしかめよう。':'つぎの おりめでも ひらいてみよう。')};
  });
 }
 return [];
}

const esc=(v:string)=>v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const ink='#29496c',gold='#99651d',pale='#efd5a7',blue='#b8d4ec',paper='#fffdf8';
const unit=26,ox=160,oy=125;
const X=(p:Point)=>tidy(ox+p[0]*unit),Y=(p:Point)=>tidy(oy+p[1]*unit);
const txt=(x:number,y:number,v:string,size=14)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+size+'" font-weight="700" fill="'+ink+'">'+esc(v)+'</text>';
const line=(a:Point,b:Point,color=ink,extra='')=>'<path d="M'+X(a)+' '+Y(a)+'L'+X(b)+' '+Y(b)+'" fill="none" stroke="'+color+'" stroke-width="2" '+extra+'/>';
const dot=(p:Point,filled:string,r=6,extra='')=>'<circle cx="'+X(p)+'" cy="'+Y(p)+'" r="'+r+'" fill="'+filled+'" stroke="'+ink+'" stroke-width="2" '+extra+'/>';
function grid(){
 let s='';
 for(let i=-4;i<=4;i++)s+=line([i,-4],[i,4],'#dce5ed');
 for(let i=-4;i<=4;i++)s+=line([-4,i],[4,i],'#dce5ed');
 return s;
}
function renderTurn(f:TurnFrame):string{
 const r=tidy(Math.hypot(f.source[0]-f.center[0],f.source[1]-f.center[1])*unit);
 let s=grid()+line(f.center,f.source,ink,'stroke-dasharray="4 3"')+
  '<circle cx="'+X(f.center)+'" cy="'+Y(f.center)+'" r="'+r+'" stroke="#c8a66b" stroke-width="1.3" stroke-dasharray="4 5" fill="none"/>';
 if(f.angle!==0){
  s+='<path d="M'+X(f.source)+' '+Y(f.source)+' A'+r+' '+r+' 0 0 '+(f.angle>0?1:0)+' '+X(f.point)+' '+Y(f.point)+'" stroke="'+gold+'" stroke-width="3" stroke-linecap="round" fill="none"/>';
  s+=line(f.center,f.point,ink)+dot(f.source,paper,5,'stroke-dasharray="3 2"');
 }
 s+=dot(f.point,pale,7)+dot(f.center,ink,3)+txt(X(f.center)-12,Y(f.center)+16,'O',12);
 return s+txt(160,17,Math.abs(f.angle)+'°'+(f.angle===0?'':f.angle<0?'　ひだり':'　みぎ'));
}
function renderMirror(f:MirrorFrame):string{
 const axisStart:Point=f.axis==='x'?[f.offset,-4]:[-4,f.offset],axisEnd:Point=f.axis==='x'?[f.offset,4]:[4,f.offset];
 let s=grid()+line(axisStart,axisEnd,gold,'stroke-dasharray="7 4"')+dot(f.source,ink);
 if(f.phase>=1){
  s+=line(f.source,f.foot,ink)+dot(f.foot,paper,3);
  const dx=Math.sign(f.source[0]-f.foot[0]),dy=Math.sign(f.source[1]-f.foot[1]);
  const a:Point=[f.foot[0]+dx*.28,f.foot[1]+dy*.28];
  const b:Point=[a[0]+dy*.28,a[1]+dx*.28];
  const c:Point=[f.foot[0]+dy*.28,f.foot[1]+dx*.28];
  s+=line(a,b,ink)+line(b,c,ink);
 }
 if(f.phase===2)s+=line(f.foot,f.reflected,ink,'stroke-dasharray="5 3"')+dot(f.reflected,pale,7);
 return s+txt(160,17,(f.axis==='x'?'たて':'よこ')+'の おりめ');
}
function renderFold(f:FoldFrame):string{
 const size=48,x0=64,y0=32;
 const kept=new Set(f.paper.map(c=>c.join(',')));
 let s=txt(160,18,'もとの かみの わく',13);
 for(let y=0;y<4;y++)for(let x=0;x<4;x++){
  const active=kept.has(x+','+y);
  s+='<rect x="'+(x0+x*size)+'" y="'+(y0+y*size)+'" width="'+size+'" height="'+size+'" fill="'+(active?blue:paper)+'" stroke="'+(active?ink:'#aebdc9')+'" stroke-width="'+(active?1.5:1)+'" '+(active?'':'stroke-dasharray="3 3"')+'/>';
 }
 for(const axis of f.remaining)s+='<path d="'+(axis==='x'?'M160 32V224':'M64 128H256')+'" stroke="'+gold+'" stroke-width="3" stroke-dasharray="6 4"/>';
 for(const [x,y] of f.holes)s+='<circle cx="'+(x0+(x+.5)*size)+'" cy="'+(y0+(y+.5)*size)+'" r="8" fill="'+paper+'" stroke="'+ink+'" stroke-width="3"/>';
 return s+txt(160,244,'あな '+f.holes.length+'こ',13);
}
export function visualHintFigure(f:HintFrame):string{
 let description=f.label+'。'+f.explanation;
 if(f.kind==='fold')description+=' 穴の位置：'+f.holes.map(position).join('。');
 if(f.kind==='blocks'||f.kind==='net')description+=spatialHintDescription(f);
 if(f.kind==='person'||f.kind==='lines'||f.kind==='compose')description+=basicHintDescription(f);
 const inner=f.kind==='turn'?renderTurn(f):f.kind==='mirror'?renderMirror(f):f.kind==='fold'?renderFold(f):
  f.kind==='blocks'||f.kind==='net'?spatialHintInner(f):basicHintInner(f);
 return '<svg class="r01-mini-figure r01-visual-hint-figure" viewBox="0 0 320 252" role="img" aria-label="'+esc(description)+'" focusable="false"><rect x="1" y="1" width="318" height="250" rx="12" fill="'+paper+'" stroke="#cfdae4"/>'+inner+'</svg>';
}
function frameMarkup(f:HintFrame,index:number,total:number){
 return '<div data-visual-hint-frame data-hint-step="'+index+'" data-hint-last="'+f.final+'" data-hint-kind="'+f.kind+'"'+
  (f.kind==='fold'?' data-hint-holes="'+f.holes.length+'"':f.kind==='turn'?' data-hint-angle="'+f.angle+'"':f.kind==='mirror'?' data-hint-phase="'+f.phase+'"':f.kind==='blocks'||f.kind==='net'?spatialHintAttrs(f):basicHintAttrs(f))+'>'+
  '<p class="r01-visual-counter">ず '+(index+1)+' / '+total+'</p><h3>'+esc(f.label)+'</h3>'+visualHintFigure(f)+
  '<p data-visual-explanation>'+esc(f.explanation)+'</p></div>';
}
export function visualHint(topic:QuizTopic,q:Quiz,level=0):string{
 const frames=visualHintFrames(topic,q,level);
 if(!frames.length)return '';
 return '<details class="r01-visual-hint" data-visual-hint><summary>ずを ひとつずつ うごかす（こたえの ずまで）</summary>'+
  '<div class="r01-visual-body"><p>ボタンを おすと ずが かわるよ。さいごに こたえの ずが みえるよ。</p>'+
  (topic==='mirror'?'<p>かみが うごく えではなく、てんと おりめの きょりを たしかめる ずだよ。</p>':'')+
  '<div data-visual-hint-display aria-live="polite" aria-atomic="true">'+frameMarkup(frames[0],0,frames.length)+'</div>'+
  '<div class="r01-visual-controls" role="group" aria-label="図を一段階ずつ変える"><button type="button" data-visual-prev disabled>← まえの ず</button>'+
  '<button type="button" data-visual-next>つぎの ず →</button><button type="button" data-visual-reset>はじめの ず</button>'+
  '<button type="button" data-visual-close>もんだいに もどる</button></div></div></details>';
}
export function handleVisualHint(lab:HTMLElement,button:HTMLButtonElement,topic:QuizTopic,q:Quiz,level=0):boolean{
 const panel=button.closest<HTMLDetailsElement>('[data-visual-hint]');
 if(!panel||!lab.contains(panel))return false;
 const display=panel.querySelector<HTMLElement>('[data-visual-hint-display]');
 const frame=display?.querySelector<HTMLElement>('[data-visual-hint-frame]');
 const frames=visualHintFrames(topic,q,level);
 if(!display||!frame||!frames.length)return true;
 if(button.hasAttribute('data-visual-close')){
  panel.open=false;
  const choice=lab.querySelector<HTMLButtonElement>('[data-quiz-choice]:not(:disabled)');
  (choice??lab.querySelector<HTMLButtonElement>('[data-quiz-reset]'))?.focus();
  return true;
 }
 const current=Number(frame.dataset.hintStep);
 if(!Number.isInteger(current)||current<0||current>=frames.length)return true;
 let index=current;
 if(button.hasAttribute('data-visual-prev'))index=Math.max(0,current-1);
 else if(button.hasAttribute('data-visual-next'))index=Math.min(frames.length-1,current+1);
 else if(button.hasAttribute('data-visual-reset'))index=0;
 else return true;
 if(index!==current)display.innerHTML=frameMarkup(frames[index],index,frames.length);
 const prev=panel.querySelector<HTMLButtonElement>('[data-visual-prev]')!,next=panel.querySelector<HTMLButtonElement>('[data-visual-next]')!;
 prev.disabled=index===0;next.disabled=index===frames.length-1;
 // Do not leave keyboard focus on a control that has just become disabled.
 if(button.disabled)focusGuideControl(button===next?prev:next);
 return true;
}
