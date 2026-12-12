/** Worked-answer diagrams using the active question's exact geometry.
 * No main answer, assessment or record writes.
 */
import type { Quiz, QuizTopic } from './r01-mini-quiz';
import { missingCells, type Cell } from './r01-mini-quiz-extra';
import { cw } from './r01-mini-lab';
type Point=readonly [number,number];
type Edge=readonly [Cell,Cell];
type Phase=0|1|2;
type Base={label:string;explanation:string;final:boolean;phase:Phase};
export type PersonHintFrame=Base&{kind:'person';turns:0|1|2|3;hand:'right'|'left';mark:Point|null};
export type LinesHintFrame=Base&{kind:'lines';dots:readonly Cell[];edges:readonly Edge[];copiedDots:readonly Cell[];copiedEdges:readonly Edge[];guideCell:Cell|null};
export type ComposeHintFrame=Base&{kind:'compose';target:readonly Cell[];filled:readonly Cell[];missing:readonly Cell[];placed:readonly Cell[]};
export type BasicHintFrame=PersonHintFrame|LinesHintFrame|ComposeHintFrame;
const phases=[0,1,2] as const;
const directions=['うえ','みぎ','した','ひだり'] as const;
export function markedHand(turns:number,hand:'right'|'left'):Point{
 let p:Point=[hand==='right'?2:-2,0];
 for(let i=0;i<turns;i++)p=cw(p);
 return p;
}
const side=([x,y]:Point)=>x<0?'ひだり':x>0?'みぎ':y<0?'うえ':'した';
const position=([x,y]:Cell)=>'ひだりから '+(x+1)+'ばんめ、うえから '+(y+1)+'ばんめ';
export function basicHintFrames(topic:QuizTopic,q:Quiz):readonly BasicHintFrame[]{
 const g=q.geometry;
 if(topic==='left-right'&&g.kind==='person'){
  const hand=g.hand==='right'?'みぎ手':'ひだり手',dir=directions[g.turns];
  return phases.map((phase):PersonHintFrame=>{
   const turns=phase===1?0:g.turns;
   const mark=phase===0?null:markedHand(turns,g.hand);
   return {kind:'person',turns,hand:g.hand,mark,phase,final:phase===2,
    label:['もとの ひと','うえを むいて たしかめる','もとの むきに もどす'][phase],
    explanation:phase===0?'この ひとは '+dir+'を むいているよ。ひと じしんの '+hand+'を かんがえよう。':
    phase===1?'いったん うえを むこう。しるしを つけた 手が、ひと じしんの '+hand+'だよ。':
    'もとの '+dir+'を むくと、しるしの 手は がめんの '+side(mark!)+'に なるね。ひと じしんの '+hand+'は かわらないよ。'};
  });
 }
 if(topic==='lines'&&g.kind==='extra'&&g.sample.dots?.length){
  const dots=g.sample.dots,edges=g.sample.edges??[];
  return phases.map((phase):LinesHintFrame=>{
   const single=edges.length===0&&dots.length===1;
   return {kind:'lines',dots,edges,copiedDots:phase===2||phase===1&&!single?dots:[],copiedEdges:phase===2?edges:[],
    guideCell:phase===1&&single?dots[0]:null,phase,final:phase===2,
    label:phase===0?'みほんを みる':phase===1?(single?'マスの ばしょを たしかめる':'てんを うつす'):single?'てんを おいた':'せんを つないだ',
    explanation:phase===0?'ひだりの みほんを みて、みぎの ますめに うつしてみよう。':
     phase===1?single?'てんは '+position(dots[0])+'。よこと たての ばしょを あわせよう。':
      'みほんの '+dots.length+'この てんを おなじ ばしょに おいたよ。つぎは せんを みよう。':
      single?'みほんと おなじ マスに てんが あるね。':'みほんと おなじ てんの くみを '+edges.length+'ほんの せんで むすんだよ。'};
  });
 }
 if(topic==='compose'&&g.kind==='extra'&&g.sample.outline?.length&&g.sample.cells){
  const target=g.sample.outline,filled=g.sample.cells,missing=missingCells(target,filled);
  return phases.map((phase):ComposeHintFrame=>({kind:'compose',target,filled,missing,placed:phase===2?missing:[],phase,final:phase===2,
   label:['わくと ピース','あいている マス','ぴったり うめる'][phase],
   explanation:phase===0?'わくの なかに すでに '+filled.length+'マス あるよ。まだ あいている ばしょを みよう。':
    phase===1?'あいている ところに しるしを つけたよ。'+missing.length+'マス たりないね。':
    'みぎの '+missing.length+'マスを むきを かえずに あわせると、わくの '+target.length+'マスが ぜんぶ うまるよ。'}));
 }
 return [];
}
const ink='#29496c',blue='#b8d4ec',pale='#efd5a7',gold='#99651d',paper='#fffdf8';
const esc=(v:string)=>v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const text=(x:number,y:number,v:string,size=13)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="700" text-anchor="middle" fill="'+ink+'">'+esc(v)+'</text>';
function person(f:PersonHintFrame){
 const cx=160,cy=118,u=24;
 const figure='<g transform="rotate('+(f.turns*90)+' '+cx+' '+cy+')" stroke="'+ink+'" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">'+
  '<path d="M160 45L150 58H170Z" fill="#d7a450"/>'+
  '<circle cx="160" cy="85" r="18" fill="'+pale+'"/><rect x="144" y="108" width="32" height="40" rx="10" fill="'+blue+'"/>'+
  '<path d="M144 118H112M176 118H208M150 148V169M170 148V169" fill="none"/>'+
  '<circle cx="112" cy="118" r="6" fill="'+paper+'"/><circle cx="208" cy="118" r="6" fill="'+paper+'"/></g>';
 let out=text(cx,18,f.phase===0?'うえから みた ひと':f.phase===1?'じぶんと おなじ むき':'もとの ひとの むき')+figure;
 if(f.mark)out+='<circle cx="'+(cx+f.mark[0]*u)+'" cy="'+(cy+f.mark[1]*u)+'" r="9" fill="'+pale+'" stroke="'+gold+'" stroke-width="3"/>'+
   text(cx,222,(f.hand==='right'?'みぎ手':'ひだり手')+'：がめんの '+side(f.mark));
 return out+text(cx,201,directions[f.turns]+'を むく');
}
const cellRect=(x:number,y:number,u:number,c:Cell,fill:string,stroke=ink,extra='')=>
 '<rect x="'+(x+c[0]*u)+'" y="'+(y+c[1]*u)+'" width="'+u+'" height="'+u+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.5" '+extra+'/>';
