/** Stepped spatial hints use the same problem data and verified box geometry.
 * No WebGL, animation, storage, or changes to the original answer state.
 */
import { Vector3 } from 'three';
import { BOX_FACES, foldMatrices, oppositeFace, type BoxFace, type Hinge } from '../geometry/box';
import { countBlocks, type Block } from '../geometry/blocks';
import { blockFront, blockTotal, blockVisibleAbove, type Cell } from './r01-mini-quiz-extra';
import { NET_FACES, STRIP_FACES, NET_OPPOSITE } from './r01-mini-lab';
import type { Quiz,QuizTopic } from './r01-mini-quiz';

type Face = keyof typeof NET_OPPOSITE;
type Base = {label:string;explanation:string;final:boolean};
type V3 = readonly [number,number,number];
type HeightMap=readonly (readonly number[])[];
type NamedFace={name:Face;x:number;y:number};
export type NamedBoxFace=BoxFace&{name:Face;cell:Cell};
export type NetPose={name:Face;center:V3;normal:V3;corners:readonly V3[]};
export type NetHintFrame=Base&{kind:'net';amount:number;base:Face;opposite:Face;layout:readonly NamedFace[];poses:readonly NetPose[]};
export type BlockHintFrame=Base&{kind:'blocks';mode:'total'|'hidden'|'front';heights:HeightMap;layer:number;blocks:readonly Block[];layerCount:number;total:number;visible:number;projection:readonly Cell[]};
export type SpatialHintFrame=NetHintFrame|BlockHintFrame;
const hingeFor=(dx:number,dy:number):Hinge=>dx===1?'right':dx===-1?'left':dy===-1?'up':'down';
const clean=(n:number)=>Math.round(n*1e9)/1e9||0;
const vec=(v:Vector3):V3=>[clean(v.x),clean(v.y),clean(v.z)];
/** Root the exact authored net at the question's reference face. Screen y is down,
 * foldMatrices local y is up. Every non-root square has exactly one hinge.
 */
export function namedNet(layout:readonly NamedFace[],base:Face):NamedBoxFace[]{
 const root=layout.find(f=>f.name===base);
 if(!root)throw Error('missing base face');
 const result:NamedBoxFace[]=[{...BOX_FACES[0],name:root.name,cell:[root.x,root.y]}];
 const seen=new Set<Face>([base]);
 for(let i=0;i<result.length;i++){
  const current=result[i];
  for(const f of layout){
   const dx=f.x-current.cell[0],dy=f.y-current.cell[1];
   if(seen.has(f.name)||Math.abs(dx)+Math.abs(dy)!==1)continue;
   if(result.length>=6)throw Error('invalid net');
   result.push({...BOX_FACES[result.length],name:f.name,cell:[f.x,f.y],parent:current.id,hinge:hingeFor(dx,dy)});
   seen.add(f.name);
  }
 }
 if(result.length!==6)throw Error('disconnected net');
 return result;
}
const corners=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]] as const;
export function netPoses(faces:readonly NamedBoxFace[],amount:number):NetPose[]{
 const matrices=foldMatrices(amount,faces);
 return faces.map(f=>{
  const m=matrices.get(f.id)!;
  return {name:f.name,center:vec(new Vector3().applyMatrix4(m)),
   normal:vec(new Vector3(0,0,1).transformDirection(m)),
   corners:corners.map(([x,y])=>vec(new Vector3(x,y,0).applyMatrix4(m)))};
 });
}
export function blocksFromHeights(h:HeightMap,limit:number):Block[]{
 return h.flatMap((row,z)=>row.flatMap((n,x)=>Array.from({length:Math.min(n,limit)},(_,y)=>({x,y,z}))));
}
export function spatialHintFrames(topic:QuizTopic,q:Quiz,level:number):readonly SpatialHintFrame[]{
 const g=q.geometry;
 if(topic==='net'&&g.kind==='net'){
  const layout=g.layout==='cross'?NET_FACES:STRIP_FACES;
  const faces=namedNet(layout,g.base),oppositeId=oppositeFace(faces[0].id,faces);
  const opposite=faces.find(f=>f.id===oppositeId)!.name;
  return [0,.5,1].map((amount,i):NetHintFrame=>({
   kind:'net',amount,base:g.base,opposite,layout,poses:netPoses(faces,amount),final:i===2,
   label:['ひらいた はこ','へんで おる','はこに なった'][i],
   explanation:i===0?g.base+' の めんを そこに するよ。6つの めんの つながりを みよう。':
    i===1?'つながった へんを じくに、45°ずつ おった ところだよ。'+g.base+' の めんは うごかないね。':
    '90°ずつ おると はこに なるよ。'+g.base+' が そこ、'+opposite+' が ふた。2つの めんは むかいあうね。'
  }));
 }
 if(topic==='blocks'&&g.kind==='extra'&&g.sample.heights){
  const h=g.sample.heights,max=Math.max(...h.flat()),total=blockTotal(h),visible=blockVisibleAbove(h);
  const mode=level===0?'total':level===1?'hidden':'front';
  return Array.from({length:max+2},(_,i):BlockHintFrame=>{
   const layer=Math.min(i,max),blocks=blocksFromHeights(h,layer),layerCount=blocks.filter(b=>b.y===layer-1).length,final=i===max+1;
   const projection=blockFront(h);
   const explanation=final?
    mode==='total'?'したから 1だんずつ たすと、ぜんぶで '+total+'こ だね。':
    mode==='hidden'?'ぜんぶ '+total+'こから うえに みえる '+visible+'こを ひくと、かくれた つみきは '+(total-visible)+'こ。':
    'まえと おくが かさなって みえるよ。ひだり '+Math.max(...h.map(r=>r[0]))+'だん、みぎ '+Math.max(...h.map(r=>r[1]))+'だん。':
    i===0?'たかさ ちずの かずは、その ばしょに つみあげる かずだよ。':
    i+'だんめを のせたよ。この だんは '+layerCount+'こ。したから '+countBlocks(blocks)+'こ あるね。';
   return {kind:'blocks',mode,heights:h,layer,blocks,layerCount,total,visible,projection,final,
    label:final?(mode==='front'?'しょうめんの かたち':mode==='hidden'?'かくれた かず':'ぜんぶの かず'):i===0?'たかさ ちず':i+'だんめまで',explanation};
  });
 }
 return [];
}

