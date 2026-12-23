import type {GameContext} from '../types';
import {projectBlocks,type BlockView,type ProjectedCell} from '../geometry/blocks';
import {RECONSTRUCTION_VIEWS as views} from '../geometry/reconstruction';
import {CELL_LABELS,CELL_SYMBOLS,compareReconstructionCells,comparisonCounts} from '../geometry/reconstruction-compare';
import {blockPreviewSvg,createBlockScene,type ConstructionView} from '../shared/block-scene';
import {PracticeSession} from './session';
import {families,type Problem} from './problems';
import {profile,toHeights} from './solver';
import './style.css';

interface Diagrams {
  projectionSvg(cells:readonly ProjectedCell[],view:BlockView,compact:'goal'|'live'):string;
  describeProjection(cells:readonly ProjectedCell[],view:BlockView):string;
}
const label={front:'前',side:'右よこ',top:'上',diagonal:'ななめ'};
const questions={total:'ぜんぶで 何こ？',min:'いちばん 少なくて 何こ？',max:'いちばん 多くて 何こ？'};
const titles={predict:'よそう',build:'つくる',success:'できた！',reason:'りゆう',paper:'紙の 形',end:'おわり'};
const btn=(action:string,text:string,attrs='')=>`<button type="button" data-do="${action}" ${attrs}>${text}</button>`;
const primary='class="rp-primary"';
const pressed=(on:boolean)=>`aria-pressed="${on}"`;
const place=(i:number)=>`おくから${Math.floor(i/3)+1}、左から${i%3+1}`;
// Avoid a renderer creation error on devices that only support the SVG path.
// Probe once per tab and immediately give the temporary context back.
let available:boolean|undefined;
function supports3D(retry=false){
  if(!retry && available!==undefined)return available;
  try{
    const gl=document.createElement('canvas').getContext('webgl2',{antialias:false});
    available=!!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }catch{available=false}
  return available;
}
export function mountPractice(host:HTMLElement,context:GameContext,records:NonNullable<GameContext['practice']>,diagrams:Diagrams){
  const family=families.find(f=>context.initialTaskId==='reconstruction-'+f)??'corner';
  const s=new PracticeSession(family,context.initialSeed??'0',records);
  const abort=new AbortController();
  const root=document.createElement('article');
  root.className='rp';
  host.replaceChildren(root);
  const get=<T extends HTMLElement=HTMLElement>(selector:string)=>root.querySelector<T>(selector)!;
  const nextId=s.index===3?'reconstruction-'+families[(families.indexOf(family)+1)%3]:s.id;
  const nextUrl='#task/'+nextId+'?view=check&seed='+(s.build?'':'paper:')+((s.index+1)%4);
  let scene:ReturnType<typeof createBlockScene>|undefined;
  let mode='3d',view:ConstructionView='diagonal',action:'add'|'remove'='add';
  let ray:BlockView='front',cell=-1,selected:number|null|undefined;
  let frame=0;
  function plans(p:Problem,live=false,explain=false){
    return '<div class="rp-plans" data-plans="'+(live?'live':'goal')+'">'+views.map(v=>{
      const cells=live?projectBlocks(s.blocks,v):p.task.projections[v];
      const caption=(live?'いま。':'見本。')+diagrams.describeProjection(cells,v);
      let svg=diagrams.projectionSvg(cells,v,live?'live':'goal');
      if(explain && v!=='top'){
        const col=v==='front'?p.reason!.x:2-p.reason!.z;
        svg=svg.replace('</svg>',`<rect class="rp-mark" x="${18+26*col}" y="12" width="26" height="78"/></svg>`);
      }
      return `<div><b>${label[v]}</b><div role="img" aria-label="${caption}">${svg}</div></div>`;
    }).join('')+'</div>';
  }
  function choicePage(p:Problem){
    const paper=p.stage==='paper';
    const locked=!paper && (!!s.paper||!!s.result?.matches);
    if(paper && s.choice!==undefined){
      const rows=p.example.map(row=>row.join('、'));
      const sums=p.example.map(row=>row.reduce((a,b)=>a+b,0)).filter(Boolean);
      const result=s.choice===p.answer?'✓ せいかい！':s.choice===null?'数え方を 見よう。':'△ もう一度 見てみよう。';
      return `<p class="rp-ask">${result} ${questions[p.ask]}　${p.answer}こ</p>${plans(p)}
      <h3>上から 見た 高さの 例</h3><div class="rp-example" role="img" aria-label="奥から順に ${rows.join('。')}だん">${p.example.flat().map(n=>'<span aria-hidden="true">'+(n||'')+'</span>').join('')}</div>
      <p>おくの 列から たすと、${sums.join(' ＋ ')} ＝ ${p.answer}こ。</p>
      ${btn('finish','おわりへ',primary)}`;
    }
    const values:(number|null)[]=[...p.choices];
    if(paper)values.push(null);
    return `<p class="rp-ask">${questions[p.ask]}</p>${plans(p)}
      <div class="rp-options">${values.map(n=>btn('pick',n===null?'わからない':n+'こ',`data-value="${n}" ${pressed(n===selected)} ${locked?'disabled':''}`)).join('')}</div>
      ${btn('confirm',paper?'答えを たしかめる':'つくって たしかめる',primary+(selected===undefined?' disabled':''))}`;
  }
  function building(){
    return `${plans(s.build!)}
    <div class="rp-row">${btn('add','＋ つむ',pressed(action==='add'))}${btn('remove','− とる',pressed(action==='remove'))}${btn('undo','もどす')}</div>
    <div class="rp-model canvas-host" role="img"></div>
    <div class="rp-row rp-check"><span role="status"></span>${btn('check','図とくらべる',primary)}</div>
    <div class="rp-row">${(['diagonal',...views] as ConstructionView[]).map(v=>btn('view',label[v],`data-view="${v}" ${pressed(view===v)}`)).join('')}</div>
    <details class="rp-tools"><summary>ほかの つくりかた</summary>
      <div class="rp-row">${btn('mode','2D')}${btn('in','大きく')}${btn('out','小さく')}</div>
      <div class="rp-grid">${Array.from({length:9},(_,i)=>btn('cell','0','data-i="'+i+'"')).join('')}</div>↓ 手前
    </details>
    <div data-help aria-live="polite"></div>${btn('support','ヒント')}`;
  }
  function help(){
    const target=get('[data-help]');
    const hints=['どこから 見る？','いまの 図も 見る','マスの ちがいを 見る'];
    const more=get<HTMLButtonElement>('[data-do="support"]');
    more.hidden=s.hint===3||!!s.paper;
    if(!more.hidden)more.textContent='ヒント '+(s.hint+1)+'　'+hints[s.hint];
    const hint=s.index===0?s.build!.task.hint:'上の図で 置く場所を 決めよう。前と右よこの図で 高さを 考えよう。';
    let html=s.hint?'<p>'+hint+'</p>':'';
    if(s.hint>=2)html+='<h3>いまの 図</h3>'+plans(s.build!,true);
    const lit:number[]=[];
    if(s.hint===3){
      const cells=compareReconstructionCells(s.blocks,s.build!.task,ray);
      const counts=comparisonCounts(cells);
      if(cell>=0)lit.push(...cells[cell].columns);
      html+=`<div class="rp-row">${views.map(v=>btn('ray',label[v],`data-ray="${v}" ${pressed(ray===v)}`)).join('')}</div>
      <p>＋ たりない ${counts.missing}　× はみだし ${counts.extra}　✓ 同じ　・なし</p>
      <div class="rp-grid">${cells.map((c,i)=>btn('mark',CELL_SYMBOLS[c.status],`data-mark="${i}" aria-label="上から${c.row+1}、左から${c.column+1}、${CELL_LABELS[c.status]}" ${pressed(i===cell)}`)).join('')}</div>
      ${lit.length?btn('jump','しるしの マスへ'):''}`;
    }
    target.innerHTML=html;
    root.querySelectorAll<HTMLElement>('[data-i]').forEach((b,i)=>b.classList.toggle('rp-lit',lit.includes(i)));
  }
  function refresh(message=''){
    scene?.setBlocks(s.blocks);
    const h=toHeights(s.blocks).flat();
    get('.rp-model').setAttribute('aria-label',label[view]+'から見る模型。'+s.blocks.length+'こ。');
    root.querySelectorAll<HTMLButtonElement>('[data-i]').forEach((b,i)=>{
      b.textContent=String(h[i]);
      b.setAttribute('aria-label',place(i)+'、'+h[i]+'だん、'+(action==='add'?'つむ':'とる'));
      b.disabled=!!s.paper;
    });
    for(const a of ['add','remove','undo']){
      const b=get<HTMLButtonElement>('[data-do="'+a+'"]');
      b.disabled=!!s.paper||(a==='undo'&&!s.canUndo);
      if(a!=='undo')b.setAttribute('aria-pressed',String(action===a));
    }
    get('[role=status]').textContent=message||s.blocks.length+'こ';
    help();
  }
  function edit(i:number,undo=false){
    if(s.page!=='build'||s.paper)return;
    const ok=s.edit(undo?'undo':action,i);
    refresh(ok?'':action==='add'?'３だんまでだよ。':'ここは からっぽだよ。');
  }
  function setup(force2d:boolean,retry=false){
    scene?.dispose();
    scene=createBlockScene(get('.rp-model'),{interactive:true,force2d:force2d||!supports3D(retry),maxDpr:1.5,antialias:false,
      onColumn:i=>edit(i),onMode:m=>{
        mode=m;
        root.dataset.mode=m;
        get('[data-do="mode"]').textContent=m==='2d'?'3Dで 見る':'2Dで 見る';
        if(m==='2d')get<HTMLDetailsElement>('details.rp-tools').open=true;
      }});
    scene.setBlocks(s.blocks);
    scene.setView(view);
  }
  function reasoning(){
    const b=s.build!,{x,z}=b.reason!,p=profile(b.heights);
    // The top preview uses a unit grid centered at the world origin.
    const preview=blockPreviewSvg(s.blocks,'top').replace('</svg>',`<rect class="rp-mark" stroke-width=".11" x="${x-1.5}" y="${z-1.5}" width="1" height="1"/></svg>`);
    const answered=s.reason!==null;
    return `${plans(b,false,answered)}
      <div class="rp-preview" role="img" aria-label="上から見た模型。しるしは${place(z*3+x)}">${preview}</div>
      <p class="rp-ask">ここは、いちばん 高くて 何だん？</p>
      ${answered?`<p>${s.reason===s.reasonLimit?'✓ ':'△ '}前からは${p.front[x]}だん、右よこからは${p.side[z]}だん。だから ${s.reasonLimit}だんまで。</p>${btn('paper','紙の 形へ',primary)}`
      :'<div class="rp-row">'+[1,2,3].map(n=>btn('reason',n+'だん','data-value="'+n+'"')).join('')+'</div>'}`;
  }
  function content(){
    switch(s.page){
      case 'predict':return choicePage(s.build!);
      case 'build':return building();
      case 'success':return `<p class="rp-ask">よそう ${s.predict}こ　作った数 ${s.blocks.length}こ</p>
        <div class="rp-preview" role="img" aria-label="できた模型">${blockPreviewSvg(s.blocks)}</div>
        ${s.build!.ask==='min'?'<p>'+s.blocks.length+'こで できたね。いちばん 少ないのは '+s.build!.answer+'こ。</p>':''}
        ${btn('explain','りゆうを 考える',primary)}
        ${!s.paper&&s.blocks.length>s.build!.answer?btn('reduce','へらせるかな？'):''}`;
      case 'reason':return reasoning();
      case 'paper':return choicePage(s.paper!);
      case 'end':return `<p>前・右よこ・上を 見くらべたね。</p>
        <a class="rp-primary" href="${nextUrl}">つぎの 図へ</a>
        ${btn('write','紙に かいてみる')}
        <a href="${context.daily?'#daily':'#home'}">きょうは おわり</a>`;
    }
  }
  function draw(){
    scene?.dispose();scene=undefined;
    root.dataset.step=s.page;
    selected=s.page==='predict'?s.predict:undefined;
    root.innerHTML=`<header><h1 tabindex="-1">${titles[s.page]}</h1><span>${(s.build??s.paper!).task.label}　${s.index+1} / 4</span></header>
      ${content()}
      <footer>${s.page==='predict'||(s.page==='paper'&&!s.build)?'<a href="#task/'+s.id+'">ためすへ</a>':btn('back','← もどる')}
      <details><summary>あそびかた</summary><p>上の図は ★が左おく。右よこは 左が手前だよ。</p><p>床やつみきをタップして、３だんまでつもう。ドラッグで回せるよ。</p></details></footer>`;
    if(s.page==='build'){setup(mode==='2d');refresh();}
    get('h1').focus({preventScroll:true});
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>root.scrollIntoView({block:'start',behavior:'instant'}));
  }
  root.addEventListener('click',event=>{
    const b=(event.target as Element).closest<HTMLButtonElement>('button[data-do]');
    if(!b||b.disabled)return;
    const d=b.dataset;
    switch(d.do){
      case 'pick':
        selected=d.value==='null'?null:Number(d.value);
        root.querySelectorAll('[data-do="pick"]').forEach(n=>n.setAttribute('aria-pressed',String(n===b)));
        get<HTMLButtonElement>('[data-do="confirm"]').disabled=false;
        return;
      case 'confirm':
        if(selected===undefined)return;
        if(s.page==='predict' && selected!==null)s.start(selected);else s.answer(selected);
        break;
      case 'cell':edit(Number(d.i));return;
      case 'undo':edit(0,true);return;
      case 'add':case 'remove':action=d.do;refresh();return;
      case 'mode':setup(mode==='3d',true);return;
      case 'in':case 'out':scene?.zoomBy(d.do==='in'?1.2:1/1.2);return;
      case 'view':
        view=d.view as ConstructionView;
        scene!.setView(view);
        root.querySelectorAll('[data-view]').forEach(n=>n.setAttribute('aria-pressed',String(n===b)));
        refresh();return;
      case 'support':
        s.support();help();
        get('[data-help]').scrollIntoView({block:'nearest'});
        if(s.hint===3)get('[data-ray]').focus();
        return;
      case 'ray':ray=d.ray as BlockView;cell=-1;help();get('[data-ray="'+ray+'"]').focus();return;
      case 'mark':cell=Number(d.mark);help();get('[data-mark="'+cell+'"]').focus();return;
      case 'jump':get<HTMLDetailsElement>('.rp-tools').open=true;get('.rp-lit').focus();return;
      case 'check':
        s.check();
        if(s.page==='build'){
          refresh(!s.result?'まず 1こ おいてみよう':views.map(v=>label[v]+(s.result!.views[v].matches?' ✓ 同じ':' △ ちがう')).join('　'));
          return;
        }
        break;
      case 'reduce':s.back();action='remove';break;
      case 'explain':s.explain();break;
      case 'reason':s.respond(Number(d.value));break;
      case 'paper':s.openPaper();break;
      case 'finish':s.finish();break;
      case 'write':
        root.innerHTML='<h1 tabindex="-1">紙に かいてみる</h1>'+plans(s.paper!)+'<p>上の図を うつして、高さを 書こう。</p>'+btn('return','おわりへ',primary);
        get('h1').focus();root.scrollIntoView({block:'start',behavior:'instant'});return;
      case 'return':break;
      case 'back':s.back();break;
      default:return;
    }
    draw();
  },{signal:abort.signal});
  draw();
  return ()=>{abort.abort();cancelAnimationFrame(frame);scene?.dispose();root.remove();};
}
