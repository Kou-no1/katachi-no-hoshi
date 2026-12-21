import {CUTS,POSITIONS,VERTEX_CHOICES,makeSection,displayArea,type CutId} from './model';
import {sectionDiagram,flatDiagram,type CameraView} from './view';
import type {SectionScene} from './scene';
import './style.css';
const VIEWS=[{id:'diagonal',label:'ななめ'},{id:'front',label:'正面'},{id:'plane',label:'切る面の正面'}] as const;
export function mountSectionLab(host:HTMLElement):()=>void{
 const abort=new AbortController();
 let cut:CutId='diagonal',position=20,view:CameraView='diagonal',turn=0,zoom=1;
 let observing=false,revealed=false,prediction:number|null=null;
 let renderer:'2d'|'loading'|'3d'='2d',scene:SectionScene|null=null,loadVersion=0;
 const frame=()=>makeSection(cut,position);
 host.innerHTML='<article class="portal-page section-lab" data-section-lab><h1>立体の 切り口ラボ</h1><p>一辺2cmの 立方体を、平らな 面で 切ったときの 形を しらべよう。</p>'+
 '<section class="section-panel"><h2>1　切る 向きを えらぶ</h2><div class="section-buttons" role="group" aria-label="切断平面の向き">'+CUTS.map(c=>'<button type="button" data-cut-direction="'+c.id+'" aria-pressed="'+(c.id===cut)+'">'+c.label+'</button>').join('')+'</div><p data-cut-hint></p>'+
 '<h2>2　切る 位置を うごかす</h2><label for="section-position">切断位置 <output data-cut-position-label></output></label><input id="section-position" data-cut-position type="range" min="0" max="100" step="1" value="20" aria-label="切断位置">'+
 '<div class="section-buttons" role="group" aria-label="切断位置の例">'+POSITIONS.map(p=>'<button type="button" data-cut-step="'+p+'" aria-pressed="'+(p===position)+'">'+p+'%</button>').join('')+'</div><p>0%と100%は 立方体の 端。50%は 中心を 通るよ。</p></section>'+
 '<div class="section-layout"><section class="section-panel"><h2>立方体と 切る面</h2><div class="section-stage"><div data-cut-2d-host></div><div data-cut-3d-host hidden role="img" aria-label="立方体と切断平面の3D模型"></div>'+
 '<label class="section-rail"><span>切る面</span><input data-cut-drag type="range" min="0" max="100" step="1" value="20" aria-label="切る面を上下に動かす" aria-orientation="vertical"><span data-cut-drag-label aria-hidden="true"></span></label></div><p role="status" data-cut-render-mode data-mode="2d">2Dの 図で みています。</p>'+
 '<div class="section-buttons" role="group" aria-label="模型の表示方式"><button type="button" data-cut-3d aria-pressed="false">3Dで みる</button><button type="button" data-cut-2d aria-pressed="true">2Dで みる</button></div>'+
 '<div class="section-buttons" role="group" aria-label="模型の見る向き">'+VIEWS.map(v=>'<button type="button" data-cut-view="'+v.id+'" aria-pressed="'+(v.id===view)+'">'+v.label+'</button>').join('')+'<button type="button" data-cut-turn="-30">左へ</button><button type="button" data-cut-turn="30">右へ</button></div>'+
 '<div class="section-buttons" role="group" aria-label="模型の拡大縮小"><button type="button" data-cut-zoom="in">大きく</button><button type="button" data-cut-zoom="out">小さく</button><button type="button" data-cut-reset-view>はじめの むき</button></div><p data-cut-view-label></p></section>'+
 '<section class="section-panel"><h2>3　よそうして たしかめる</h2><div class="section-buttons" role="group" aria-label="学び方"><button type="button" data-cut-mode="predict" aria-pressed="true">よそうする</button><button type="button" data-cut-mode="observe" aria-pressed="false">変化を みる</button></div>'+
 '<div data-cut-prediction><p>切り口に、いくつの 点（頂点）が できるかな？</p><div class="section-buttons" role="group" aria-label="断面の頂点数">'+VERTEX_CHOICES.map(n=>'<button type="button" data-cut-choice="'+n+'" aria-pressed="false">'+n+'こ</button>').join('')+'</div><button type="button" data-cut-check disabled>よそうを たしかめる</button><p data-cut-feedback role="status" aria-live="polite"></p><button type="button" data-cut-retry hidden>もういちど よそう</button></div>'+
 '<div data-cut-result hidden><h2>切り口を 取り出した 図</h2><div data-cut-flat></div><p data-cut-result-text role="status" aria-live="polite"></p><p data-cut-boundary hidden>立方体の端に接する場合だよ。立体の内部を切り分けているわけではないよ。</p><p>方眼の1マスの一辺は1cm。面積は小数第3位までの表示（丸め）です。</p><p>位置を 少し 変えて、点の数や 広さの 変化を くらべよう。</p></div></section></div>'+
 '<details class="section-panel"><summary>おうちの方・先生へ</summary><p>立方体の辺と平面の交点から断面を計算する模型です。平面の向きは4種類に固定し、位置を動かします。透明な平面は刃物の表現ではなく、数学的な切断面を示します。予想→操作→観察→説明の順を自由に試せます。粘土などの模型でも大人と一緒に確かめられます。記録や星は増えず、能力の判定はしません。</p></details>'+
 '<nav class="section-buttons" aria-label="関連する教材"><a href="#solids">切断・回転体の 問題へ</a><a href="#space-lab">立体の 観測台へ</a><a href="#check/school">学校の 図形へ</a><a href="#home">ホームへ</a></nav></article>';
 const get=<T extends HTMLElement=HTMLElement>(selector:string)=>host.querySelector<T>(selector)!;
 const gpu=get('[data-cut-3d-host]'),fallbackHost=get('[data-cut-2d-host]');
 const press=(selector:string,attribute:string,value:string|number)=>host.querySelectorAll<HTMLButtonElement>(selector).forEach(b=>b.setAttribute('aria-pressed',String(b.getAttribute(attribute)===String(value))));
 const focus=(selector:string)=>{const el=get(selector);el.focus({preventScroll:true});el.scrollIntoView({block:'nearest',behavior:'instant'});};
 function status(next:'2d'|'loading'|'3d',failed=false){
  renderer=next;gpu.hidden=next==='2d';gpu.style.visibility=next==='loading'?'hidden':'';fallbackHost.hidden=next==='3d';
  const el=get('[data-cut-render-mode]');el.dataset.mode=next;el.textContent=next==='loading'?'3Dを じゅんびしています。':next==='3d'?'3Dの 模型です。指や マウスでも まわせるよ。':failed?'3Dを ひらけないので、2Dで つづけよう。':'2Dの 図で みています。';
  get('[data-cut-3d]').setAttribute('aria-pressed',String(next==='3d'));get('[data-cut-2d]').setAttribute('aria-pressed',String(next==='2d'));
  get<HTMLButtonElement>('[data-cut-3d]').disabled=next==='loading';
 }
 function fallback(failed=false){loadVersion++;scene?.dispose();scene=null;gpu.replaceChildren();status('2d',failed);}
 function draw(resetCamera=false){
  const f=frame(),show=observing||revealed;
  fallbackHost.innerHTML=sectionDiagram(f,view,turn,zoom,show);
  const result=get('[data-cut-result]');result.hidden=!show;
  get('[data-cut-flat]').innerHTML=show?flatDiagram(f):'';
  const info=get('[data-cut-result-text]');
  info.textContent=show?f.name+'・点 '+f.vertexCount+'こ・面積 '+displayArea(f.area)+' cm²':'';
  if(show){info.dataset.vertices=String(f.vertexCount);info.dataset.area=displayArea(f.area);}
  else{delete info.dataset.vertices;delete info.dataset.area;}
  get('[data-cut-boundary]').hidden=!show||!f.boundary;
  get('[data-cut-position-label]').textContent=position+'%';
  get('[data-cut-drag-label]').textContent=position+'%';
  for(const control of host.querySelectorAll<HTMLInputElement>('[data-cut-position],[data-cut-drag]')){
   if(control.valueAsNumber!==position)control.valueAsNumber=position;
   control.setAttribute('aria-valuetext',position+'%');
  }
  get('[data-cut-hint]').textContent=CUTS.find(c=>c.id===cut)!.hint;
  get('[data-cut-view-label]').textContent='えらんだ むき：'+VIEWS.find(v=>v.id===view)!.label+'（3Dでは 自由にも 回せるよ）';
  press('[data-cut-direction]','data-cut-direction',cut);press('[data-cut-step]','data-cut-step',position);press('[data-cut-view]','data-cut-view',view);
  press('[data-cut-mode]','data-cut-mode',observing?'observe':'predict');get('[data-cut-prediction]').hidden=observing;
  for(const b of host.querySelectorAll<HTMLButtonElement>('[data-cut-choice]')){b.disabled=revealed;b.setAttribute('aria-pressed',String(Number(b.dataset.cutChoice)===prediction));}
  get<HTMLButtonElement>('[data-cut-check]').disabled=observing||revealed||prediction===null;get('[data-cut-retry]').hidden=!revealed;
  if(scene){try{scene.draw(f,show);if(resetCamera)scene.setView(f,view,turn,zoom);}catch{fallback(true);}}
 }
 function clearPrediction(){prediction=null;revealed=false;const feedback=get('[data-cut-feedback]');feedback.textContent='';delete feedback.dataset.correct;}
 async function start3d(){
  if(renderer!=='2d')return;
  const version=++loadVersion;status('loading');
  try{
   const {createSectionScene}=await import('./scene');
   if(abort.signal.aborted||version!==loadVersion)return;
   scene=createSectionScene(gpu,()=>{if(!abort.signal.aborted&&version===loadVersion){fallback(true);draw();}});
   status('3d');draw(true);
  }catch{if(!abort.signal.aborted&&version===loadVersion){fallback(true);draw();}}
 }
 function changePosition(p:number){
  if(!Number.isInteger(p)||p<0||p>100)return;
  if(position!==p){position=p;clearPrediction();}draw();
 }
 host.addEventListener('input',e=>{
  if(e.target instanceof HTMLInputElement&&e.target.matches('[data-cut-position],[data-cut-drag]'))changePosition(e.target.valueAsNumber);
 },{signal:abort.signal});
 host.addEventListener('click',e=>{
  if(!(e.target instanceof Element))return;
  const b=e.target.closest<HTMLButtonElement>('button');if(!b||b.disabled||!host.contains(b))return;
  const d=b.dataset;
  if(d.cutDirection){const next=CUTS.find(c=>c.id===d.cutDirection);if(!next)return;cut=next.id;clearPrediction();draw(view==='plane');}
  else if(d.cutStep!==undefined)changePosition(Number(d.cutStep));
  else if(d.cutMode){observing=d.cutMode==='observe';clearPrediction();draw();}
  else if(d.cutChoice){if(observing||revealed)return;prediction=Number(d.cutChoice);draw();}
  else if(b.hasAttribute('data-cut-check')){
   if(observing||revealed||prediction===null)return;
   const f=frame();revealed=true;const correct=prediction===f.vertexCount,feedback=get('[data-cut-feedback]');feedback.dataset.correct=String(correct);
   feedback.textContent=(correct?'できたね！':'予想と くらべよう。')+' 切り口は '+f.name+'、点が '+f.vertexCount+'こ だよ。';draw();focus('[data-cut-retry]');
  }else if(b.hasAttribute('data-cut-retry')){clearPrediction();draw();focus('[data-cut-choice="1"]');}
  else if(d.cutView){const v=VIEWS.find(v=>v.id===d.cutView);if(!v)return;view=v.id;turn=0;draw(true);}
  else if(d.cutTurn){turn=(turn+Number(d.cutTurn)+360)%360;draw(true);}
  else if(d.cutZoom){zoom=Math.max(.8,Math.min(1.45,zoom*(d.cutZoom==='in'?1.2:1/1.2)));draw(true);}
  else if(b.hasAttribute('data-cut-reset-view')){view='diagonal';turn=0;zoom=1;draw(true);}
  else if(b.hasAttribute('data-cut-3d'))void start3d();
  else if(b.hasAttribute('data-cut-2d')){fallback();draw();}
 },{signal:abort.signal});
 status('2d');draw();
 return()=>{abort.abort();fallback();};
}