const grid=(x:number,y:number,u:number)=>{
 let s='<rect x="'+x+'" y="'+y+'" width="'+4*u+'" height="'+4*u+'" fill="white" stroke="'+ink+'" stroke-width="1.5"/>';
 for(let i=1;i<4;i++)s+='<path d="M'+(x+i*u)+' '+y+'v'+(4*u)+' M'+x+' '+(y+i*u)+'h'+(4*u)+'" fill="none" stroke="#cbd8e3" stroke-width="1"/>';
 return s;
};
const center=(x:number,y:number,u:number,c:Cell):Point=>[x+(c[0]+.5)*u,y+(c[1]+.5)*u];
function pattern(x:number,y:number,u:number,dots:readonly Cell[],edges:readonly Edge[]){
 let s='';
 for(const [a,b] of edges){
  const [ax,ay]=center(x,y,u,a),[bx,by]=center(x,y,u,b);
  s+='<path d="M'+ax+' '+ay+'L'+bx+' '+by+'" fill="none" stroke="'+ink+'" stroke-width="2.5"/>';
 }
 for(const c of dots){
  const [cx,cy]=center(x,y,u,c);
  s+='<circle cx="'+cx+'" cy="'+cy+'" r="4.5" fill="'+ink+'"/>';
 }
 return s;
}
const left=18,right=182,top=63,u=29;
function lines(f:LinesHintFrame){
 let s=text(left+2*u,46,'みほん')+text(right+2*u,46,'うつす ず')+grid(left,top,u)+grid(right,top,u);
 s+=pattern(left,top,u,f.dots,f.edges);
 if(f.guideCell){
  const [a,b]=f.guideCell;
  for(let i=0;i<4;i++)s+=cellRect(right,top,u,[a,i],'#e1edf8','#90aeca');
  for(let i=0;i<4;i++)s+=cellRect(right,top,u,[i,b],'#f6e7cb','#bca16b');
  s+=cellRect(right,top,u,f.guideCell,pale,gold,'stroke-dasharray="4 2"');
 }
 s+=pattern(right,top,u,f.copiedDots,f.copiedEdges);
 s+='<path d="M144 121H174M168 115L174 121L168 127" stroke="'+gold+'" stroke-width="2" fill="none"/>';
 return s+text(240,203,f.guideCell?'よこ と たて':'てん '+f.copiedDots.length+'こ・せん '+f.copiedEdges.length+'ほん',12)+
  text(76,203,'てん '+f.dots.length+'こ・せん '+f.edges.length+'ほん',12);
}
function compose(f:ComposeHintFrame){
 let s=text(left+2*u,46,'わく')+text(right+2*u,46,'たす ピース')+grid(left,top,u)+grid(right,top,u);
 for(const c of f.target)s+=cellRect(left,top,u,c,paper,gold,'stroke-dasharray="4 2"');
 for(const c of f.filled)s+=cellRect(left,top,u,c,blue);
 if(f.phase>=1)for(const c of f.missing){
  s+=cellRect(left,top,u,c,pale,gold,f.phase===1?'stroke-dasharray="4 2"':'');
  if(f.phase===1){const [x,y]=center(left,top,u,c);s+=text(x,y+4,'？',16);}
 }
 for(const c of f.placed)s+=cellRect(right,top,u,c,pale,gold);
 s+='<path d="M144 121H174M150 115L144 121L150 127" stroke="'+gold+'" stroke-width="2" fill="none"/>';
 return s+text(76,203,f.phase===2?'ぜんぶ '+f.target.length+'マス':f.filled.length+'マス ある')+
  text(240,203,f.phase===2?f.placed.length+'マス':f.phase===1?f.missing.length+'マス たりない':'これから さがす',12);
}
export function basicHintInner(f:BasicHintFrame):string{
 return f.kind==='person'?person(f):f.kind==='lines'?lines(f):compose(f);
}
export function basicHintDescription(f:BasicHintFrame):string{
 if(f.kind==='person')return ' 上から見た人物。向き：'+directions[f.turns]+'。'+(f.mark?'印の手：画面の'+side(f.mark)+'。':'手の印はまだない。');
 if(f.kind==='lines')return ' 見本の点：'+f.dots.map(position).join('／')+'。'+
  (f.edges.length?'見本の線：'+f.edges.map(([a,b])=>position(a)+' と '+position(b)).join('／')+'。':'')+
  (f.guideCell?'写す方眼の注目位置：'+position(f.guideCell)+'。':'写した点 '+f.copiedDots.length+'個、線 '+f.copiedEdges.length+'本。');
 const cells=(v:readonly Cell[])=>v.map(position).join('／');
 return ' 枠：'+cells(f.target)+'。最初からあるマス：'+cells(f.filled)+'。'+
  (f.phase>0?'不足するマス：'+cells(f.missing)+'。':'')+(f.final?'完成。':'');
}
export function basicHintAttrs(f:BasicHintFrame):string{
 if(f.kind==='person')return ' data-hint-facing="'+f.turns+'" data-hint-mark="'+(f.mark?f.mark.join(','):'')+'"';
 if(f.kind==='lines')return ' data-hint-dots="'+f.copiedDots.length+'" data-hint-edges="'+f.copiedEdges.length+'"';
 return ' data-hint-placed="'+f.placed.length+'" data-hint-missing="'+(f.phase>0?f.missing.length:0)+'"';
}
