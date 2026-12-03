export type Point = { x: number; y: number };
export type Mark = Point & { id: string; label: string; given: boolean };
type Straight = { a: string; b: string; ray?: boolean };
type Circle = { center: string; radius: number };
export type Action = { kind:'arc'; center:string; radius:number } | { kind:'pin'; id:string } | { kind:'line'; a:string; b:string };
export type Problem = { id:string; seed:number; points:Mark[]; guides:Straight[]; circle?:Circle; widths:number[]; unit:number };
export type Drawing = { points:Mark[]; pins:Set<string>; arcs:Circle[]; lines:Straight[] };
const EPS=1e-7;
const sub=(a:Point,b:Point):Point=>({x:a.x-b.x,y:a.y-b.y});
const add=(a:Point,b:Point,k=1):Point=>({x:a.x+k*b.x,y:a.y+k*b.y});
const dot=(a:Point,b:Point)=>a.x*b.x+a.y*b.y;
const cross=(a:Point,b:Point)=>a.x*b.y-a.y*b.x;
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const vector=(a:Point,b:Point)=>{const d=sub(b,a),n=Math.hypot(d.x,d.y);return {x:d.x/n,y:d.y/n};};
const normal=(p:Point)=>({x:-p.y,y:p.x});
const middle=(a:Point,b:Point)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
export const TASK_IDS=['jr-bisector','jr-bisect-angle','jr-perpendicular','jr-tangent'];
export function setup(id:string,raw:number):Problem {
  if(!TASK_IDS.includes(id))throw Error('Unknown construction');
  const seed=((Math.trunc(Number.isFinite(raw)?raw:0)%8)+8)%8, unit=0.9+0.07*(seed%4);
  const angle=[0,12,-18,23,176,155,190,164][seed]*Math.PI/180;
  const p=(id:string,x:number,y:number):Mark=>({id,label:id,given:true,x:unit*(x*Math.cos(angle)-y*Math.sin(angle)),y:unit*(x*Math.sin(angle)+y*Math.cos(angle))});
  const opening=(52+8*(seed%4))*Math.PI/180;
  const problem:Problem={id,seed,points:[],guides:[],widths:[1,1.4,1.7].map(r=>r*unit),unit};
  if(id==='jr-bisector'){problem.points=[p('A',-1,0),p('B',1,0)];problem.guides=[{a:'A',b:'B'}];}
  if(id==='jr-bisect-angle'){problem.points=[p('O',0,0),p('A',2,0),p('B',2*Math.cos(opening),2*Math.sin(opening))];problem.guides=[{a:'O',b:'A',ray:true},{a:'O',b:'B',ray:true}];}
  if(id==='jr-perpendicular'){problem.points=[p('A',-2,0),p('B',2,0),p('P',.25+.06*(seed%3),1)];problem.guides=[{a:'A',b:'B'}];}
  if(id==='jr-tangent'){problem.points=[p('O',-.8,0),p('T',.8,0)];problem.guides=[{a:'O',b:'T'}];problem.circle={center:'O',radius:1.6*unit};}
  return problem;
}

