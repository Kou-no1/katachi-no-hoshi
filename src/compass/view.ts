import {distance,type Drawing,type Mark,type Point,type Problem} from './model';
const num=(x:number)=>Number(x.toFixed(5));
function line(a:Point,b:Point,cls:string) {
  return '<line class="'+cls+'" x1="'+num(a.x)+'" y1="'+num(-a.y)+'" x2="'+num(b.x)+'" y2="'+num(-b.y)+'"/>';
}
function extension(a:Point,b:Point,ray:boolean,cls:string) {
  const d=distance(a,b),x=(b.x-a.x)/d*14,y=(b.y-a.y)/d*14;
  return line(ray?a:{x:a.x-x,y:a.y-y},{x:a.x+x,y:a.y+y},cls);
}
export function figure(problem:Problem,g:Drawing,selected:string[],interactive:boolean,withWork=true) {
  const p=(id:string)=>g.points.find(v=>v.id===id)!;
  const svg:string[]=[];
  for(const guide of problem.guides){
    const a=p(guide.a),b=p(guide.b);
    if(problem.id!=='jr-bisector')svg.push(extension(a,b,guide.ray===true,'cm-guide-extension'));
    svg.push(line(a,b,'cm-given-edge'));
  }
  if(problem.circle){const o=p(problem.circle.center);svg.push('<circle class="cm-given-edge" cx="'+num(o.x)+'" cy="'+num(-o.y)+'" r="'+num(problem.circle.radius)+'"/>');}
  const hidden=withWork?[]:g.points.filter(point=>!point.given&&!g.pins.has(point.id)).map(v=>v.id);
  if(withWork)for(const arc of g.arcs){const o=p(arc.center);svg.push('<circle class="cm-arc" cx="'+num(o.x)+'" cy="'+num(-o.y)+'" r="'+num(arc.radius)+'"/>');}
  for(const l of g.lines){
    const a=p(l.a),b=p(l.b);
    if(problem.id==='jr-bisect-angle'&&(a.id==='O'||b.id==='O')){svg.push(extension(p('O'),a.id==='O'?b:a,true,'cm-line'));}
    else svg.push(extension(a,b,false,'cm-line'));
  }
  // Place labels away from nearby points where the intersections cluster.
  const labels:Point[]=[];
  function spot(mark:Mark) {
    let best={x:mark.x+.18,y:mark.y+.17},cost=Infinity;
    for(const [dx,dy] of [[.19,.18],[-.2,.18],[.22,-.18],[-.22,-.18],[0,.27],[0,-.27]]){
      const candidate={x:mark.x+dx,y:mark.y+dy};
      if(Math.abs(candidate.x)>3.85||Math.abs(candidate.y)>3.15)continue;
      const closeness=[...g.points.filter(p=>p.id!==mark.id),...labels].reduce((s,p)=>s+Math.max(0,.44-distance(candidate,p)),0);
      if(closeness<cost){best=candidate;cost=closeness;}
    }
    labels.push(best);return best;
  }
  for(const mark of g.points){
    if(hidden.includes(mark.id))continue;
    const x=num(mark.x),y=num(-mark.y),captured=mark.given||g.pins.has(mark.id),chosen=selected.includes(mark.id);
    const t=spot(mark);
    const attrs=interactive?' data-cm-point="'+mark.id+'"':'';
    svg.push('<g'+attrs+'><circle class="cm-hit" cx="'+x+'" cy="'+y+'" r=".18"/>');
    if(chosen)svg.push('<circle class="cm-halo" cx="'+x+'" cy="'+y+'" r=".15"/>');
    svg.push('<circle class="'+(captured?'cm-pin':'cm-candidate')+'" cx="'+x+'" cy="'+y+'" r="'+(captured?'.068':'.083')+'"/><text x="'+num(t.x)+'" y="'+num(-t.y)+'">'+mark.label+'</text></g>');
  }
  return '<svg class="cm-figure" role="img" aria-label="作図の盤。右側の点の一覧から同じ操作ができます。" viewBox="-4 -3.35 8 6.7" xmlns="http://www.w3.org/2000/svg">'+svg.join('')+'</svg>';
}
