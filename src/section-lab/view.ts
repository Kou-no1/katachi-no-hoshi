import {planeBasis,type Point3,type Point2} from '../geometry/solids';
import {CUBE_EDGES,CUBE_VERTICES,planePatch,type SectionFrame} from './model';
export type CameraView='diagonal'|'front'|'plane';
export function cameraDirection(frame:SectionFrame,view:CameraView):Point3{
 return view==='plane'?planeBasis(frame.plane).normal:view==='front'?[0,0,1]:[5,4,7];
}
const norm=(v:Point3):Point3=>{const d=Math.hypot(...v);return [v[0]/d,v[1]/d,v[2]/d];};
const cross=(a:Point3,b:Point3):Point3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a:Point3,b:Point3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export function viewAxes(frame:SectionFrame,view:CameraView,turn:number):{direction:Point3;right:Point3;up:Point3}{
 const d=norm(cameraDirection(frame,view)),r=turn*Math.PI/180;
 const direction:Point3=[d[0]*Math.cos(r)+d[2]*Math.sin(r),d[1],d[2]*Math.cos(r)-d[0]*Math.sin(r)];
 const preferred:Point3=Math.hypot(direction[0],direction[2])<1e-8?[0,0,-1]:[0,1,0];
 const right=norm(cross(preferred,direction));
 return {direction,right,up:cross(direction,right)};
}
function drawing(points:readonly Point2[],color:string,showDots=true){
 const formatted=points.map(p=>p.join(',')).join(' ');
 const shape=points.length>=3?'<polygon points="'+formatted+'" fill="#f4d49b" fill-opacity=".85" stroke="'+color+'" stroke-width=".045" stroke-linejoin="round"/>':
  points.length===2?'<polyline points="'+formatted+'" fill="none" stroke="'+color+'" stroke-width=".07"/>':'';
 return shape+(showDots?points.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r=".055" fill="'+color+'" stroke="#fff" stroke-width=".015"/>').join(''):'');
}
export function sectionDiagram(frame:SectionFrame,view:CameraView,turn:number,zoom:number,revealed:boolean){
 const {right,up}=viewAxes(frame,view,turn);
 const project=(p:Point3):Point2=>[dot(p,right),-dot(p,up)];
 const patch=planePatch(frame).map(project);
 const edges=CUBE_EDGES.map(([a,b])=>{const [x,y]=project(CUBE_VERTICES[a]),[x2,y2]=project(CUBE_VERTICES[b]);return '<line x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'" stroke="#20314e" stroke-width=".035" stroke-linecap="round"/>';}).join('');
 const span=3.15/zoom;
 return '<svg viewBox="'+[-span,-span,span*2,span*2].join(' ')+'" role="img" aria-label="立方体と切断平面。線で立方体の12辺を示す。"><polygon points="'+patch.map(p=>p.join(',')).join(' ')+'" fill="#abcfe6" fill-opacity=".45" stroke="#47769b" stroke-width=".027"/>'+edges+(revealed?drawing(frame.points.map(project),'#81451d'):'')+'</svg>';
}
export function flatDiagram(frame:SectionFrame){
 // A fixed orthonormal scale of 1 cm per coordinate unit is used at every offset.
 const grid=Array.from({length:5},(_,i)=>i-2).map(n=>'<path d="M'+n+' -2V2 M-2 '+n+'H2" stroke="#c0ccd7" stroke-width=".015"/>').join('');
 return '<svg viewBox="-2.2 -2.2 4.4 4.4" role="img" aria-label="断面の実寸比を保った平面図。方眼の一辺は1センチメートル。">'+grid+drawing(frame.flat.map(([x,y]):Point2=>[x,-y]),'#81451d')+'</svg>';
}