export function circleCircle(c:Point,r:number,d:Point,s:number):Point[] {
  const h=distance(c,d);
  if(h<EPS||h>r+s+EPS||h<Math.abs(r-s)-EPS)return [];
  const u=vector(c,d),along=(r*r-s*s+h*h)/(2*h),perp=Math.sqrt(Math.max(0,r*r-along*along));
  const mid=add(c,u,along);
  return perp<EPS?[mid]:[add(mid,normal(u),perp),add(mid,normal(u),-perp)];
}
export function lineCircle(a:Point,b:Point,c:Point,r:number,ray=false):Point[] {
  if(distance(a,b)<EPS)return [];
  const u=vector(a,b), t=dot(sub(c,a),u),foot=add(a,u,t),h=distance(c,foot);
  if(h>r+EPS)return [];
  const d=Math.sqrt(Math.max(0,r*r-h*h));
  return (d<EPS?[t]:[t-d,t+d]).filter(k=>!ray||k>=-EPS).map(k=>add(a,u,k));
}
const labels='EFGHIJKLMNQRSUVWXYZ'.split('');
export function drawing(problem:Problem,actions:readonly Action[]):Drawing {
  const result:Drawing={points:problem.points.map(p=>({...p})),pins:new Set(),arcs:[],lines:[]};
  const named=(id:string)=>result.points.find(p=>p.id===id);
  const available=(id:string)=>named(id)?.given||result.pins.has(id);
  const insert=(v:Point)=>{
    if(result.points.some(p=>distance(p,v)<EPS)||Math.abs(v.x)>3.85||Math.abs(v.y)>3.15)return;
    const n=result.points.length-problem.points.length;
    const label=labels[n]??'X'+(n+1);
    // Relative to the problem's geometry, a point shared by different curves keeps its identity.
    result.points.push({...v,id:'P'+Math.round(v.x*1e6)+'_'+Math.round(v.y*1e6),label,given:false});
  };
  for(const action of actions){
    if(action.kind==='pin'){if(named(action.id)&&!named(action.id)!.given)result.pins.add(action.id);continue;}
    if(action.kind==='line'){
      if(!available(action.a)||!available(action.b)||action.a===action.b)continue;
      if(result.lines.some(l=>(l.a===action.a&&l.b===action.b)||(l.a===action.b&&l.b===action.a)))continue;
      const a=named(action.a)!,b=named(action.b)!;
      for(const arc of [...(problem.circle?[problem.circle]:[]),...result.arcs])lineCircle(a,b,named(arc.center)!,arc.radius).forEach(insert);
      result.lines.push({a:action.a,b:action.b});continue;
    }
    if(!available(action.center)||!problem.widths.some(r=>Math.abs(r-action.radius)<EPS))continue;
    if(result.arcs.some(c=>c.center===action.center&&Math.abs(c.radius-action.radius)<EPS))continue;
    const c=named(action.center)!;
    for(const l of [...problem.guides,...result.lines]){
      const a=named(l.a)!,b=named(l.b)!;
      const onInputSegment=problem.id==='jr-bisector'&&problem.guides.includes(l);
      for(const v of lineCircle(a,b,c,action.radius,l.ray)){
        if(!onInputSegment||dot(sub(v,a),sub(v,b))<=EPS)insert(v);
      }
    }
    for(const arc of [...(problem.circle?[problem.circle]:[]),...result.arcs])circleCircle(named(arc.center)!,arc.radius,c,action.radius).forEach(insert);
    result.arcs.push({center:action.center,radius:action.radius});
  }
  return result;
}
export function isSolution(problem:Problem,g:Drawing,l:Straight):boolean {
  const p=(id:string)=>g.points.find(p=>p.id===id)!;
  if(!g.arcs.length||(!g.pins.has(l.a)&&!g.pins.has(l.b))||!p(l.a)||!p(l.b))return false;
  const start=p(l.a),end=p(l.b),u=vector(start,end);
  const through=(point:Point)=>Math.abs(cross(u,sub(point,start)))<EPS;
  if(problem.id==='jr-bisect-angle'){
    const o=p('O'),a=vector(o,p('A')),b=vector(o,p('B')),bis=add(a,b);
    return through(o)&&Math.abs(cross(u,bis))<EPS&&[start,end].some(v=>dot(sub(v,o),bis)>EPS);
  }
  const o=problem.id==='jr-tangent'?p('O'):p('A'),t=problem.id==='jr-tangent'?p('T'):p('B');
  const required=problem.id==='jr-bisector'?middle(o,t):problem.id==='jr-perpendicular'?p('P'):t;
  return through(required)&&Math.abs(dot(u,vector(o,t)))<EPS;
}
export function reference(problem:Problem,which=1):Action[] {
  const actions:Action[]=[];
  const geo=()=>drawing(problem,actions);
  const mark=(id:string)=>geo().points.find(p=>p.id===id)!;
  const arc=(id:string,r:number)=>actions.push({kind:'arc',center:id,radius:r});
  const pin=(point:Point)=>{
    const nearest=geo().points.find(p=>distance(point,p)<EPS);
    if(!nearest)throw Error('Construction intersection missing: '+problem.id);
    if(!nearest.given&&!geo().pins.has(nearest.id))actions.push({kind:'pin',id:nearest.id});
    return nearest.id;
  };
  const line=(a:string,b:string)=>actions.push({kind:'line',a,b});
  const r=problem.widths[which],small=problem.widths[0];
  if(problem.id==='jr-bisector'){
    arc('A',r);arc('B',r);
    const x=circleCircle(mark('A'),r,mark('B'),r);
    line(pin(x[0]),pin(x[1]));
  }else if(problem.id==='jr-bisect-angle'){
    arc('O',small);
    const [first,second]=['A','B'].map(v=>pin(lineCircle(mark('O'),mark(v),mark('O'),small,true)[0]));
    arc(first,r);arc(second,r);
    const forward=add(vector(mark('O'),mark('A')),vector(mark('O'),mark('B')));
    const [target]=circleCircle(mark(first),r,mark(second),r).sort((x,y)=>dot(sub(y,x),forward));
    line('O',pin(target));
  }else{
    const external=problem.id==='jr-perpendicular',center=external?'P':'T',origin=external?'A':'O',end=external?'B':'T';
    const initial=external?problem.widths[1]:small;
    arc(center,initial);
    const [first,second]=lineCircle(mark(origin),mark(end),mark(center),initial).map(pin);
    arc(first,r);arc(second,r);
    const intersections=circleCircle(mark(first),r,mark(second),r);
    const [other]=intersections.sort((a,b)=>distance(b,mark(center))-distance(a,mark(center)));
    line(center,pin(other));
  }
  return actions;
}
