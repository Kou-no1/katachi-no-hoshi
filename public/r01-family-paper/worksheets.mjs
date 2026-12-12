/** Local-only printable practice. Screen coordinates: +x right, +y down. */
export const SHEETS=[
 {id:'quarter',title:'90° まわそう',focus:'中心Oからの向きと距離を考えよう。',activity:'方眼紙でL字の形をつくり、中心のマスを押さえて90°まわそう。',questions:[
  {id:'F01',op:'right',cells:[[0,0],[0,-1],[1,0]]},
  {id:'F02',op:'left',cells:[[0,0],[-1,0],[-1,-1],[0,1]]}
 ]},
 {id:'turn',title:'180°と もうひとつの回転',focus:'中心は動かさず、形を裏返さないよ。',activity:'紙に矢印をかいて、180°と90°の向きの変化をくらべよう。',questions:[
  {id:'F03',op:'half',cells:[[0,0],[1,0],[1,1],[2,1]]},
  {id:'F04',op:'right',cells:[[0,0],[0,-1],[0,-2],[-1,0],[-1,1]]}
 ]},
 {id:'mirror',title:'かがみに うつそう',focus:'点線に直角に、同じ距離だけ反対側へ。',activity:'紙に折り目をつけ、折り目の両側に同じ距離の印をかこう。',questions:[
  {id:'F05',op:'mirror-x',cells:[[0,0],[-1,0],[-1,-1],[-2,-1]]},
  {id:'F06',op:'mirror-y',cells:[[0,0],[0,1],[1,1],[2,1]]}
 ]},
 {id:'mixed',title:'回す？ うつす？',focus:'2つの図を見くらべ、どの操作をしたか考えよう。',activity:'紙の形を裏返さずに回した場合と、裏返した場合をくらべよう。',questions:[
  {id:'F07',op:'mirror-x',cells:[[0,0],[0,-1],[0,-2],[-1,-2]],mixed:true},
  {id:'F08',op:'left',cells:[[0,0],[1,0],[2,0],[0,1],[0,2],[1,2]],mixed:true}
 ]}
];
/** Fixed routes: no user-supplied destination or answer data is embedded in links. */
const FAMILY_PATHS=Object.freeze({
 quarter:{topic:'rotate',step:'rotate'},turn:{topic:'rotate',step:'rotate'},
 mirror:{topic:'mirror',step:'mirror'},mixed:{topic:'rotate',step:'transform'}
});
export function familyCycleLinks(sheet='all'){
 return SHEETS.filter(s=>sheet==='all'||s.id===sheet).map(s=>{
  const route=FAMILY_PATHS[s.id];
  return {sheet:s.id,title:s.title,learnHref:'../r01-course/index.html?topic='+route.topic+'&step='+route.step,tryHref:'../#check/'+route.topic+'?paper='+s.id};
 });
}
export const OPERATIONS={
 right:{label:'右に90°回す',reason:'Oから見て上は右へ、右は下へ移ります。距離は変わりません。'},
 left:{label:'左に90°回す',reason:'Oから見て上は左へ、左は下へ移ります。距離は変わりません。'},
 half:{label:'180°回す',reason:'Oをはさんで真反対のマスへ移ります。'},
 'mirror-x':{label:'縦の点線で左右反転',reason:'上下の位置はそのまま。縦の点線から同じ距離だけ反対側に移ります。'},
 'mirror-y':{label:'横の点線で上下反転',reason:'左右の位置はそのまま。横の点線から同じ距離だけ反対側に移ります。'}
};
export const MIXED_OPTIONS=['right','left','half','mirror-x'];
export function transform(cells,op){
 if(!Object.hasOwn(OPERATIONS,op))throw Error('unknown operation');
 return cells.map(([x,y])=>op==='right'?[-y,x]:op==='left'?[y,-x]:op==='half'?[-x,-y]:op==='mirror-x'?[-x,y]:[x,-y]).map(([x,y])=>[x||0,y||0]);
}
export function cellKey(cells){return cells.map(p=>p.join(',')).sort().join(';');}
for(const sheet of SHEETS)for(const q of sheet.questions){
 if(q.mixed&&new Set(MIXED_OPTIONS.map(op=>cellKey(transform(q.cells,op)))).size!==MIXED_OPTIONS.length)throw Error('ambiguous worksheet '+q.id);
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function board(cells,axis,label){
 const o=76,u=20;
 const grid=Array.from({length:8},(_,i)=>{const t=o+(i-3.5)*u;return '<path d="M'+t+' 6V146 M6 '+t+'H146" class="grid"/>';}).join('');
 const tiles=cells.map(([x,y])=>'<rect data-cell="'+x+','+y+'" x="'+(o+x*u-u/2)+'" y="'+(o+y*u-u/2)+'" width="'+u+'" height="'+u+'" class="tile"/>').join('');
 const mark=axis?'<path class="axis" d="'+(axis==='x'?'M76 6V146':'M6 76H146')+'"/>':'';
 const positions=cells.length?'。中心からの座標（右と下が正）：'+cells.map(p=>p.join(',')).join('。'):'。記入用の空の方眼';
 return '<svg viewBox="0 0 152 152" role="img" aria-label="'+esc(label+positions)+'"><rect x="1" y="1" width="150" height="150" fill="white"/>'+grid+tiles+mark+'<circle cx="76" cy="76" r="3" class="origin"/><text x="80" y="88" class="origin-label">O</text></svg>';
}
function figure(cells,axis,label){return '<figure><figcaption>'+label+'</figcaption>'+board(cells,axis,label)+'</figure>';}
function exercise(q,answers){
 const axis=q.mixed||q.op==='mirror-x'?'x':q.op==='mirror-y'?'y':'';
 const target=transform(q.cells,q.op),op=OPERATIONS[q.op];
 const title=q.mixed?'どんな操作をしたかな？':op.label+'。うつるマスをぬろう。';
 const right=q.mixed||answers?target:[];
 const options=q.mixed?'<div class="choices">'+MIXED_OPTIONS.map((id,i)=>'<span'+(answers&&id===q.op?' class="correct"':'')+'>'+String.fromCharCode(65+i)+'　'+OPERATIONS[id].label+(answers&&id===q.op?'（正解）':'')+'</span>').join('')+'</div>':'';
 const explanation=answers?'<p class="reason"><strong>考え方：</strong>'+op.reason+'</p>':'<p class="writing">どこに注目したかな？　<span></span></p>';
 return '<section class="exercise" data-family-question="'+q.id+'"><h2><small>'+q.id+'</small> '+title+'</h2><div class="figures">'+figure(q.cells,axis,'もとの図')+figure(right,axis,q.mixed?'かわった図':answers?'答えの図':'じぶんの図')+'</div>'+options+explanation+'</section>';
}
export function worksheetPage(sheet,answers=false){
 return '<article class="page" data-family-sheet="'+sheet.id+'" data-family-side="'+(answers?'answers':'student')+'"><header class="page-head"><div class="eyebrow"><span>まなびたね｜カタチのほし</span><span>家庭学習 C / '+(answers?'解答・考え方':'児童用')+'</span></div><h1>'+sheet.title+'</h1><p>'+sheet.focus+'</p>'+(answers?'<p>答え合わせのときに、図と考え方を一緒に見ましょう。</p>':'<p class="name">日付：　　　　月　　　日　　名前：　　　　　　　　　</p>')+'</header><main>'+sheet.questions.map(q=>exercise(q,answers)).join('')+'</main><aside><strong>おうちで ためそう</strong><p>'+sheet.activity+'</p></aside><footer><span>家庭学習 C｜R01 v0.47</span><span>'+sheet.questions[0].id+'–'+sheet.questions[1].id+'</span></footer></article>';
}
