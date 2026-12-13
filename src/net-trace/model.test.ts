import {describe,it,expect} from 'vitest';
import {NET_ATLAS,faceCorners} from '../geometry/net-atlas';
import {foldMatrices,type BoxFace,type FaceId} from '../geometry/box';
import {Vector3} from 'three';
import {traceMarks,answerFaces,checkTracePrediction,TRACE_KINDS,FACE_IDS} from './model';
type Vec=[number,number,number];
type Pose={c:Vec;r:Vec;u:Vec;n:Vec};
const add=(...vs:Vec[]):Vec=>[0,1,2].map(i=>vs.reduce((sum,v)=>sum+v[i],0)) as Vec;
const mul=(v:Vec,n:number):Vec=>v.map(x=>x*n) as Vec;
const dot=(a:Vec,b:Vec)=>a.reduce((s,v,i)=>s+v*b[i],0);
// Independent integer quarter-turn frame; center coordinates in half-edge units.
function exactPoses(faces:readonly BoxFace[]){
 const poses=new Map<FaceId,Pose>();
 for(const f of faces){
  if(f.parent===null){poses.set(f.id,{c:[0,0,0],r:[1,0,0],u:[0,1,0],n:[0,0,1]});continue;}
  const p=poses.get(f.parent)!;
  const sign=f.hinge==='right'||f.hinge==='up'?1:-1;
  const horizontal=f.hinge==='right'||f.hinge==='left';
  const r=horizontal?mul(p.n,sign):p.r,u=horizontal?p.u:mul(p.n,sign);
  const n=mul(horizontal?p.r:p.u,-sign);
  poses.set(f.id,{c:add(p.c,mul(horizontal?p.r:p.u,sign),mul(horizontal?r:u,sign)),r,u,n});
 }
 return poses;
}
const corner=(p:Pose,i:number)=>add(p.c,mul(p.r,i===1||i===2?1:-1),mul(p.u,i>=2?1:-1)).join(',');
const edge=(p:Pose,i:number)=>[corner(p,i),corner(p,(i+1)%4)].sort().join('|');
describe('net trace: same canonical fold for prediction and 3D',()=>{
 it('verifies all 594 face, edge and corner relations of the eleven cube nets against integer frames',()=>{
  let count=0;
  for(const net of NET_ATLAS){
   const poses=exactPoses(net.faces);
   for(const face of FACE_IDS)for(const kind of TRACE_KINDS)for(const i of (kind==='face'?[0]:[0,1,2,3])){
    const p=poses.get(face)!;
    const independent=net.faces.filter(f=>{
     if(f.id===face)return false;
     const q=poses.get(f.id)!;
     return kind==='face'?dot(p.n,q.n)===-1:[0,1,2,3].some(j=>kind==='edge'?edge(p,i)===edge(q,j):corner(p,i)===corner(q,j));
    }).map(f=>f.id).sort((a,b)=>a-b);
    expect(answerFaces(net.faces,face,kind,i)).toEqual(independent);
    expect(independent.length).toBe(kind==='corner'?2:1);
    expect(traceMarks(net.faces,face,kind,i,false)).toEqual([{face,type:kind,index:kind==='face'?0:i,source:true}]);
    expect(checkTracePrediction(net.faces,face,kind,i,independent).correct).toBe(true);
    expect(checkTracePrediction(net.faces,face,kind,i,[face]).correct).toBe(false);
    count++;
   }
  }
  expect(count).toBe(594);
 });
 it('keeps each hinge joined at every sampled fold angle and unit edge length',()=>{
  for(const net of NET_ATLAS)for(const t of [0,.125,.25,.5,.75,.875,1]){
   const matrices=foldMatrices(t,net.faces);
   const world=(face:FaceId,i:number)=>new Vector3(...faceCorners[i],0).applyMatrix4(matrices.get(face)!);
   for(const f of net.faces){
    for(let i=0;i<4;i++)expect(world(f.id,i).distanceTo(world(f.id,(i+1)%4))).toBeCloseTo(1,10);
    if(f.parent===null)continue;
    const parentEdge={right:1,left:3,up:2,down:0}[f.hinge!];
    const childEdge=(parentEdge+2)%4;
    expect(world(f.parent,parentEdge).distanceTo(world(f.id,(childEdge+1)%4))).toBeLessThan(1e-9);
    expect(world(f.parent,(parentEdge+1)%4).distanceTo(world(f.id,childEdge))).toBeLessThan(1e-9);
   }
  }
 });
 it('rejects incomplete or duplicate multi-face predictions',()=>{
  const faces=NET_ATLAS[0].faces;
  const answer=answerFaces(faces,1,'corner',0);
  expect(checkTracePrediction(faces,1,'corner',0,[answer[0]]).correct).toBe(false);
  expect(checkTracePrediction(faces,1,'corner',0,[answer[0],answer[0]]).correct).toBe(false);
 });
});