const ink='#29496c',gold='#99651d',blue='#b8d4ec',paper='#fffdf8',sand='#efd5a7';
const esc=(v:string)=>v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const num=(n:number)=>Math.round(n*100)/100;
const text=(x:number,y:number,label:string,size=13)=>'<text x="'+num(x)+'" y="'+num(y)+'" text-anchor="middle" font-size="'+size+'" font-weight="700" fill="'+ink+'">'+esc(label)+'</text>';
const polygon=(points:readonly (readonly [number,number])[],fill:string,stroke=ink,w=1.5)=>
 '<polygon points="'+points.map(p=>p.map(num).join(',')).join(' ')+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linejoin="round"/>';
function cubeIso(b:Block,baseX:number,baseY:number,highlight:boolean){
 const {x,y,z}=b;
 const project=([a,c,d]:V3):[number,number]=>[baseX+(a-d)*25,baseY+(a+d)*13-c*28];
 const poly=(vs:readonly V3[],fill:string)=>polygon(vs.map(project),fill);
 const colors=highlight?['#f0d6a3','#d8b572','#bd9552']:['#d5e6f4','#a8c7e5','#7c9fc7'];
 return poly([[x,y+1,z],[x+1,y+1,z],[x+1,y+1,z+1],[x,y+1,z+1]],colors[0])+
  poly([[x,y,z+1],[x+1,y,z+1],[x+1,y+1,z+1],[x,y+1,z+1]],colors[1])+
  poly([[x+1,y,z],[x+1,y,z+1],[x+1,y+1,z+1],[x+1,y+1,z]],colors[2]);
}
function smallMap(h:HeightMap,caption:string,x=200,y=76){
 const u=42;
 let s=text(x+h[0].length*u/2,y-12,caption);
 for(let r=0;r<h.length;r++)for(let c=0;c<h[r].length;c++){
  const n=h[r][c],xx=x+c*u,yy=y+r*u;
  s+='<rect x="'+xx+'" y="'+yy+'" width="'+u+'" height="'+u+'" fill="'+(n?blue:paper)+'" stroke="'+ink+'" stroke-width="1.5"/>'+text(xx+u/2,yy+u*.65,String(n),17);
 }
 return s+text(x+h[0].length*u/2,y+h.length*u+17,'↑ まえ',12);
}
function frontMap(f:BlockHintFrame){
 const marks=new Set(f.projection.map(c=>c.join(',')));
 let s=text(242,63,'しょうめん');
 for(let r=0;r<4;r++)for(let x=0;x<2;x++){
  const active=marks.has(x+','+r);
  s+='<rect x="'+(208+x*34)+'" y="'+(76+r*28)+'" width="34" height="28" fill="'+(active?blue:paper)+'" stroke="'+ink+'" stroke-width="1.3"/>';
 }
 return s+text(242,205,'ひだり・みぎ',12);
}
function renderBlocks(f:BlockHintFrame){
 const project=([x,z]:Cell):[number,number]=>[94+(x-z)*25,158+(x+z)*13];
 let s=text(92,20,'つみきの ず');
 for(let z=0;z<f.heights.length;z++)for(let x=0;x<f.heights[z].length;x++){
  s+=polygon(([[x,z],[x+1,z],[x+1,z+1],[x,z+1]] as Cell[]).map(project),'#e8eef4','#8da6ba',1);
 }
 s+=f.blocks.slice().sort((a,b)=>(a.x+a.z+a.y*26/28)-(b.x+b.z+b.y*26/28)).map(b=>cubeIso(b,94,158,!f.final&&b.y===f.layer-1)).join('');
 s+=text(94,228,f.layer===0?'これから つむ':countBlocks(f.blocks)+'こ',16);
 if(!f.final){
  if(f.layer===0)s+=smallMap(f.heights,'たかさ ちず');
  else s+=smallMap(f.heights.map(r=>r.map(n=>n>=f.layer?1:0)),f.layer+'だんめ');
  s+=text(242,228,f.layer===0?'もとの かず':f.layerCount+'こ',14);
 }else if(f.mode==='front')s+=frontMap(f);
 else if(f.mode==='hidden'){
  s+=smallMap(f.heights.map(r=>r.map(n=>Math.max(0,n-1))),'かくれた かず');
  s+=text(242,228,(f.total-f.visible)+'こ',16);
 }else{
  s+=smallMap(f.heights,'たかさ ちず');
  s+=text(242,228,'ぜんぶ '+f.total+'こ',14);
 }
 return s;
}
const dot=(a:V3,b:V3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// Exact orthonormal projection basis, camera above the fixed base.
const rise=.72,horizontal=Math.sqrt(1-rise*rise);
const camera:V3=[.8*horizontal,-.6*horizontal,rise];
const right:V3=[.6,.8,0],up:V3=[-.8*rise,.6*rise,horizontal];
function renderNet(f:NetHintFrame){
 if(f.amount===0){
  const xs=f.layout.map(p=>p.x),ys=f.layout.map(p=>p.y),u=43;
  const x0=160-(Math.max(...xs)+1)*u/2,y0=118-(Math.max(...ys)+1)*u/2;
  return text(160,18,'てんかいず')+f.layout.map(c=>
   '<rect x="'+(x0+c.x*u)+'" y="'+(y0+c.y*u)+'" width="'+u+'" height="'+u+'" fill="'+(c.name===f.base?sand:blue)+'" stroke="'+ink+'" stroke-width="'+(c.name===f.base?3:1.5)+'"/>'+text(x0+(c.x+.5)*u,y0+(c.y+.58)*u,c.name,17)
  ).join('')+text(160,237,'きじゅん：'+f.base);
 }
 // Orthographic projection from a fixed direction, auto-fit each pose. At
 // 90 degrees use outward visible surfaces only; the separate side section
 // shows the hidden base and top together without making them falsely adjacent.
 const project=(p:V3):[number,number]=>[dot(p,right),-dot(p,up)];
 const ps=f.poses.flatMap(p=>p.corners.map(project));
 const minX=Math.min(...ps.map(p=>p[0])),maxX=Math.max(...ps.map(p=>p[0]));
 const minY=Math.min(...ps.map(p=>p[1])),maxY=Math.max(...ps.map(p=>p[1]));
 const cx=f.final?104:160,cy=126,scale=Math.min(f.final?166/(maxX-minX):252/(maxX-minX),176/(maxY-minY));
 const view=(p:V3):[number,number]=>{const [x,y]=project(p);return [cx+(x-(minX+maxX)/2)*scale,cy+(y-(minY+maxY)/2)*scale];};
 let s=text(cx,20,f.final?'90° おった はこ':'45° おった ところ');
 const faces=f.poses.filter(p=>!f.final||dot(p.normal,camera)<-.001).slice().sort((a,b)=>dot(a.center,camera)-dot(b.center,camera));
 for(const p of faces){
  const fill=p.name===f.base||f.final&&p.name===f.opposite?sand:blue;
  s+=polygon(p.corners.map(view),fill,ink,p.name===f.base||f.final&&p.name===f.opposite?2.8:1.5);
  const [x,y]=view(p.center);s+=text(x,y+4,p.name,15);
 }
 if(f.final){
  s+=text(243,64,'よこからの だんめん');
  s+='<rect x="211" y="84" width="64" height="64" fill="#e6eff7" stroke="'+ink+'" stroke-width="1.5"/>'+
   '<path d="M211 84H275M211 148H275" stroke="'+gold+'" stroke-width="4"/>'+
   text(243,78,f.opposite+'（ふた）',13)+text(243,166,f.base+'（そこ）',13);
  s+=text(243,204,'むかいあう 2めん',12);
 }
 return s+text(160,240,'きじゅん：'+f.base);
}
export function spatialHintInner(f:SpatialHintFrame):string{
 return f.kind==='blocks'?renderBlocks(f):renderNet(f);
}
export function spatialHintDescription(f:SpatialHintFrame):string{
 if(f.kind==='net')return ' 基準面 '+f.base+'。'+(f.final?'向かい合う面 '+f.opposite+'。':'折り角 '+f.amount*90+'度。');
 return ' 高さ地図 '+f.heights.map(r=>r.join('、')).join('／')+'。表示中の積み木 '+countBlocks(f.blocks)+'個。'+(f.final&&f.mode==='front'?'正面の左・右の高さ '+[0,1].map(x=>f.projection.filter(p=>p[0]===x).length).join('、')+'段。':'');
}
export function spatialHintAttrs(f:SpatialHintFrame):string{
 return f.kind==='net'?' data-hint-fold-angle="'+f.amount*90+'"': ' data-hint-layer="'+f.layer+'" data-hint-blocks="'+countBlocks(f.blocks)+'"';
}
