import {describe,it,expect} from 'vitest';
import {CUTS,makeSection,planePatch,area2d,CUBE_VERTICES,CUBE_EDGES} from './model';
import type {Point3} from '../geometry/solids';
import {viewAxes,flatDiagram,sectionDiagram} from './view';
const dot=(a:Point3,b:Point3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a:Point3,b:Point3):Point3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const key=(p:Point3)=>p.map(n=>Math.round(n*1e7)).join(',');
describe('continuous cube section',()=>{
 it('checks 404 conditions with independent edge intersections and 3D vector area',()=>{
  for(const {id,normal} of CUTS)for(let position=0;position<=100;position++){
   const f=makeSection(id,position),offset=f.plane.offset;
   const independent=new Set<string>();
   for(const [a,b] of CUBE_EDGES){
    const p=CUBE_VERTICES[a],q=CUBE_VERTICES[b],d=dot(normal,p)-offset,e=dot(normal,q)-offset;
    if(Math.abs(d)<1e-8)independent.add(key(p));
    if(Math.abs(e)<1e-8)independent.add(key(q));
    if(d*e< -1e-14)independent.add(key(p.map((n,i)=>n+(q[i]-n)*d/(d-e)) as unknown as Point3));
   }
   expect(new Set(f.points.map(key))).toEqual(independent);
   const vector=f.points.reduce((a,p,i)=>{
    const c=cross(p,f.points[(i+1)%f.points.length]);return [a[0]+c[0],a[1]+c[1],a[2]+c[2]] as Point3;
   },[0,0,0] as Point3);
   expect(f.area).toBeCloseTo(Math.hypot(...vector)/2,9);
   expect(f.area).toBeCloseTo(makeSection(id,100-position).area,9);
   expect(f.points.every(p=>p.every(n=>Math.abs(n)<=1+1e-9)&&Math.abs(dot(normal,p)-offset)<1e-8)).toBe(true);
   expect(planePatch(f).every(p=>Math.abs(dot(normal,p)-offset)<1e-8)).toBe(true);
  }
 });
 it('matches independent closed-form areas, including degenerate endpoints',()=>{
  for(let p=0;p<=100;p++){
   const d=makeSection('diagonal',p),t=Math.abs(d.plane.offset);
   expect(d.area).toBeCloseTo(Math.sqrt(3)/2*((3-t)**2-3*Math.max(1-t,0)**2),9);
   const v=makeSection('vertical',p);
   expect(v.area).toBeCloseTo(2*Math.sqrt(2)*(2-Math.abs(v.plane.offset)),9);
   expect(makeSection('horizontal',p).area).toBeCloseTo(4,9);
  }
  expect(makeSection('diagonal',0).vertexCount).toBe(1);
  expect(makeSection('vertical',100).vertexCount).toBe(2);
  expect(makeSection('horizontal',0).vertexCount).toBe(4);
  expect(makeSection('diagonal',20).vertexCount).toBe(3);
  expect(makeSection('diagonal',50).vertexCount).toBe(6);
  expect(makeSection('asymmetric',35).vertexCount).toBe(5);
  expect(makeSection('asymmetric',50).vertexCount).toBe(6);
  expect(area2d([])).toBe(0);
 });
 it('keeps the 2D plane scale fixed and all camera bases orthogonal',()=>{
  for(const {id} of CUTS)for(const pos of [0,20,35,50,100]){
   const f=makeSection(id,pos);
   expect(flatDiagram(f)).toContain('viewBox="-2.2 -2.2 4.4 4.4"');
   for(const view of ['diagonal','front','plane'] as const)for(const turn of [0,30,90,180,270]){
    const {direction,right,up}=viewAxes(f,view,turn);
    for(const v of [direction,right,up])expect(Math.hypot(...v)).toBeCloseTo(1,10);
    expect(dot(direction,right)).toBeCloseTo(0,10);
    expect(dot(direction,up)).toBeCloseTo(0,10);
    expect(dot(right,up)).toBeCloseTo(0,10);
    expect(sectionDiagram(f,view,turn,1,false)).not.toContain('fill="#f4d49b"');
   }
  }
 });
 it('rejects invalid inputs instead of drawing an incorrect section',()=>{
  for(const p of [-1,101,NaN,50.5])expect(()=>makeSection('horizontal',p)).toThrow(RangeError);
 });
});
