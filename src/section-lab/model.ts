import {cubeSection,planeBasis,sectionCoordinates,type Point3,type Point2,type SectionPlane} from '../geometry/solids';
export const CUTS=[
 {id:'horizontal',label:'水平に 切る',normal:[0,1,0],hint:'底の面と 平行な 平面だよ。'},
 {id:'vertical',label:'たてに ななめ',normal:[1,0,1],hint:'高さの 向きは 変わらないよ。'},
 {id:'diagonal',label:'角から ななめ',normal:[1,1,1],hint:'かどの 近くから 中心へ 動かそう。'},
 {id:'asymmetric',label:'もっと ななめ',normal:[2,3,4],hint:'3つの 向きで 異なる 傾きだよ。'},
] as const satisfies readonly {id:string;label:string;normal:Point3;hint:string}[];
export type CutId=typeof CUTS[number]['id'];
export const POSITIONS=[0,20,35,50,65,80,100] as const;
export const VERTEX_CHOICES=[1,2,3,4,5,6] as const;
export type SectionFrame={
 cut:CutId;position:number;plane:SectionPlane;points:Point3[];flat:Point2[];
 area:number;vertexCount:number;name:string;boundary:boolean;offsetFraction:number;
};
export const CUBE_VERTICES:Point3[]=Array.from({length:8},(_,i)=>[i&4?1:-1,i&2?1:-1,i&1?1:-1]);
export const CUBE_EDGES:readonly (readonly [number,number])[]=Array.from({length:8},(_,i)=>[1,2,4].filter(b=>!(i&b)).map(b=>[i,i|b] as const)).flat();
export const area2d=(polygon:readonly Point2[])=>Math.abs(polygon.reduce((a,p,i)=>{
 const q=polygon[(i+1)%polygon.length];return a+p[0]*q[1]-p[1]*q[0];
},0))/2;
export function makeSection(cut:CutId,position:number):SectionFrame{
 const spec=CUTS.find(c=>c.id===cut);
 if(!spec||!Number.isInteger(position)||position<0||position>100)throw RangeError('invalid section condition');
 const offsetFraction=(position-50)/50;
 const normal:Point3=spec.normal;
 const plane:SectionPlane={normal,offset:offsetFraction*normal.reduce<number>((a,b)=>a+Math.abs(b),0)};
 const points=cubeSection(plane),flat=sectionCoordinates(points,plane),area=area2d(flat);
 const vertexCount=points.length;
 const name=vertexCount===1?'点':vertexCount===2?'線分':vertexCount===3?'三角形':vertexCount===4?(cut==='horizontal'?'正方形':cut==='vertical'?'長方形':'四角形'):vertexCount===5?'五角形':vertexCount===6?'六角形':'交わらない';
 return {cut,position,plane,points,flat,area,vertexCount,name,boundary:position===0||position===100,offsetFraction};
}
export function planePatch(frame:SectionFrame):Point3[]{
 const {origin,u,v}=planeBasis(frame.plane);
 return [[-1.65,-1.65],[1.65,-1.65],[1.65,1.65],[-1.65,1.65]].map(([a,b])=>[0,1,2].map(i=>origin[i]+u[i]*a+v[i]*b) as unknown as Point3);
}
export const displayArea=(n:number)=>Number(n.toFixed(3)).toString();
