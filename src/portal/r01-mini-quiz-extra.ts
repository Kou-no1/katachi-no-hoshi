/** Exact lattice-based mini quizzes. All positions use 0-based x/y on a 4×4 board. */
export const EXTRA_TOPICS=['lines','compose','fold','blocks'] as const;
export type ExtraTopic=typeof EXTRA_TOPICS[number];
export type Cell=readonly [number,number];
type Edge=readonly [Cell,Cell];
type Picture={cells?:readonly Cell[];dots?:readonly Cell[];edges?:readonly Edge[];outline?:readonly Cell[];folds?:readonly ('x'|'y')[];heights?:readonly (readonly number[])[]};
type Option={label:string;picture?:Picture;value:string};
export type ExtraGeometry={kind:'extra';description:string;sample:Picture;options:readonly Option[]};
type ExtraQuestion={title:string;prompt:string;hint:string;reason:string;geometry:ExtraGeometry;choices:readonly {id:string;label:string}[];correct:string};
const keys=['A','B','C'] as const;
const key=(p:Cell)=>p.join(',');
export const cellKey=(cells:readonly Cell[])=>cells.map(key).sort().join(';');
const edgeKey=(edges:readonly Edge[])=>edges.map(e=>e.map(key).sort().join('-')).sort().join(';');
export function patternKey(p:Picture){return cellKey(p.dots??[])+'|'+edgeKey(p.edges??[]);}
export function missingCells(target:readonly Cell[],filled:readonly Cell[]):Cell[]{
 const set=new Set(filled.map(key));return target.filter(p=>!set.has(key(p)));
}
/** A half-fold of a 4×4 paper maps a cell center at i to 3−i on unfolding. */
export function unfoldedHoles(point:Cell,folds:readonly ('x'|'y')[]):Cell[]{
 let cells:Cell[]=[point];
 for(const axis of [...folds].reverse()){
  const next=[...cells,...cells.map(([x,y]):Cell=>axis==='x'?[3-x,y]:[x,3-y])];
  cells=[...new Map(next.map(p=>[key(p),p])).values()];
 }
 return cells;
}
export function blockTotal(h:readonly (readonly number[])[]):number{return h.flat().reduce((a,b)=>a+b,0);}
export function blockVisibleAbove(h:readonly (readonly number[])[]):number{return h.flat().filter(v=>v>0).length;}
export function blockFront(h:readonly (readonly number[])[]):Cell[]{
 const width=h[0].length;
 return Array.from({length:width},(_,x)=>Math.max(...h.map(r=>r[x]))).flatMap((n,x)=>Array.from({length:n},(_,z):Cell=>[x,3-z]));
}
const pos=([x,y]:Cell)=>'ひだりから'+(x+1)+'、うえから'+(y+1);
function pictureLabel(p:Picture){
 if(p.cells)return p.cells.length+'マス：'+p.cells.map(pos).join('／');
 const dots=p.dots??[],edges=p.edges??[];
 return dots.length+'つの てん'+(dots.length?'：'+dots.map(pos).join('／'):'')+(edges.length?'。せん：'+edges.map(e=>e.map(pos).join('と')).join('／'):'');
}
function make(title:string,prompt:string,hint:string,reason:string,description:string,sample:Picture,options:readonly Option[],answer:string):ExtraQuestion{
 const correct=options.filter(o=>o.value===answer);
 if(options.length!==3||new Set(options.map(o=>o.value)).size!==3||correct.length!==1)throw Error('invalid extra quiz choices: '+title);
 return {title,prompt,hint,reason,geometry:{kind:'extra',description,sample,options},choices:options.map((o,i)=>({id:keys[i],label:o.label})),correct:keys[options.indexOf(correct[0])]};
}
function copy(title:string,sample:Picture,options:readonly Picture[],reason:string){
 return make(title,'みほんと おなじ ずは どれかな？','てんの ばしょと、どの てんを せんで むすんでいるかを ひとつずつ みよう。',reason,'見本。'+pictureLabel(sample),sample,options.map(p=>({label:pictureLabel(p),picture:p,value:patternKey(p)})),patternKey(sample));
}
function compose(title:string,target:readonly Cell[],filled:readonly Cell[],options:readonly (readonly Cell[])[],reason:string){
 const missing=missingCells(target,filled);
 return make(title,'わくの あいている ところを うめる かたちは？（むきは かえないよ）','わくと、すでに ある マスを みくらべよう。あいている マスの ばしょと かずを たしかめよう。',reason,'完成させる枠：'+pictureLabel({cells:target})+'。すでにあるピース：'+pictureLabel({cells:filled}),{outline:target,cells:filled},options.map(cells=>({label:pictureLabel({cells}),picture:{cells},value:cellKey(cells)})),cellKey(missing));
}
function fold(title:string,p:Cell,folds:readonly ('x'|'y')[],options:readonly (readonly Cell[])[],reason:string){
 const kept:Cell[]=[];
 for(let y=0;y<4;y++)for(let x=0;x<4;x++)if((!folds.includes('x')||x>=2)&&(!folds.includes('y')||y>=2))kept.push([x,y]);
 return make(title,'おった かみの あなは、ぜんぶ ひらくと どこに できる？','おりめを はさんで、おなじ きょりの ところへ あなを うつそう。2かい おったら、ぎゃくの じゅんに ひらこう。',reason,'4×4の紙。'+(folds.includes('x')?'左半分を右へ折る。':'')+(folds.includes('y')?'上半分を下へ折る。':'')+'折った紙に穴が1つ。'+pos(p)+'。',{cells:kept,dots:[p],folds},options.map(dots=>({label:pictureLabel({dots}),picture:{dots},value:cellKey(dots)})),cellKey(unfoldedHoles(p,folds)));
}
function blocksCount(title:string,h:readonly (readonly number[])[],hidden:boolean,values:readonly number[],reason:string){
 return make(title,hidden?'うえから みえない つみきは いくつ？':'つみきは ぜんぶで いくつ？',hidden?'つみきが ある ばしょでは、いちばん うえの 1こだけが みえるよ。':'それぞれの ばしょの たかさを たしてみよう。',reason,'積み木の高さ地図。'+h.map((r,i)=>(i+1)+'行目 '+r.join('、')).join('。'),{heights:h},values.map(v=>({label:v+'こ',value:String(v)})),String(hidden?blockTotal(h)-blockVisibleAbove(h):blockTotal(h)));
}
function blocksView(h:readonly (readonly number[])[],options:readonly (readonly Cell[])[]){
 return make('しょうめんから みる','したの「まえ」から みえる かたちは どれ？','おなじ たての れつでは、いちばん たかい つみきまでが みえるよ。','ひだりは '+Math.max(...h.map(r=>r[0]))+'だん、みぎは '+Math.max(...h.map(r=>r[1]))+'だん。まえと おくを かさねて みよう。','高さ地図。奥の列 '+h[0].join('、')+'。手前の列 '+h[1].join('、')+'。手前から見る。',{heights:h},options.map(cells=>({label:'ひだり・みぎの だん：'+[0,1].map(x=>cells.filter(p=>p[0]===x).length).join('、'),picture:{cells},value:cellKey(cells)})),cellKey(blockFront(h)));
}
const p0:Cell=[0,0],p1:Cell=[3,0],p2:Cell=[0,3],p3:Cell=[3,3];
const tri:Picture={dots:[p0,p1,p2],edges:[[p0,p1],[p1,p2],[p2,p0]]};
const bent:Picture={dots:[p0,p1,p2,p3],edges:[[p0,p1],[p1,p3],[p3,p2]]};
const square:Cell[]=[[0,0],[1,0],[0,1],[1,1]];
const rect:Cell[]=[[0,0],[1,0],[2,0],[0,1],[1,1],[2,1]];
const lshape:Cell[]=[[0,0],[0,1],[0,2],[1,2],[2,2]];
export const extraBank:Record<ExtraTopic,readonly ExtraQuestion[]>={
 lines:[
  copy('てんの ばしょ',{dots:[[1,2]]},[{dots:[[2,1]]},{dots:[[1,2]]},{dots:[[1,1]]}],'ひだりから 2ばんめ、うえから 3ばんめの てんだね。'),
  copy('3つの てんを むすぶ',tri,[{dots:tri.dots,edges:[[p0,p1],[p0,p2]]},{dots:tri.dots,edges:[[p0,p1],[p1,p2]]},tri],'3つの てんが すべて せんで つながっているね。'),
  copy('つなぎかたを くらべる',bent,[bent,{dots:bent.dots,edges:[[p0,p2],[p2,p3],[p3,p1]]},{dots:bent.dots,edges:[[p0,p3],[p3,p1],[p1,p2]]}],'うえ、みぎ、したの 3本の せんが おなじ つなぎかただね。'),
 ],
 compose:[
  compose('1マスを うめる',square,[[0,0],[1,0],[0,1]],[[[1,0]],[[1,1]],[[0,1]]],'みぎしたの 1マスを うめると 2×2の しかくに なる。'),
  compose('2マスを あわせる',rect,[[0,0],[1,0],[2,0],[0,1]],[[[1,1],[2,1]],[[1,0],[2,0]],[[2,0],[2,1]]],'したの れつの みぎ2マスを うめよう。'),
  compose('Lじの かたち',lshape,[[0,0],[0,1]],[[[0,0],[0,1],[0,2]],[[1,0],[1,1],[1,2]],[[0,2],[1,2],[2,2]]],'したの よこ3マスが あいている。うめると Lじに なる。'),
 ],
 fold:[
  fold('たてに 1かい',[2,1],['x'],[[[2,1],[1,1]],[[2,1],[2,2]],[[2,1],[0,1]]],'たての おりめの りょうがわ、おなじ たかさに 1つずつ あなが できる。'),
  fold('よこに 1かい',[0,3],['y'],[[[0,3],[3,3]],[[0,3],[0,0]],[[0,3],[0,1]]],'よこの おりめから 1.5マスずつ はなれた うえと したの ばしょに できる。'),
  fold('たて・よこ 2かい',[3,2],['x','y'],[[[3,2],[0,2]],[[3,2],[0,2],[3,1]],[[3,2],[3,1],[0,2],[0,1]]],'よこ、たての じゅんに ひらくと、あなが 2つ、4つに なる。'),
 ],
 blocks:[
  blocksCount('ぜんぶの かず',[[1,2],[0,3]],false,[5,6,4],'1＋2＋3＝6こ。'),
  blocksCount('かくれた つみき',[[2,1],[3,0]],true,[6,2,3],'ぜんぶで6こ。うえから みえる3こを ひくと、3こ。'),
  blocksView([[2,3],[1,1]],[[[0,3],[0,2],[1,3],[1,2],[1,1]],[[0,3],[1,3]],[[0,3],[0,2],[0,1],[1,3],[1,2]]]),
 ],
};
/** Rotate complete lattice examples, then rederive the correct option from geometry. */
function rotatePicture(p:Picture,turns:number):Picture{
 const spin=(c:Cell):Cell=>{
  let r:Cell=c;
  for(let i=0;i<turns;i++)r=[3-r[1],r[0]];
  return r;
 };
 return {dots:p.dots?.map(spin),edges:p.edges?.map(([a,b]):Edge=>[spin(a),spin(b)]),
  cells:p.cells?.map(spin),outline:p.outline?.map(spin)};
}
const orderFor=(n:number)=>n===1?[2,0,1]:[1,2,0];
function alternateCopy(q:ExtraQuestion,n:number){
 const sample=rotatePicture(q.geometry.sample,n);
 const options=orderFor(n).map(i=>rotatePicture(q.geometry.options[i].picture!,n));
 const reason='みほんと おなじ てんは '+(sample.dots??[]).map(pos).join('、')+'。'+(sample.edges?.length?'むすんだ '+sample.edges.length+'本の せんの つなぎかたも おなじだね。':'ばしょが ぴったり おなじだね。');
 return copy(q.title,sample,options,reason);
}
function alternateCompose(q:ExtraQuestion,n:number){
 const sample=rotatePicture(q.geometry.sample,n);
 const options=orderFor(n).map(i=>rotatePicture(q.geometry.options[i].picture!,n).cells!);
 const missing=missingCells(sample.outline!,sample.cells!);
 return compose(q.title,sample.outline!,sample.cells!,options,'あいている '+missing.length+'マスは '+missing.map(pos).join('、')+'。そこを うめると ぴったりだね。');
}
function alternateFold(title:string,p:Cell,folds:readonly ('x'|'y')[],wrongA:readonly Cell[],wrongB:readonly Cell[],n:number){
 const correct=unfoldedHoles(p,folds);
 const options=n===1?[wrongA,correct,wrongB]:[wrongB,wrongA,correct];
 return fold(title,p,folds,options,folds.length===2?'よこ、たての じゅんに ひらくと、4つの あなが できるよ。':'おりめから おなじ きょりの はんたいがわにも あなが できるよ。');
}
function alternateCount(h:readonly (readonly number[])[],hidden:boolean,n:number){
 const total=blockTotal(h),visible=blockVisibleAbove(h),answer=hidden?total-visible:total;
 const values=n===1?[answer+1,answer,answer-1]:[answer,answer+2,answer+1];
 const reason=hidden?'ぜんぶで '+total+'こ。うえから みえる '+visible+'こを ひくと、'+answer+'こ。':h.flat().join('＋')+'＝'+total+'こ。';
 return blocksCount(hidden?'かくれた つみき':'ぜんぶの かず',h,hidden,values,reason);
}
function projectionCells(heights:readonly number[]):Cell[]{
 return heights.flatMap((n,x)=>Array.from({length:n},(_,z):Cell=>[x,3-z]));
}
function alternateView(h:readonly (readonly number[])[],wrongA:readonly number[],wrongB:readonly number[],n:number){
 const correct=blockFront(h);
 const options=n===1?[projectionCells(wrongA),correct,projectionCells(wrongB)]:[projectionCells(wrongB),projectionCells(wrongA),correct];
 return blocksView(h,options);
}
export const extraAlternatives:readonly [Record<ExtraTopic,readonly ExtraQuestion[]>,Record<ExtraTopic,readonly ExtraQuestion[]>]=[
 {
  lines:extraBank.lines.map(q=>alternateCopy(q,1)),compose:extraBank.compose.map(q=>alternateCompose(q,1)),
  fold:[
   alternateFold('たてに 1かい',[3,0],['x'],[[3,0],[3,3]],[[3,0],[1,0]],1),
   alternateFold('よこに 1かい',[3,2],['y'],[[3,2],[0,2]],[[3,2],[3,0]],1),
   alternateFold('たて・よこ 2かい',[2,2],['x','y'],[[2,2],[0,2],[2,0],[0,0]],[[2,2],[3,2],[2,3],[3,3]],1),
  ],
  blocks:[alternateCount([[3,1],[2,2]],false,1),alternateCount([[1,3],[2,1]],true,1),alternateView([[1,2],[3,1]],[2,3],[1,1],1)],
 },
 {
  lines:extraBank.lines.map(q=>alternateCopy(q,2)),compose:extraBank.compose.map(q=>alternateCompose(q,2)),
  fold:[
   alternateFold('たてに 1かい',[2,3],['x'],[[2,3],[2,0]],[[2,3],[0,3]],2),
   alternateFold('よこに 1かい',[1,3],['y'],[[1,3],[2,3]],[[1,3],[1,1]],2),
   alternateFold('たて・よこ 2かい',[3,3],['x','y'],[[3,3],[1,3],[3,1],[1,1]],[[3,3],[2,3],[3,2],[2,2]],2),
  ],
  blocks:[alternateCount([[0,3],[1,1]],false,2),alternateCount([[3,0],[3,2]],true,2),alternateView([[1,1],[2,0]],[1,1],[3,2],2)],
 },
];
const esc=(v:string)=>v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const ink='#29496c',blue='#b8d4ec',gold='#efd5a7',paper='#fffdf8';
const txt=(x:number,y:number,t:string,size=13)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="700" text-anchor="middle" fill="'+ink+'">'+esc(t)+'</text>';
function plot(p:Picture,x:number,y:number,size:number){
 const u=size/4, center=(c:Cell)=>[x+(c[0]+.5)*u,y+(c[1]+.5)*u];
 let s='<rect x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'" fill="white" stroke="'+ink+'" stroke-width="1.2"/>';
 const cell=(c:Cell,color:string,stroke=ink,dashed=false)=>'<rect x="'+(x+c[0]*u)+'" y="'+(y+c[1]*u)+'" width="'+u+'" height="'+u+'" fill="'+color+'" stroke="'+stroke+'" stroke-width="1.4" '+(dashed?'stroke-dasharray="3 2"':'')+'/>';
 for(let i=1;i<4;i++)s+='<path d="M'+(x+i*u)+' '+y+'v'+size+' M'+x+' '+(y+i*u)+'h'+size+'" stroke="#d2dce5" stroke-width=".8"/>';
 for(const c of p.outline??[])s+=cell(c,'#f7e8cc','#99651d',true);
 for(const c of p.cells??[])s+=cell(c,blue);
 for(const a of p.folds??[])s+='<path d="'+(a==='x'?'M'+(x+size/2)+' '+y+'v'+size:'M'+x+' '+(y+size/2)+'h'+size)+'" stroke="#99651d" stroke-width="2" stroke-dasharray="4 2"/>';
 for(const [a,b] of p.edges??[]){const [ax,ay]=center(a),[bx,by]=center(b);s+='<path d="M'+ax+' '+ay+'L'+bx+' '+by+'" stroke="'+ink+'" stroke-width="2.5" fill="none"/>';}
 for(const c of p.dots??[]){const [cx,cy]=center(c);s+='<circle cx="'+cx+'" cy="'+cy+'" r="'+Math.max(2.5,u*.16)+'" fill="'+ink+'"/>';}
 return s;
}
function heightMap(h:readonly (readonly number[])[],x:number,y:number,size:number){
 let s='';const u=size/Math.max(h.length,h[0].length);
 for(let r=0;r<h.length;r++)for(let c=0;c<h[r].length;c++){
  const n=h[r][c],xx=x+c*u,yy=y+r*u;
  s+='<rect x="'+xx+'" y="'+yy+'" width="'+u+'" height="'+u+'" fill="'+(n?blue:'white')+'" stroke="'+ink+'" stroke-width="1.5"/>'+txt(xx+u/2,yy+u*.63,String(n),20);
 }
 return s+txt(x+h[0].length*u/2,y+h.length*u+16,'↑ まえ',13);
}
export function extraFigure(q:ExtraQuestion,selected:string|null,solved:boolean):string{
 const g=q.geometry;
 let art=txt(160,15,g.sample.heights?'たかさ ちず':'みほん');
 art+=g.sample.heights?heightMap(g.sample.heights,112,23,96):plot(g.sample,112,22,96);
 for(let i=0;i<3;i++){
  const o=g.options[i],x=12+i*102,active=keys[i]===selected,answer=solved&&keys[i]===q.correct;
  art+='<rect x="'+x+'" y="145" width="92" height="102" rx="9" fill="'+(answer?gold:paper)+'" stroke="'+ink+'" stroke-width="'+(active||answer?3:1.3)+'" '+(active&&!answer?'stroke-dasharray="5 3"':'')+'/>'+txt(x+46,159,keys[i]);
  art+=o.picture?plot(o.picture,x+9,165,74):txt(x+46,208,o.label,20);
 }
 const desc=g.description+'。選択肢：'+q.choices.map(c=>c.id+' '+c.label).join('。')+'。'+(solved?' 正解は'+q.correct+'。':'');
 return '<svg class="r01-mini-figure" viewBox="0 0 320 254" role="img" aria-label="'+esc(desc)+'" focusable="false"><rect x="1" y="1" width="318" height="252" rx="12" fill="'+paper+'" stroke="#cfdae4"/>'+art+'</svg>';
}
