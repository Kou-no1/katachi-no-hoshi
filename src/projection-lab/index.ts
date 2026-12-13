import {blockPreviewSvg,createBlockScene,type ConstructionView} from '../shared/block-scene';
import {RAY_BUILDINGS,RAY_VIEWS,VIEW_LABELS,projectionRays,heightMap,comparePrediction} from './model';
import type {BlockView} from '../geometry/blocks';
import './style.css';
const CAMERAS=['diagonal',...RAY_VIEWS] as const;
export function mountProjectionLab(host:HTMLElement):()=>void{
 const abort=new AbortController();
 let index=0,question:BlockView='front',camera:ConstructionView='diagonal';
 let selected=6,prediction:number|null=null,revealed=false,isolated=false,zoom=1;
 let scene:ReturnType<typeof createBlockScene>|null=null;
 let mode:'2d'|'3d'='2d';
 const current=()=>RAY_BUILDINGS[index].blocks;
 const rays=()=>projectionRays(current(),question);
 host.innerHTML='<article class="portal-page projection-lab" data-projection-lab><h1>つみきの かさなりラボ</h1><p>まえ・みぎよこ・うえから みた 1マスに、つみきが いくつ かさなるかな？</p>'+
 '<div class="projection-buttons" role="group" aria-label="建物を選ぶ">'+RAY_BUILDINGS.map((b,i)=>'<button type="button" data-ray-building="'+i+'" aria-pressed="'+(i===0)+'">'+b.name+'</button>').join('')+'</div>'+
 '<div class="projection-layout"><section class="projection-panel"><h2>つみきを 観察しよう</h2><p data-ray-camera-label></p><div data-ray-stage role="img" aria-label="積み木の模型"></div><p data-ray-mode role="status">2Dの 図で みています。</p>'+
 '<div class="projection-buttons" role="group" aria-label="模型の見る向き">'+CAMERAS.map(v=>'<button type="button" data-ray-camera="'+v+'" aria-pressed="'+(v===camera)+'">'+VIEW_LABELS[v]+'</button>').join('')+'</div>'+
 '<div class="projection-buttons" role="group" aria-label="図の大きさと表示方式"><button type="button" data-ray-zoom="in">大きく</button><button type="button" data-ray-zoom="out">小さく</button><button type="button" data-ray-reset-camera>はじめの むき</button><button type="button" data-ray-3d>3Dで みる</button><button type="button" data-ray-2d aria-pressed="true">2Dで みる</button></div>'+
 '<details><summary>つみきの 高さを 表で みる</summary><div data-ray-heights></div></details></section>'+
 '<section class="projection-panel"><h2>1　むきを えらぶ</h2><div class="projection-buttons" role="group" aria-label="平面図の方向">'+RAY_VIEWS.map(v=>'<button type="button" data-ray-view="'+v+'" aria-pressed="'+(v===question)+'">'+VIEW_LABELS[v]+'</button>').join('')+'</div>'+
 '<h2>2　マスを えらぶ</h2><p data-ray-grid-label></p><div class="projection-grid" role="group" aria-label="投影図のマス" data-ray-grid></div><p data-ray-cell-label></p>'+
 '<h2>3　よそうしよう</h2><p>この 1マスに かさなる つみきは いくつ？</p><div class="projection-buttons" role="group" aria-label="積み木の個数">'+[1,2,3].map(n=>'<button type="button" data-ray-prediction="'+n+'" aria-pressed="false">'+n+'こ</button>').join('')+'</div><button type="button" data-ray-reveal disabled>よそうを たしかめる</button>'+
 '<section data-ray-result hidden><h2>4　かさなりを たしかめよう</h2><p data-ray-feedback role="status" aria-live="polite"></p><div class="projection-buttons"><button type="button" data-ray-isolate aria-pressed="false">この マスの つみきだけ</button><button type="button" data-ray-all aria-pressed="true">ぜんぶの つみき</button></div><ul data-ray-members></ul><p>1マスに 2こ以上 かさなると、いちばん 手前の 1こ しか みえないよ。ほかの つみきを かくす 表示は、位置を しらべる ための 模型だよ。</p><button type="button" data-ray-retry>もういちど よそう</button></section></section></div>'+
 '<details class="projection-panel"><summary>おうちの方・先生へ</summary><p>投影図の1マスと視線方向に並ぶ立方体を対応させます。投影方向と模型の観察方向は別々に選べます。積み木を実際に並べて、紙に描いた図と比べてください。記録や星は追加されません。正答から能力を判定するものではありません。</p><a href="./r01-paper/index.html?unit=blocks">積み木の プリントへ</a></details><nav class="projection-buttons"><a href="#check/blocks">つみきの きほんへ</a><a href="#blocks">つみきの 工房へ</a><a href="#reconstruction">3つの ずから つくる</a><a href="#home">ホームへ</a></nav></article>';
 const get=<T extends HTMLElement=HTMLElement>(s:string)=>host.querySelector<T>(s)!;
 const stage=get('[data-ray-stage]');
 const press=(selector:string,value:string|number|boolean,key:string)=>{
  for(const b of host.querySelectorAll<HTMLButtonElement>(selector))b.setAttribute('aria-pressed',String(b.dataset[key]===String(value)));
 };
 function status(next:'2d'|'3d',failed=false){
  mode=next;
  get('[data-ray-mode]').textContent=next==='3d'?'3Dの 模型です。指や マウスでも うごかせるよ。':failed?'3Dを ひらけないので、2Dの 図で つづけよう。':'2Dの 図で みています。';
  get('[data-ray-mode]').dataset.mode=next;
  get('[data-ray-2d]').setAttribute('aria-pressed',String(next==='2d'));
  get('[data-ray-3d]').setAttribute('aria-pressed',String(next==='3d'));
 }
 function draw(){
  const blocks=isolated?rays()[selected].blocks:current();
  if(scene){scene.setBlocks(blocks);scene.setView(camera);}
  else{
   stage.innerHTML=blockPreviewSvg(blocks,camera);
   const half=5.8/(2*zoom);
   stage.querySelector('svg')?.setAttribute('viewBox',[-half,-half,2*half,2*half].join(' '));
  }
  stage.setAttribute('aria-label',(isolated?'えらんだ マスの つみきだけ。':'建物の つみき。')+VIEW_LABELS[camera]+'から みた 模型。高さの 表でも たしかめられます。');
  get('[data-ray-camera-label]').textContent='えらんだ むき：'+VIEW_LABELS[camera]+'（3Dでは 自由にも まわせるよ）';
  press('[data-ray-camera]',camera,'rayCamera');
 }
 function renderGrid(){
  const cells=rays();
  get('[data-ray-grid]').innerHTML=cells.map((c,i)=>'<button type="button" data-ray-cell="'+i+'" aria-label="上から'+(c.row+1)+'、左から'+(c.column+1)+'マス'+(c.blocks.length?'、つみきあり':'、つみきなし')+'" aria-pressed="'+(selected===i)+'"'+(!c.blocks.length?' disabled':'')+'><span aria-hidden="true">'+(c.blocks.length?(selected===i?'◎':'■'):'・')+'</span></button>').join('');
  const cell=cells[selected];
  get('[data-ray-grid-label]').textContent=VIEW_LABELS[question]+'から みた 図（'+(question==='top'?'上が おく、下が てまえ':question==='side'?'左が てまえ、右が おく':'下が ゆか')+'）';
  get('[data-ray-cell-label]').textContent='えらんだ マス：上から '+(cell.row+1)+'、左から '+(cell.column+1);
  press('[data-ray-view]',question,'rayView');
 }
 function heights(){
  get('[data-ray-heights]').innerHTML='<table><caption>奥から手前へ、積み木の高さ（段）</caption><thead><tr><th scope="col">場所</th>'+[1,2,3].map(n=>'<th scope="col">左'+n+'</th>').join('')+'</tr></thead><tbody>'+heightMap(current()).map((row,z)=>'<tr><th scope="row">奥'+(z+1)+'</th>'+row.map(n=>'<td>'+n+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 }
 function resetAnswer(){
  prediction=null;revealed=false;isolated=false;
  for(const b of host.querySelectorAll<HTMLButtonElement>('[data-ray-prediction]')){b.setAttribute('aria-pressed','false');b.disabled=false;}
  get<HTMLButtonElement>('[data-ray-reveal]').disabled=true;
  get('[data-ray-result]').hidden=true;
  get('[data-ray-feedback]').textContent='';delete get('[data-ray-feedback]').dataset.count;get('[data-ray-members]').replaceChildren();
  get('[data-ray-isolate]').setAttribute('aria-pressed','false');get('[data-ray-all]').setAttribute('aria-pressed','true');
 }
 function chooseDefault(){selected=rays().findIndex(c=>c.blocks.length>0);}
 function changeRenderer(next:'2d'|'3d'){
  scene?.dispose();scene=null;zoom=1;
  if(next==='3d'){
   stage.replaceChildren();
   scene=createBlockScene(stage,{interactive:true,maxDpr:1.5,antialias:false,onMode:result=>{if(!abort.signal.aborted)status(result,result==='2d');}});
  }else status('2d');
  draw();
 }
 function focus(s:string){const node=get(s);node?.focus({preventScroll:true});node?.scrollIntoView({block:'nearest',behavior:'instant'});}
 host.addEventListener('click',event=>{
  if(!(event.target instanceof Element))return;
  const b=event.target.closest<HTMLButtonElement>('button');
  if(!b||b.disabled||!host.contains(b))return;
  const d=b.dataset;
  if(d.rayBuilding!==undefined){
   const n=Number(d.rayBuilding);if(!Number.isInteger(n)||n<0||n>=RAY_BUILDINGS.length)return;
   index=n;chooseDefault();resetAnswer();press('[data-ray-building]',index,'rayBuilding');renderGrid();heights();draw();
  }else if(d.rayView!==undefined){
   const v=d.rayView as BlockView;if(!RAY_VIEWS.includes(v))return;
   question=v;chooseDefault();resetAnswer();renderGrid();draw();
  }else if(d.rayCell!==undefined){
   const n=Number(d.rayCell);if(!rays()[n]?.blocks.length)return;
   selected=n;resetAnswer();renderGrid();draw();focus('[data-ray-cell="'+n+'"]');
  }else if(d.rayPrediction!==undefined){
   if(revealed)return;const n=Number(d.rayPrediction);if(![1,2,3].includes(n))return;
   prediction=n;press('[data-ray-prediction]',n,'rayPrediction');get<HTMLButtonElement>('[data-ray-reveal]').disabled=false;
  }else if(b.hasAttribute('data-ray-reveal')){
   if(prediction===null||revealed)return;
   const cell=rays()[selected],result=comparePrediction(cell,prediction);
   revealed=true;isolated=true;camera='diagonal';
   get('[data-ray-result]').hidden=false;
   get('[data-ray-feedback]').textContent=(result.correct?'できたね！':'よそうは '+prediction+'こ。')+' この マスには '+result.total+'こ。 うしろや 下に かくれる つみきは '+result.behind+'こ。';
   get('[data-ray-feedback]').dataset.count=String(result.total);
   get('[data-ray-members]').innerHTML=cell.blocks.map((cube,i)=>'<li>'+ (i+1)+'こめ：左から '+(cube.x+1)+'、奥から '+(cube.z+1)+'、下から '+(cube.y+1)+'だんめ</li>').join('');
   get('[data-ray-isolate]').setAttribute('aria-pressed','true');get('[data-ray-all]').setAttribute('aria-pressed','false');
   for(const item of host.querySelectorAll<HTMLButtonElement>('[data-ray-prediction]'))item.disabled=true;
   get<HTMLButtonElement>('[data-ray-reveal]').disabled=true;draw();focus('[data-ray-isolate]');
  }else if(b.hasAttribute('data-ray-isolate')||b.hasAttribute('data-ray-all')){
   if(!revealed)return;isolated=b.hasAttribute('data-ray-isolate');
   get('[data-ray-isolate]').setAttribute('aria-pressed',String(isolated));get('[data-ray-all]').setAttribute('aria-pressed',String(!isolated));draw();
  }else if(b.hasAttribute('data-ray-retry')){
   resetAnswer();draw();focus('[data-ray-prediction="1"]');
  }else if(d.rayCamera!==undefined){
   const v=d.rayCamera as ConstructionView;if(!CAMERAS.includes(v))return;camera=v;draw();
  }else if(d.rayZoom!==undefined){
   const factor=d.rayZoom==='in'?1.2:1/1.2;
   if(scene)scene.zoomBy(factor);else{zoom=Math.max(.8,Math.min(1.7,zoom*factor));draw();}
  }else if(b.hasAttribute('data-ray-reset-camera')){
   camera='diagonal';zoom=1;scene?.resetZoom();draw();
  }else if(b.hasAttribute('data-ray-3d')){if(mode!=='3d')changeRenderer('3d');}
  else if(b.hasAttribute('data-ray-2d')){changeRenderer('2d');}
 },{signal:abort.signal});
 renderGrid();heights();status('2d');draw();
 return ()=>{abort.abort();scene?.dispose();};
}
