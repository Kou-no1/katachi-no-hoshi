import { foldedFacesSvg } from '../lessons/scenes';
import {
  NET_ATLAS,
  inspectNet,
  type Cell,
} from '../geometry/net-atlas';
import { type FaceId } from '../geometry/box';
import { FACE_IDS, PART_NAMES, traceMarks, checkTracePrediction, type TraceKind, type TraceMark } from '../net-trace/model';
import type { NetTraceScene } from '../net-trace/scene';
import './net-atlas.css';

const toKey = ([x, y]: Cell) => x + ',' + y;
function silhouette(cells: Cell[]) {
  const w = Math.max(...cells.map((c) => c[0])) + 1,
    h = Math.max(...cells.map((c) => c[1])) + 1;
  return (
    '<svg viewBox="-0.1 -0.1 ' +
    (w + 0.2) +
    ' ' +
    (h + 0.2) +
    '" aria-hidden="true">' +
    cells
      .map(
        ([x, y]) =>
          '<rect x="' +
          x +
          '" y="' +
          (h - 1 - y) +
          '" width="1" height="1" fill="#b49ac5" stroke="#20314e" stroke-width=".07"/>'
      )
      .join('') +
    '</svg>'
  );
}
const invalidMessages = {
  count: 'マスを６つえらぼう。',
  disconnected: 'はなれたマスがあるよ。辺と辺でつないでみよう。',
  loop: '辺がわになっていて、箱の角を折れないよ。マスをひとつ動かしてみよう。',
  overlap: '折ると２つの面がかさなるよ。マスの場所をかえてみよう。',
};
function options(values: string[]) {
  return values.map((label, i) => '<option value="' + i + '">' + label + '</option>').join('');
}
export function mountNetAtlas(host: HTMLElement) {
  let index = 0,
    custom = false,
    amount = 0,
    turn = 0,
    inclination = 0,
    face: FaceId = 1,
    mark: TraceKind = 'face',
    part = 0;
  let predicting=false,revealed=false,chosen:FaceId[]=[],zoom=1;
  let scene:NetTraceScene|null=null,loadVersion=0;
  let rendererMode:'2d'|'loading'|'3d'='2d';
  let cells: Cell[] = [];
  const abort = new AbortController();
  host.innerHTML = `<article class="portal-page net-atlas"><h1>箱になる11の展開図</h1>
    <p>形をえらび、右のつまみで折ろう。同じ辺や頂点に、どの面があつまるかな。</p>
    <div class="net-samples" aria-label="展開図をえらぶ">${NET_ATLAS.map((net, i) => '<button class="button" data-net="' + i + '" aria-label="展開図 ' + (i + 1) + '">' + silhouette(net.cells) + '<span>' + (i + 1) + '</span></button>').join('')}</div>
    <button class="button" data-edit aria-pressed="false">自分で６マスをつくる</button>
    <div class="net-editor" hidden><p>マスを押すと、つけたり消したりできるよ。</p><div class="net-grid" role="group" aria-label="６列６行の方眼"></div>
    <button class="button" data-clear>空にする</button></div>
    <p class="net-status" aria-live="polite"></p>
    <div class="net-work"><div class="net-visual"><div class="net-canvas"><svg data-net-folded viewBox="0 0 300 225" role="img" aria-label="展開図の折り方"></svg><div data-net-3d-host role="img" aria-label="番号つきの展開図の3D模型" hidden></div></div>
    <p data-net-render-mode data-mode="2d" role="status">2Dの ずで みています。</p>
    <div class="net-trace-buttons"><button type="button" data-net-3d aria-pressed="false">3Dで みる</button><button type="button" data-net-2d aria-pressed="true">2Dで みる</button><button type="button" data-net-zoom="in">大きく</button><button type="button" data-net-zoom="out">小さく</button><button type="button" data-net-reset-view>はじめの むき</button></div>
    <h2>ひらいた ずと くらべよう</h2><svg data-net-flat viewBox="0 0 300 225" role="img" aria-label="ひらいた展開図と選んだ場所"></svg><p data-net-source></p></div>
    <aside aria-label="箱の操作"><h2>おりぐあい</h2><label><span>折りぐあい <output data-percent></output></span><input type="range" data-fold min="0" max="100" value="0"></label>
    <div class="net-trace-buttons" role="group" aria-label="折りぐあいを選ぶ">${[0,25,50,75,100].map(n=>'<button type="button" data-net-fold-step="'+n+'" aria-pressed="'+(n===0)+'">'+n+'%</button>').join('')}</div>
    <label><span>見る向き</span><input type="range" data-turn min="-180" max="180" step="5" value="0"></label>
    <label><span>上・下から</span><input type="range" data-tilt min="-80" max="80" step="5" value="0"></label>
    <div class="net-trace-buttons" role="group" aria-label="見る向きのボタン"><button type="button" data-net-view="left">左へ</button><button type="button" data-net-view="right">右へ</button><button type="button" data-net-view="up">上から</button><button type="button" data-net-view="down">下から</button></div>
    <h2>しらべる めん</h2><div class="net-trace-buttons" role="group" aria-label="面を選ぶ">${FACE_IDS.map(n=>'<button type="button" data-trace-face="'+n+'" aria-pressed="'+(n===1)+'">'+n+'</button>').join('')}</div>
    <h2>なにを しらべる？</h2><div class="net-trace-buttons" role="group" aria-label="面・辺・頂点を選ぶ">${[['face','むかいの めん'],['edge','おなじ へん'],['corner','おなじ ちょうてん']].map(([id,name])=>'<button type="button" data-trace-kind="'+id+'" aria-pressed="'+(id==='face')+'">'+name+'</button>').join('')}</div>
    <div data-trace-part-panel hidden><h3>ひらいた ずでの ばしょ</h3><div class="net-trace-buttons" role="group" aria-label="辺または頂点の位置">${[0,1,2,3].map(n=>'<button type="button" data-trace-part="'+n+'" aria-pressed="'+(n===0)+'"></button>').join('')}</div></div>
    <details class="net-trace-native"><summary>えらびかた（リスト）</summary><label><span>しらべる面</span><select data-face>${FACE_IDS.map((n) => '<option>' + n + '</option>').join('')}</select></label><label><span>しるし</span><select data-mark><option value="face">むかいの めん</option><option value="edge">おなじ へん</option><option value="corner">おなじ ちょうてん</option></select></label><label data-part-label hidden><span>ひらいた図での場所</span><select data-part></select></label></details></aside>
    <section class="net-trace-prediction"><h2>よそうして たしかめよう</h2><button type="button" data-net-predict aria-pressed="false">よそうモードを はじめる</button><div data-net-prediction-panel hidden><p data-net-prompt></p><div class="net-trace-buttons" role="group" aria-label="予想する面">${FACE_IDS.map(n=>'<button type="button" data-net-choice="'+n+'" aria-pressed="false">'+n+'</button>').join('')}</div><button type="button" data-net-check disabled>よそうを たしかめる</button><p data-net-feedback role="status" aria-live="polite"></p><button type="button" data-net-retry hidden>もういちど よそう</button></div><p data-relation role="status" aria-live="polite"></p><p>あてるだけでなく、折って どこで あつまるか 見てみよう。しるしは 面の位置を しらべる ためのものだよ。</p></section></div>
    <p>紙でも 同じように 折ってたしかめよう。はさみは おうちの方と つかってね。記録や 星は ふえないよ。</p><div class="net-trace-buttons"><a class="button" href="./r01-paper/index.html?unit=net">紙の れんしゅうへ</a><a class="button" href="#unit/E11">展開図の問題へ →</a><a class="button" href="#check/net">きほんへ</a></div></article>`;
  const el = <T extends HTMLElement>(s: string) => host.querySelector<T>(s)!;
  const svg = host.querySelector<SVGSVGElement>('[data-net-folded]')!;
  const flat = host.querySelector<SVGSVGElement>('[data-net-flat]')!;
  const gpuHost=el('[data-net-3d-host]');
  el('.net-grid').innerHTML = Array.from(
    { length: 36 },
    (_, i) =>
      `<button data-cell="${i % 6},${5 - Math.floor(i / 6)}" aria-label="上から${1 + Math.floor(i / 6)}、左から${1 + (i % 6)}" aria-pressed="false"></button>`
  ).join('');
  let shape = inspectNet([]);
  const partName=(kind:TraceKind,index:number)=>kind==='face'?'めん':PART_NAMES[kind][index];
  const describeMark=(t:TraceMark)=>t.face+'の めん'+(t.type==='face'?'':'・'+partName(t.type,t.index));
  function press(selector:string,attribute:string,value:string|number){
    host.querySelectorAll<HTMLButtonElement>(selector).forEach(b=>b.setAttribute('aria-pressed',String(b.getAttribute(attribute)===String(value))));
  }
  function setRendererMode(next:'2d'|'loading'|'3d',failed=false){
    rendererMode=next;gpuHost.hidden=next!=='3d'&&next!=='loading';svg.style.display=next==='3d'?'none':'';
    if(next==='loading')gpuHost.style.visibility='hidden';else gpuHost.style.visibility='';
    const status=el('[data-net-render-mode]');status.dataset.mode=next;
    status.textContent=next==='loading'?'3Dを じゅんびしています。':next==='3d'?'ドラッグで 回そう。タップで 面を えらべるよ。':failed?'3Dを ひらけないので、2Dで つづけよう。':'2Dの ずで みています。';
    el('[data-net-2d]').setAttribute('aria-pressed',String(next==='2d'));
    el('[data-net-3d]').setAttribute('aria-pressed',String(next==='3d'));
    el<HTMLButtonElement>('[data-net-3d]').disabled=next==='loading';
    syncTapHint();
  }
  function fallback(failed=false){
    loadVersion++;scene?.dispose();scene=null;gpuHost.replaceChildren();setRendererMode('2d',failed);
  }
  async function start3d(){
    if(rendererMode!=='2d'||!shape.valid)return;
    const version=++loadVersion;setRendererMode('loading');
    try{
      const {createNetTraceScene}=await import('../net-trace/scene');
      if(abort.signal.aborted||version!==loadVersion||!shape.valid)return;
      scene=createNetTraceScene(gpuHost,()=>{if(!abort.signal.aborted&&version===loadVersion){fallback(true);draw();}},pickFace);
      setRendererMode('3d');draw();scene?.zoomBy(zoom);
    }catch{if(!abort.signal.aborted&&version===loadVersion){fallback(true);draw();}}
  }
  function focus(selector:string){
    const b=el(selector);b?.focus({preventScroll:true});b?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function resetPrediction(){
    chosen=[];revealed=false;
    const feedback=el('[data-net-feedback]');feedback.textContent='';delete feedback.dataset.correct;
  }
  function syncSelection(){
    const locked=predicting&&!revealed;
    const fold=el<HTMLInputElement>('[data-fold]');
    if(locked){amount=0;fold.value='0';}
    fold.disabled=!shape.valid||locked;
    host.querySelectorAll<HTMLButtonElement>('[data-net-fold-step]').forEach(b=>b.disabled=locked);
    press('[data-trace-face]','data-trace-face',face);
    press('[data-trace-kind]','data-trace-kind',mark);
    el<HTMLSelectElement>('[data-face]').value=String(face);
    el<HTMLSelectElement>('[data-mark]').value=mark;
    el('[data-trace-part-panel]').hidden=el('[data-part-label]').hidden=mark==='face';
    if(mark!=='face'){
      const select=el<HTMLSelectElement>('[data-part]');
      const names=PART_NAMES[mark];
      if(select.options.length!==4||select.options[0].text!==names[0])select.innerHTML=options([...names]);
      select.value=String(part);
      host.querySelectorAll<HTMLButtonElement>('[data-trace-part]').forEach((b,i)=>{
        if(b.dataset.label!==names[i]){b.dataset.label=names[i];b.textContent=names[i];}
        b.setAttribute('aria-pressed',String(i===part));
      });
    }
    el('[data-net-predict]').setAttribute('aria-pressed',String(predicting));
    const toggle=el('[data-net-predict]');
    const text=predicting?'よそうモードを おわる':'よそうモードを はじめる';
    if(toggle.dataset.label!==text){toggle.dataset.label=text;toggle.textContent=text;}
    el('[data-net-prediction-panel]').hidden=!predicting;
    const prompt=mark==='corner'?'同じ ちょうてんに あつまる ほかの 2つの めんを えらぼう。':mark==='edge'?'同じ へんに なる ほかの めんを 1つ えらぼう。':'むかいに なる めんを 1つ えらぼう。';
    const q=el('[data-net-prompt]');if(q.dataset.label!==prompt){q.dataset.label=prompt;q.textContent=prompt;}
    host.querySelectorAll<HTMLButtonElement>('[data-net-choice]').forEach(b=>{
      const id=Number(b.dataset.netChoice) as FaceId;
      b.disabled=id===face||revealed;b.setAttribute('aria-pressed',String(chosen.includes(id)));
    });
    el<HTMLButtonElement>('[data-net-check]').disabled=!predicting||revealed||chosen.length!==(mark==='corner'?2:1);
    el('[data-net-retry]').hidden=!revealed;
    syncTapHint();
  }
  function selectShape() {
    shape = custom
      ? inspectNet(cells)
      : { valid: true, faces: [...NET_ATLAS[index].faces], cells: NET_ATLAS[index].cells };
    host
      .querySelectorAll<HTMLButtonElement>('[data-net]')
      .forEach((b) =>
        b.setAttribute('aria-pressed', String(!custom && Number(b.dataset.net) === index))
      );
    el('[data-edit]').setAttribute('aria-pressed', String(custom));
    el('.net-editor').hidden = !custom;
    if (custom) {
      const selected = new Set(cells.map(toKey));
      host
        .querySelectorAll<HTMLButtonElement>('[data-cell]')
        .forEach((b) => b.setAttribute('aria-pressed', String(selected.has(b.dataset.cell!))));
    }
    el('.net-status').textContent = custom
      ? shape.valid
        ? '箱になる展開図ができたよ。'
        : cells.length + ' / 6　' + invalidMessages[shape.reason]
      : '展開図 ' + (index + 1) + ' / 11';
    host
      .querySelectorAll<
        HTMLInputElement | HTMLSelectElement
      >('.net-work aside input,.net-work aside select')
      .forEach((input) => (input.disabled = !shape.valid));
    resetPrediction();syncSelection();draw();
  }
  function syncTapHint() {
    if(rendererMode!=='3d')return;
    const hint=el('[data-net-render-mode]');
    if(!predicting)hint.textContent='ドラッグで 回そう。タップで 面を えらべるよ。';
    else if(revealed)hint.textContent='回して たしかめよう。';
    else hint.textContent=chosen.length?'よそう：'+chosen.join('・')+' の 面':'よそうする 面を タップしよう。';
  }
  function pickFace(id: FaceId) {
    if (!shape.valid || rendererMode!=='3d') return;
    if (predicting) {
      if (!revealed) choosePrediction(id);
      return;
    }
    face=id;
    resetPrediction();
    syncSelection();
    draw(true);
  }
  function choosePrediction(n: FaceId) {
    if(!predicting||revealed||!FACE_IDS.includes(n)||n===face)return;
    if(mark==='corner'){
      if(chosen.includes(n))chosen=chosen.filter(id=>id!==n);
      else chosen=[...chosen.slice(-1),n];
    }else chosen=[n];
    syncSelection();
  }
  function draw(preserveCamera=false) {
    el('[data-percent]').textContent = amount + '%';
    press('[data-net-fold-step]','data-net-fold-step',amount);
    if (!shape.valid) {
      svg.innerHTML = '';flat.innerHTML='';
      el('[data-relation]').textContent = '';
      el('[data-net-source]').textContent='';
      fallback();
      el('.net-work').hidden = true;
      return;
    }
    el('.net-work').hidden = false;
    const marks=traceMarks(shape.faces,face,mark,part,!predicting||revealed);
    const renderMark=(id:FaceId,vertices:readonly (readonly [number,number])[])=>marks.filter(t=>t.face===id).map(t=>{
      const ink=t.source?'#803522':'#235a88';
      if(t.type==='face')return '<polygon points="'+vertices.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+ink+'" stroke-width="2.7" '+(t.source?'':'stroke-dasharray="5 3"')+'/>';
      const [x,y]=vertices[t.index],[x2,y2]=vertices[(t.index+1)%4];
      return t.type==='corner'?'<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+ink+'" stroke="white" stroke-width="1.5"/>':'<line x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'" stroke="'+ink+'" stroke-width="4"/>';
    }).join('');
    const rad=Math.PI/180,fold=amount/100;
    const yaw=.63*fold+turn*rad,pitch=.37*fold+inclination*rad;
    svg.innerHTML=foldedFacesSvg(shape.faces,fold,String,{yaw,pitch,mark:renderMark});
    const w=300/zoom,h=225/zoom;svg.setAttribute('viewBox',[(300-w)/2,(225-h)/2,w,h].join(' '));
    flat.innerHTML=foldedFacesSvg(shape.faces,0,String,{yaw:0,pitch:0,mark:renderMark});
    const source=marks.find(t=>t.source)!;
    el('[data-net-source]').textContent='しらべる ばしょ：'+describeMark(source);
    el('[data-relation]').textContent=predicting&&!revealed?'どの めんに なるか、よそうしてね。':
      mark==='face'?describeMark(source)+' と '+marks.filter(t=>!t.source).map(describeMark).join('・')+' が むかいあうよ。':
      marks.map(describeMark).join('、')+' が はこに すると おなじ '+(mark==='edge'?'へん':'ちょうてん')+' に なるよ。';
    if(scene){
      try{scene.draw({faces:shape.faces,amount:fold,marks,yaw,pitch,preserveCamera});}
      catch{fallback(true);}
    }
  }
  host.addEventListener(
    'click',
    (e) => {
      const b = (e.target as Element).closest<HTMLButtonElement>('button');
      if (!b) return;
      if(!host.contains(b)||b.disabled)return;
      if(b.hasAttribute('data-net-3d')){void start3d();return;}
      if(b.hasAttribute('data-net-2d')){fallback();draw();return;}
      if(b.dataset.netZoom){
        const factor=b.dataset.netZoom==='in'?1.2:1/1.2;
        zoom=Math.max(.8,Math.min(1.5,zoom*factor));scene?.zoomBy(factor);
        if(!scene)draw();return;
      }
      if(b.hasAttribute('data-net-reset-view')){
        turn=inclination=0;zoom=1;scene?.resetZoom();
        el<HTMLInputElement>('[data-turn]').value='0';el<HTMLInputElement>('[data-tilt]').value='0';draw();return;
      }
      if(b.dataset.netView){
        if(b.dataset.netView==='left'||b.dataset.netView==='right')turn=Math.max(-180,Math.min(180,turn+(b.dataset.netView==='left'?-30:30)));
        else inclination=Math.max(-80,Math.min(80,inclination+(b.dataset.netView==='up'?25:-25)));
        el<HTMLInputElement>('[data-turn]').value=String(turn);el<HTMLInputElement>('[data-tilt]').value=String(inclination);draw();return;
      }
      if(b.dataset.netFoldStep!==undefined){
        if(predicting&&!revealed)return;
        amount=Number(b.dataset.netFoldStep);el<HTMLInputElement>('[data-fold]').value=String(amount);draw();return;
      }
      if(b.dataset.traceFace!==undefined){face=Number(b.dataset.traceFace) as FaceId;resetPrediction();syncSelection();draw();return;}
      if(b.dataset.traceKind!==undefined){mark=b.dataset.traceKind as TraceKind;part=0;resetPrediction();syncSelection();draw();return;}
      if(b.dataset.tracePart!==undefined){part=Number(b.dataset.tracePart);resetPrediction();syncSelection();draw();return;}
      if(b.hasAttribute('data-net-predict')){
        predicting=!predicting;resetPrediction();syncSelection();draw();return;
      }
      if(b.dataset.netChoice!==undefined){
        choosePrediction(Number(b.dataset.netChoice) as FaceId);
        return;
      }
      if(b.hasAttribute('data-net-check')){
        if(!shape.valid||!predicting||revealed)return;
        const result=checkTracePrediction(shape.faces,face,mark,part,chosen);
        revealed=true;
        const feedback=el('[data-net-feedback]');feedback.dataset.correct=String(result.correct);
        feedback.textContent=(result.correct?'できたね！ ':'')+'こたえは '+result.expected.join('・')+' の めんだよ。おって たしかめよう。';
        syncSelection();draw();focus('[data-net-retry]');return;
      }
      if(b.hasAttribute('data-net-retry')){
        resetPrediction();syncSelection();draw();focus('[data-net-choice]:not(:disabled)');return;
      }
      if (b.hasAttribute('data-net')) {
        index = Number(b.dataset.net);
        custom = false;
      } else if (b.hasAttribute('data-edit')) {
        custom = !custom;
        if (custom) cells = NET_ATLAS[index].cells.map(([x, y]) => [x, y]);
      } else if (b.hasAttribute('data-clear')) cells = [];
      else if (b.dataset.cell) {
        const val = b.dataset.cell;
        const found = cells.findIndex((c) => toKey(c) === val);
        if (found >= 0) cells.splice(found, 1);
        else if (cells.length < 6) {
          const [x, y] = val.split(',').map(Number);
          cells.push([x, y]);
        } else {
          el('.net-status').textContent = 'いまは６マス。ひとつ消してから、新しい場所をえらぼう。';
          return;
        }
      } else return;
      amount = 0;
      el<HTMLInputElement>('[data-fold]').value = '0';
      selectShape();
    },
    { signal: abort.signal }
  );
  host.addEventListener(
    'input',
    (e) => {
      const input = e.target as HTMLInputElement;
      if (input.hasAttribute('data-fold')) {
        if(predicting&&!revealed){input.value='0';return;}
        amount = Number(input.value);
      }
      else if (input.hasAttribute('data-turn')) turn = Number(input.value);
      else if (input.hasAttribute('data-tilt')) inclination = Number(input.value);
      else if (input.hasAttribute('data-face')) {face = Number(input.value) as FaceId;resetPrediction();syncSelection();}
      else if (input.hasAttribute('data-mark')) {
        mark = input.value as TraceKind;part=0;resetPrediction();syncSelection();
      } else if (input.hasAttribute('data-part')) {part = Number(input.value);resetPrediction();syncSelection();}
      else return;
      draw();
    },
    { signal: abort.signal }
  );
  selectShape();
  return () => {abort.abort();fallback();};
}
