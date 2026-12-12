/** Small, exact, read-only worked examples for the R01 topic guide. */
import './r01-mini-lab.css';
import { guideJumpBack } from './r01-guide-jump';
export const MINI_TOPICS = ['left-right','rotate','mirror','net'] as const;
export type MiniTopic = typeof MINI_TOPICS[number];
export type MiniStage = 0 | 1 | 2;
type Point = readonly [number,number];
const stages = ['もとの ず','よそうする','たしかめる'] as const;
export const TURN_SHAPE: readonly Point[] = [[0,-2],[0,-1],[0,0],[1,0]];
export const TURN_MARK: Point = TURN_SHAPE[0];
export const cw = ([x,y]: Point): Point => [-y || 0,x || 0]; // screen coordinates: y down
export const mirrorX = ([x,y]: Point): Point => [-x,y];
export const MIRROR_POINT: Point = [-2,-1];
/** Six faces of a valid cross net; B is the base, F is its opposite lid. */
export const NET_FACES = [
  {name:'A',x:0,y:1},{name:'B',x:1,y:1},{name:'C',x:2,y:1},
  {name:'D',x:1,y:0},{name:'E',x:1,y:2},{name:'F',x:1,y:3},
] as const;
export const NET_OPPOSITE = Object.freeze({A:'C',B:'F',C:'A',D:'E',E:'D',F:'B'});
export const STRIP_FACES = [
  {name:'A',x:0,y:1},{name:'B',x:1,y:1},{name:'C',x:2,y:1},
  {name:'D',x:1,y:0},{name:'E',x:1,y:2},{name:'F',x:3,y:1},
] as const;
export const STRIP_OPPOSITE=Object.freeze({A:'C',B:'F',C:'A',D:'E',E:'D',F:'B'});
export function personRight(turned: boolean): Point { return [turned ? -1 : 1,0]; }
type Content = { title:string; prompts:readonly [string,string,string]; labels:readonly [string,string,string] };
const content: Record<MiniTopic,Content> = {
  'left-right': {
    title:'ひとが むきを かえると？',
    prompts:['うえから みた ひとだよ。ひとの みぎ手は、がめんの みぎに あるね。','ひとだけを はんぶん まわしたよ。ひとの みぎ手は どちらかな？','ひとの みぎ手は、がめんの ひだりに なったよ。ひと じしんの みぎ手は おなじだね。'],
    labels:['上から見た、画面の上を向く人物。人物自身の右手は画面の右、左手は画面の左。','上から見た、画面の下を向く人物。どちらが人物自身の右手か予想する。','下を向く人物。人物自身の右手は画面の左、左手は画面の右。'],
  },
  rotate:{
    title:'中心を うごかさずに まわそう',
    prompts:['中心 O と、ながい ほうの てんに ちゅうもく。','中心 O の まわりに みぎへ 90° まわすよ。てんは どこに いくかな？','てんは O の みぎに うつったね。O からの きょりも、かたちも かわらないよ。'],
    labels:['中心Oを通る4マスのL字。印の点はOの2マス上。','L字の元の形と右回り90度の矢印。点の移動先を予想する。','元の形を破線で残し、右回り90度後の形を表示。印の点はOの2マス右。'],
  },
  mirror:{
    title:'おりめから おなじ きょり',
    prompts:['たての おりめと てんを みよう。てんは おりめの ひだりに 2マス。','おりめで ぴったり かさなる てんは、はんたいがわの どこかな？','おりめに まっすぐ、はんたいがわへ 2マス。おりめからの きょりは おなじだね。'],
    labels:['縦の折り目。点は折り目の左2マス、中心より上1マス。','縦の折り目と元の点。反対側で同じ距離の位置を予想する。','反射した点は折り目の右2マス、元の点と同じ高さ。左右の距離は2マスずつ。'],
  },
  net:{
    title:'そこ と ふたを みつけよう',
    prompts:['6つの めんが つながって いるね。B を はこの そこに するよ。','A・C・D・E を たちあげると、B の むかいに くる めんは どれかな？','F が ふたに なるよ。B と F は むかいあう 2つの めんだね。'],
    labels:['立方体の展開図。中央Bを底面とする。A左、C右、D上、E下、FはEの下。','Bの4辺につながるA・C・D・Eを側面として立ち上げる。反対の面を予想する。','BとFを印で示した展開図と、底面B・上面Fの側面から見た断面図。'],
  },
};
const esc=(v:string)=>v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const ink='#29496c',gold='#99651d',paper='#fffdf8',blue='#b8d4ec';
const text=(x:number,y:number,label:string,size=15)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="middle" fill="'+ink+'" font-weight="700">'+esc(label)+'</text>';
const line=(x1:number,y1:number,x2:number,y2:number,stroke=ink,extra='')=>'<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" fill="none" stroke="'+stroke+'" stroke-width="2" '+extra+'/>';
const dot=(x:number,y:number,marked:boolean)=>'<circle cx="'+x+'" cy="'+y+'" r="7" fill="'+(marked?'#e4bd77':paper)+'" stroke="'+ink+'" stroke-width="2.5"/>';
const frame=(label:string,inner:string)=>'<svg class="r01-mini-figure" viewBox="0 0 320 210" role="img" aria-label="'+esc(label)+'" focusable="false"><rect x="1" y="1" width="318" height="208" rx="12" fill="'+paper+'" stroke="#cfdae4"/>'+inner+'</svg>';
function person(stage:MiniStage) {
  const turned=stage!==0, side=personRight(turned)[0], shown=stage!==1;
  const right=160+side*72,left=160-side*72;
  return '<g transform="rotate('+(turned?180:0)+' 160 105)" stroke="'+ink+'" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M160 27L151 39H169Z" fill="#d7a450"/><rect x="143" y="90" width="34" height="44" rx="10" fill="'+blue+'"/><circle cx="160" cy="73" r="19" fill="#efd5a7"/><path d="M143 105H88M177 105H232M151 134V157M169 134V157" fill="none"/></g>'+
    dot(right,105,shown)+dot(left,105,false)+
    (shown?text(right,88,'みぎ手')+text(left,88,'ひだり手'):text(88,88,'？',20)+text(232,88,'？',20))+
    text(160,196,turned?'したを むく':'うえを むく');
}
const unit=29,ox=160,oy=105;
const px=([x]:Point)=>ox+x*unit,py=([,y]:Point)=>oy+y*unit;
function grid() {
  let out='';
  for(let i=-3;i<=3;i++)out+=line(ox+i*unit,oy-3*unit,ox+i*unit,oy+3*unit,'#dce5ed')+line(ox-3*unit,oy+i*unit,ox+3*unit,oy+i*unit,'#dce5ed');
  return out;
}
function tiles(points:readonly Point[],ghost=false) {
  return points.map(p=>'<rect x="'+(px(p)-unit/2)+'" y="'+(py(p)-unit/2)+'" width="'+unit+'" height="'+unit+'" fill="'+(ghost?'none':blue)+'" stroke="'+ink+'" stroke-width="2" '+(ghost?'stroke-dasharray="5 3"':'')+'/>').join('');
}
function rotate(stage:MiniStage) {
  const mark=stage===2?cw(TURN_MARK):TURN_MARK;
  return grid()+(stage===2?tiles(TURN_SHAPE,true)+tiles(TURN_SHAPE.map(cw)):tiles(TURN_SHAPE))+
    (stage===1?'<path d="M160 22Q240 22 243 97 M235 88L243 97L251 88" fill="none" stroke="'+gold+'" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>'+text(265,51,'90°'): '')+
    dot(px(mark),py(mark),true)+'<circle cx="'+ox+'" cy="'+oy+'" r="3.5" fill="'+ink+'"/>'+text(ox-13,oy+18,'O',13);
}
function mirror(stage:MiniStage) {
  const p=MIRROR_POINT,q=mirrorX(p);
  return grid()+line(ox,12,ox,198,gold,'stroke-dasharray="7 4"')+text(ox,15,'おりめ',13)+
    (stage===2?line(px(p),py(p),px(q),py(q),ink,'stroke-dasharray="3 3"')+
      line(px(p),py(p)+13,ox,py(p)+13)+line(ox,py(q)+13,px(q),py(q)+13)+
      text((px(p)+ox)/2,py(p)+34,'2マス',13)+text((px(q)+ox)/2,py(q)+34,'2マス',13)+dot(px(q),py(q),true):'')+
    dot(px(p),py(p),false);
}
function net(stage:MiniStage) {
  const size=42, x0=15,y0=15;
  let out=NET_FACES.map(face=>{
    const x=x0+face.x*size,y=y0+face.y*size,marked=face.name==='B'||stage===2&&face.name===NET_OPPOSITE.B;
    return '<rect x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'" fill="'+(marked?'#efd5a7':blue)+'" stroke="'+ink+'" stroke-width="'+(marked?3:1.8)+'"/>'+text(x+size/2,y+26,face.name,17);
  }).join('');
  out+=text(78,199,'ひらいた はこ',13);
  if(stage===0)out+=text(231,93,'B が そこ',17);
  else if(stage===1)out+=text(231,93,'むかいは？',17);
  else out+='<rect x="190" y="58" width="82" height="83" fill="#e6eff7" stroke="'+ink+'" stroke-width="2"/>'+
    line(190,58,272,58,gold)+line(190,141,272,141,gold)+text(231,49,'F（ふた）',14)+text(231,163,'B（そこ）',14)+text(231,199,'よこから みた ず',13);
  return out;
}
const diagrams:Record<MiniTopic,(stage:MiniStage)=>string>={'left-right':person,rotate,mirror,net};
export function isMiniTopic(value:unknown): value is MiniTopic { return typeof value==='string' && MINI_TOPICS.includes(value as MiniTopic); }
export function miniFrame(topic:MiniTopic,stage:MiniStage) {
  const data=content[topic];
  return { svg:frame(data.labels[stage],diagrams[topic](stage)), prompt:data.prompts[stage] };
}
export function miniLab(topic:string):string {
  if(!isMiniTopic(topic))return '';
  const initial=miniFrame(topic,0);
  return '<details class="r01-mini" data-r01-mini="'+topic+'"><summary>ずを うごかして たしかめる</summary>'+
    '<div class="r01-mini-body"><h2>'+esc(content[topic].title)+'</h2><p>3つの ボタンを おして くらべよう。なんどでも もどれるよ。</p>'+
    '<div class="r01-mini-controls" role="group" aria-label="図の段階">'+stages.map((label,i)=>'<button type="button" data-mini-stage="'+i+'" aria-pressed="'+(i===0)+'" aria-controls="r01-mini-display">'+(i+1)+'　'+label+'</button>').join('')+'</div>'+
    '<div id="r01-mini-display" data-mini-display data-stage="0">'+initial.svg+'</div>'+
    '<p data-mini-prompt role="status" aria-live="polite">'+esc(initial.prompt)+'</p><p class="r01-mini-note">みる・よそうする れんしゅうだよ。きろくや スタンプは ふえないよ。</p>'+guideJumpBack()+'</div></details>';
}
/** Delegation preserves the focused stage button; no timers, persistence, or autoplay. */
export function mountMiniLab(host:HTMLElement):()=>void {
  const abort=new AbortController();
  host.addEventListener('click',event=>{
    if(!(event.target instanceof Element))return;
    const button=event.target.closest<HTMLButtonElement>('button[data-mini-stage]');
    const lab=button?.closest<HTMLElement>('[data-r01-mini]');
    if(!button||!lab||!host.contains(lab))return;
    const topic=lab.dataset.r01Mini, raw=button.dataset.miniStage;
    if(!isMiniTopic(topic)||!['0','1','2'].includes(raw??''))return;
    const stage=Number(raw) as MiniStage;
    const display=lab.querySelector<HTMLElement>('[data-mini-display]'),prompt=lab.querySelector<HTMLElement>('[data-mini-prompt]');
    if(!display||!prompt||display.dataset.stage===raw)return;
    const next=miniFrame(topic,stage);
    for(const item of lab.querySelectorAll<HTMLButtonElement>('[data-mini-stage]'))item.setAttribute('aria-pressed',String(item===button));
    display.dataset.stage=raw;
    display.innerHTML=next.svg;
    prompt.textContent=next.prompt;
  },{signal:abort.signal});
  return ()=>abort.abort();
}
