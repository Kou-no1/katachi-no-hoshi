import { drawing,isSolution,reference,setup,type Action } from './model';
import { MATERIALS } from './materials';
import { figure } from './view';
import './style.css';

export function mountCompass(root:HTMLElement,id:string,seed:number,check:boolean):()=>void {
  const p=setup(id,seed), material=MATERIALS[id], abort=new AbortController();
  const url=(s:number,print=false)=>'#compass/'+id+'?seed='+s+'&view='+(check?'check':'practice')+(print?'&print=1':'');
  const params=new URLSearchParams(location.hash.split('?')[1]), printing=params.get('print')==='1';
  let actions:Action[]=[],cursor=0, tool:'arc'|'pin'|'line'='arc', selected:string[]=[],radius=1,
    hint=0, easy=false, comparing=false, solved=false, feedback='';
  const emit=(kind:string,detail:Record<string,unknown>={})=>root.dispatchEvent(new CustomEvent('geometry-step',{bubbles:true,detail:{kind,...detail}}));
  const button=(key:string,label:string,extra='')=>'<button type="button" class="button" data-cm="'+key+'" '+extra+'>'+label+'</button>';
  const geo=()=>drawing(p,actions.slice(0,cursor));
  function append(action:Action){actions.splice(cursor,actions.length-cursor,action);cursor++;selected=[];solved=false;comparing=false;}
  function printPage(){
    root.innerHTML='<article class="cm cm-paper"><div class="cm-noprint">'+button('print','印刷する')+' <a href="'+url(p.seed)+'">工房にもどる</a></div><section><h1>作図工房　'+material.title+'</h1><p>'+material.given+'</p><p>'+material.goal+' 作図に使った円弧を残しましょう。</p>'+figure(p,drawing(p,[]),[],false)+'<p>この線が条件を満たす理由を書きましょう。</p><div class="cm-writing"></div></section><section><h2>参考作図と理由</h2>'+figure(p,drawing(p,reference(p)),[],false)+'<ol>'+material.steps.map(s=>'<li>'+s+'</li>').join('')+'</ol><p>'+material.reason+'</p></section></article>';
  }
  function render(){
    if(printing){printPage();return;}
    const g=geo(),candidates=g.points.filter(point=>tool==='pin'?(!point.given&&!g.pins.has(point.id)):(point.given||g.pins.has(point.id)));
    const name=(point:string)=>g.points.find(v=>v.id===point)?.label??'';
    const help=tool==='arc'?'中心を選び、円弧を描こう。':tool==='pin'?'点の輪を押すと、交点を取れるよ。':'二つの点を順に選び、線を引こう。';
    const pickText=selected.map(name).join(' → ');
    root.innerHTML='<article class="cm"><p class="cm-label"><a href="#compass">作図工房</a> ／ '+(check?'確認問題':'練習問題')+'</p><h1>'+material.title+'</h1><p class="cm-prompt">'+(easy?material.simple:material.goal)+'</p><p>'+material.given+'</p><div class="cm-board"><section><div class="cm-window">'+figure(p,g,selected,true)+'</div><p class="cm-key">● 与えた点・取った点　○ まだ取っていない交点</p>'+button('zoom','図を大きく')+'</section><aside class="cm-controls"><label>道具<select data-cm-tool><option value="arc">コンパス</option><option value="pin">こうてん</option><option value="line">じょうぎ</option></select></label>'
    +(tool==='arc'?'<label>開き<select data-cm-radius>'+['せまい','ふつう','ひろい'].map((s,i)=>'<option value="'+i+'" '+(radius===i?'selected':'')+'>'+s+'</option>').join('')+'</select></label>':'')
    +'<label>点の一覧<select data-cm-pick><option value="">えらぶ</option>'+candidates.map(point=>'<option value="'+point.id+'">'+point.label+'</option>').join('')+'</select></label><p class="cm-chosen">'+(pickText||'　')+'</p>'
    +(tool==='arc'?button('apply','円弧を描く',selected.length?'':'disabled'):tool==='line'?button('apply','線を引く',selected.length===2?'':'disabled'):'')
    +button('check','たしかめる',solved?'disabled':'')+'</aside></div><p>'+help+'</p><p class="cm-status" role="status" tabindex="-1" data-cm-status>'+feedback+'</p>'
    +'<div class="cm-tools">'+button('undo','元に戻す',cursor?'':'disabled')+button('redo','やり直す',cursor<actions.length?'':'disabled')+button('hint','ヒント '+Math.min(hint+1,3),hint===3?'disabled':'')+button('easy',easy?'数学の言葉':'やさしい言葉','aria-pressed="'+easy+'"')+'</div>'
    +(hint?'<p class="cm-note">ヒント '+hint+'　'+material.steps[hint-1]+'</p>':'')
    +'<div class="cm-tools">'+button('compare',comparing?'参考作図を閉じる':'参考作図と比べる')+' <a href="'+url(p.seed,true)+'">プリント</a> <a data-journey-next href="'+url((p.seed+1)%8)+'">別の図でためす</a> <a href="#task/'+id+'?seed='+p.seed+'">関連する問題</a></div>'
    +(comparing?'<section class="cm-reference"><h2>参考作図</h2>'+figure(p,drawing(p,reference(p)),[],false)+'<ol>'+material.steps.map(s=>'<li>'+s+'</li>').join('')+'</ol><p>'+material.reason+'</p></section>':'')
    +'</article>';
    root.querySelector<HTMLSelectElement>('[data-cm-tool]')!.value=tool;
  }
  const focus=(s:string)=>root.querySelector<HTMLElement>(s)?.focus({preventScroll:true});
  function pick(id:string,fromList=false){
    const g=geo(),point=g.points.find(v=>v.id===id);
    if(!point)return;
    if(tool==='pin'){
      if(point.given||g.pins.has(id)){feedback='すでに使える点です。';}
      else{append({kind:'pin',id});emit('discovery',{value:'交点 '+point.label});feedback='交点 '+point.label+' を取ったよ。';}
    }else if(!point.given&&!g.pins.has(id)){feedback='道具を「交点を取る」にして、この点を取ろう。';}
    else if(tool==='arc'){selected=[id];feedback='中心は '+point.label+' です。';}
    else{
      if(selected.includes(id)){selected=selected.filter(n=>n!==id);}
      else{if(selected.length===2)selected=[];selected.push(id);}
      feedback=selected.length===2?'二つの点を選んだよ。':'もう一つの点を選ぼう。';
    }
    render();if(fromList)focus((tool==='arc'&&selected.length===1||tool==='line'&&selected.length===2)?'[data-cm=apply]':'[data-cm-pick]');
  }
  root.addEventListener('change',event=>{
    const el=event.target as HTMLSelectElement;
    if(el.matches('[data-cm-tool]')){tool=el.value as typeof tool;selected=[];feedback='';render();focus('[data-cm-tool]');}
    if(el.matches('[data-cm-radius]'))radius=Number(el.value);
    if(el.matches('[data-cm-pick]')&&el.value)pick(el.value,true);
  },{signal:abort.signal});
  root.addEventListener('click',event=>{
    const el=event.target as Element;
    const point=el.closest<HTMLElement>('[data-cm-point]')?.dataset.cmPoint;if(point){const big=Boolean(el.closest('dialog'));pick(point);if(big)focus('[data-cm=zoom]');return;}
    const action=el.closest<HTMLElement>('[data-cm]')?.dataset.cm;if(!action)return;
    if(action==='print'){window.print();return;}
    if(action==='close-zoom'){root.querySelector('dialog')?.close();return;}
    const g=geo();
    if(action==='zoom'){
      const dialog=document.createElement('dialog');
      dialog.className='cm-zoom';dialog.setAttribute('aria-label','大きな作図の盤');
      dialog.innerHTML='<h2>大きな図</h2>'+figure(p,g,selected,true)+'<p>点を押すと、作図の盤にもどります。</p>'+button('close-zoom','とじる');
      dialog.addEventListener('close',()=>{dialog.remove();focus('[data-cm=zoom]');},{once:true});
      root.querySelector('.cm')!.append(dialog);dialog.showModal();return;
    }
    if(action==='apply'&&tool==='arc'&&selected.length){
      if(g.arcs.some(c=>c.center===selected[0]&&c.radius===p.widths[radius]))feedback='同じ中心と開きの円弧がすでにあります。';
      else{append({kind:'arc',center:selected[0],radius:p.widths[radius]});feedback='円弧を描いたよ。';}
    }
    if(action==='apply'&&tool==='line'&&selected.length===2){
      const [a,b]=selected;
      if(g.lines.some(l=>(l.a===a&&l.b===b)||(l.a===b&&l.b===a)))feedback='この二点を通る線はすでに引いてあります。';
      else{append({kind:'line',a,b});emit('line',{value:'定規で結線'});feedback='線を引いたよ。';}
    }
    if(action==='undo'&&cursor>0){cursor--;selected=[];solved=false;feedback='一つ前にもどしたよ。';}
    if(action==='redo'&&cursor<actions.length){cursor++;selected=[];feedback='次の操作に進めたよ。';}
    if(action==='easy')easy=!easy;
    if(action==='hint'&&hint<3){hint++;emit('hint',{level:hint,value:material.steps[hint-1]});}
    if(action==='compare'){comparing=!comparing;if(comparing)emit('example',{value:'参考作図'});}
    if(action==='check'){
      if(!g.lines.length)feedback='定規で調べたい線を引いてから、たしかめよう。';
      else {
        const correct=isSolution(p,g,g.lines[g.lines.length-1]);
        emit('line',{correct,value:'最後に引いた線'});emit('answer',{correct,value:material.title});
        solved=correct;feedback=correct?'できたよ。'+material.condition:'最後に引いた線を見直そう。条件は「'+material.condition+'」です。';
      }
    }
    render();if(action==='check')focus('[data-cm-status]');else if(action==='apply')focus('[data-cm-pick]');else focus('[data-cm="'+action+'"]');
  },{signal:abort.signal});
  render();
  return ()=>abort.abort();
}
