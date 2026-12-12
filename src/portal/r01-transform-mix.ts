import { guideJumpBack, focusGuideControl } from './r01-guide-jump';
/** Mixed rotation/reflection practice. Finite coordinate models; no storage or assessment writes. */
import { cw, mirrorX } from './r01-mini-lab';
import './r01-transform-mix.css';
type Point=readonly [number,number];
export const MIX_ACTIONS=[
 {id:'right',label:'みぎへ 90° まわす',reason:'Oを 中心に みぎへ 90°。かたちを うらがえさずに まわすよ。'},
 {id:'left',label:'ひだりへ 90° まわす',reason:'Oを 中心に ひだりへ 90°。かたちを うらがえさずに まわすよ。'},
 {id:'half',label:'180° まわす',reason:'Oの まわりを はんぶん まわるよ。Oから みて まはんたいに うつるね。'},
 {id:'mirror',label:'かがみに うつす',reason:'たての せんで おりかえすよ。うえ・したは そのまま、みぎ・ひだりが いれかわるね。'}
] as const;
export type MixAction=typeof MIX_ACTIONS[number]['id'];
export const MIX_TOPICS=['left-right','rotate','mirror'] as const;
const SHAPES:readonly (readonly Point[])[]=[
 [[0,-2],[0,-1],[0,0],[1,0]],
 [[0,-1],[1,-1],[-1,0],[0,0],[0,1]],
 [[-1,-1],[-1,0],[0,0],[0,1],[1,1],[0,2]],
];
export function transformCells(cells:readonly Point[],action:MixAction):Point[]{
 return cells.map(p=>action==='mirror'?mirrorX(p):action==='right'?cw(p):action==='half'?cw(cw(p)):cw(cw(cw(p))));
}
export function cellKey(cells:readonly Point[]):string{return cells.map(p=>p.join(',')).sort().join(';');}
export type MixQuestion={source:readonly Point[];target:readonly Point[];answer:MixAction};
const ORDER:readonly (readonly MixAction[])[]=[
 ['right','mirror','left','half'],['mirror','half','right','left'],['left','right','half','mirror']
];
export const MIX_QUESTIONS:readonly MixQuestion[]=SHAPES.flatMap((source,i)=>{
 const keys=[cellKey(source),...MIX_ACTIONS.map(a=>cellKey(transformCells(source,a.id)))];
 if(new Set(keys).size!==keys.length)throw Error('ambiguous transform-mix bank');
 return ORDER[i].map(answer=>({source,target:transformCells(source,answer),answer}));
});
const esc=(v:string)=>v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
function describe(cells:readonly Point[]):string{
 const position=([x,y]:Point)=>'横 '+(x===0?'中心':x<0?'左'+(-x)+'マス':'右'+x+'マス')+'、縦 '+(y===0?'中心':y<0?'上'+(-y)+'マス':'下'+y+'マス');
 return cells.map(position).join('。');
}
/** Each square denotes a cell centered on its integer coordinate. The origin and mirror axis are fixed. */
export function mixFigure(cells:readonly Point[],label:string):string{
 const u=25,o=94;
 const grid=Array.from({length:8},(_,i)=>{
  const p=o+(-3.5+i)*u;
  return '<path d="M'+p+' 6.5V181.5 M6.5 '+p+'H181.5" stroke="#d5dfe9" stroke-width="1"/>';
 }).join('');
 const tiles=cells.map(([x,y])=>'<rect x="'+(o+x*u-u/2)+'" y="'+(o+y*u-u/2)+'" width="'+u+'" height="'+u+'" rx="1" fill="#b4cfe7" stroke="#31588a" stroke-width="1.8"/>').join('');
 return '<svg viewBox="0 0 188 188" role="img" aria-label="'+esc(label+'。マスの中心：'+describe(cells)+'。中心Oと縦の反転軸は同じ位置。')+'" focusable="false"><rect x="1" y="1" width="186" height="186" rx="8" fill="#fffdf8" stroke="#cfdae4"/>'+grid+tiles+
 '<path d="M94 6.5V181.5" stroke="#99651d" stroke-width="2" stroke-dasharray="5 4"/><circle cx="94" cy="94" r="4" fill="#20314e" stroke="white" stroke-width="1.5"/><text x="100" y="108" fill="#20314e" stroke="white" stroke-width="2" paint-order="stroke" font-size="12" font-weight="700">O</text></svg>';
}
function figures(q:MixQuestion):string{
 return '<div class="r01-mix-figure"><p>もとの かたち</p>'+mixFigure(q.source,'元の形')+'</div><div class="r01-mix-figure"><p>かわった かたち</p>'+mixFigure(q.target,'変わった形')+'</div>';
}
export function transformMix(topic:string,start?:number):string{
 if(!MIX_TOPICS.some(t=>t===topic))return '';
 const entry=start!==undefined&&Number.isInteger(start)&&start>=0&&start<MIX_QUESTIONS.length;
 const index=entry?start!:0;
 return '<details class="r01-mix" data-r01-mix'+(entry?' open data-mix-start="'+index+'"':'')+'><summary'+(entry?' data-r01-paper-return-focus':'')+'>回す？ うつす？（12の チャレンジ）</summary><div class="r01-mix-body">'+
 '<h2 data-mix-heading tabindex="-1">どうやって かたちを かえたかな？</h2>'+
 '<p>Oを 中心に まわすか、たての 点せんで うらがえすよ。2つの ずを くらべて えらぼう。</p>'+
 '<div class="r01-mix-counts"><p data-mix-position role="status" data-index="'+index+'">'+(index+1)+' / '+MIX_QUESTIONS.length+' もん</p><p data-mix-count role="status" data-count="0">できた ず 0 / 12</p></div>'+
 '<div class="r01-mix-figures" data-mix-figures>'+figures(MIX_QUESTIONS[index])+'</div>'+
 '<div class="r01-mix-choices" role="group" aria-label="図形の変え方を選ぶ">'+MIX_ACTIONS.map(a=>'<button type="button" data-mix-choice="'+a.id+'" aria-pressed="false">'+a.label+'</button>').join('')+'</div>'+
 '<div class="r01-mix-actions"><button type="button" data-mix-check disabled>たしかめる</button><button type="button" data-mix-hint>ヒント</button><button type="button" data-mix-reset>もういちど</button></div>'+
 '<p data-mix-feedback role="status" aria-live="polite"></p>'+
 '<div class="r01-mix-nav"><button type="button" data-mix-prev'+(index===0?' disabled':'')+'>← まえの ず</button><button type="button" data-mix-next'+(index===MIX_QUESTIONS.length-1?' disabled':'')+'>つぎの ず →</button></div>'+
 '<p>ヒントを つかっても いいよ。じかんの せいげんは ないよ。できた ずの 数は この がめんだけ。きろくや スタンプは ふえないよ。</p>'+guideJumpBack()+'</div></details>';
}
type State={index:number;selected:MixAction|null;solved:boolean;done:number;feedback:string};
const initial=(index=0,done=0):State=>({index,selected:null,solved:false,done,feedback:''});
const validAction=(v:unknown):v is MixAction=>MIX_ACTIONS.some(a=>a.id===v);
export function mountTransformMix(host:HTMLElement):()=>void{
 const abort=new AbortController(),states=new WeakMap<HTMLElement,State>();
 host.addEventListener('click',event=>{
  if(!(event.target instanceof Element))return;
  const button=event.target.closest<HTMLButtonElement>('button'),panel=button?.closest<HTMLElement>('[data-r01-mix]');
  if(!button||!panel||button.disabled||!host.contains(panel))return;
  const start=Number(panel.dataset.mixStart);
  let s=states.get(panel)??initial(Number.isInteger(start)&&start>=0&&start<MIX_QUESTIONS.length?start:0),changed=false,focus='';
  const q=MIX_QUESTIONS[s.index];
  if(button.hasAttribute('data-mix-choice')){
   const action=button.dataset.mixChoice;
   if(s.solved||!validAction(action))return;
   s={...s,selected:action,feedback:''};
  }else if(button.hasAttribute('data-mix-check')){
   if(!s.selected||s.solved)return;
   const ok=s.selected===q.answer;
   s={...s,solved:ok,done:ok?s.done|(1<<s.index):s.done,feedback:ok?'できた！ '+MIX_ACTIONS.find(a=>a.id===q.answer)!.reason:'もういちど くらべよう。Oから みて、でっぱった ところは どこへ いったかな？'};
   if(ok)focus=s.index===MIX_QUESTIONS.length-1?'[data-mix-reset]':'[data-mix-next]';
  }else if(button.hasAttribute('data-mix-hint')){
   if(s.solved)return;
   s={...s,feedback:'まわすと Oからの きょりは おなじ。かがみなら たての せんから おなじ きょりの はんたいがわだよ。'};
  }else if(button.hasAttribute('data-mix-reset')){
   s=initial(s.index,s.done);
  }else if(button.hasAttribute('data-mix-prev')||button.hasAttribute('data-mix-next')){
   const index=s.index+(button.hasAttribute('data-mix-next')?1:-1);
   if(index<0||index>=MIX_QUESTIONS.length)return;
   s=initial(index,s.done);changed=true;focus='[data-mix-heading]';
  }else return;
  states.set(panel,s);
  const get=<T extends HTMLElement>(selector:string)=>panel.querySelector<T>(selector)!;
  if(changed)get('[data-mix-figures]').innerHTML=figures(MIX_QUESTIONS[s.index]);
  const position=get('[data-mix-position]');
  if(position.dataset.index!==String(s.index)){position.dataset.index=String(s.index);position.textContent=(s.index+1)+' / '+MIX_QUESTIONS.length+' もん';}
  const count=get('[data-mix-count]'),n=MIX_QUESTIONS.filter((_,i)=>s.done&(1<<i)).length;
  if(count.dataset.count!==String(n)){count.dataset.count=String(n);count.textContent='できた ず '+n+' / '+MIX_QUESTIONS.length+(n===MIX_QUESTIONS.length?' ぜんぶ ためせたね！':'');}
  for(const b of panel.querySelectorAll<HTMLButtonElement>('[data-mix-choice]')){
   b.setAttribute('aria-pressed',String(b.dataset.mixChoice===s.selected));b.disabled=s.solved;
  }
  get<HTMLButtonElement>('[data-mix-check]').disabled=!s.selected||s.solved;
  get<HTMLButtonElement>('[data-mix-hint]').disabled=s.solved;
  get<HTMLButtonElement>('[data-mix-prev]').disabled=s.index===0;
  get<HTMLButtonElement>('[data-mix-next]').disabled=s.index===MIX_QUESTIONS.length-1;
  const feedback=get('[data-mix-feedback]');feedback.textContent=s.feedback;feedback.dataset.result=s.solved?'correct':'practice';
  if(focus)focusGuideControl(get(focus));
 },{signal:abort.signal});
 return ()=>abort.abort();
}
