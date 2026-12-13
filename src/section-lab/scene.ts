import * as THREE from 'three';
import {createThreeStage} from '../shared/three-stage';
import {planePatch,type SectionFrame} from './model';
import {viewAxes,type CameraView} from './view';
export interface SectionScene{
 draw(frame:SectionFrame,revealed:boolean):void;
 setView(frame:SectionFrame,view:CameraView,turn:number,zoom:number):void;
 dispose():void;
}
/** GPU-only adapter. Section computation and prediction state remain outside it. */
export function createSectionScene(host:HTMLElement,onFailure:()=>void):SectionScene{
 let stage:ReturnType<typeof createThreeStage>|null=null,disposed=false;
 const group=new THREE.Group();
 const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();
 const cleanup=()=>{
  if(disposed)return;disposed=true;
  if(stage){stage.renderer.domElement.removeEventListener('webglcontextlost',lost);stage.scene.remove(group);stage.dispose();stage=null;}
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());group.clear();host.replaceChildren();
 };
 const lost=(event:Event)=>{event.preventDefault();cleanup();onFailure();};
 try{
  stage=createThreeStage(host,{span:6.3,position:new THREE.Vector3(5,4,7),maxDpr:1.5,antialias:false});
  // Orbiting is free; pinch zoom is bounded by the same controls.
  stage.controls.enableZoom=true;stage.controls.minZoom=.8;stage.controls.maxZoom=1.45;
  const box=new THREE.BoxGeometry(2,2,2),wire=new THREE.EdgesGeometry(box),ink=new THREE.LineBasicMaterial({color:0x20314e});
  geometries.add(box);geometries.add(wire);materials.add(ink);
  group.add(new THREE.LineSegments(wire,ink));
  const planeGeometry=new THREE.BufferGeometry(),cutGeometry=new THREE.BufferGeometry(),lineGeometry=new THREE.BufferGeometry();
  for(const g of [planeGeometry,cutGeometry,lineGeometry])geometries.add(g);
  const patchMat=new THREE.MeshBasicMaterial({color:0x91bad8,transparent:true,opacity:.3,side:THREE.DoubleSide,depthWrite:false});
  const cutMat=new THREE.MeshBasicMaterial({color:0xf0c477,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const edgeMat=new THREE.LineBasicMaterial({color:0x81451d,depthTest:false});
  const pointMat=new THREE.MeshBasicMaterial({color:0x81451d,depthTest:false});
  for(const m of [patchMat,cutMat,edgeMat,pointMat])materials.add(m);
  const patch=new THREE.Mesh(planeGeometry,patchMat),cut=new THREE.Mesh(cutGeometry,cutMat),outline=new THREE.Line(lineGeometry,edgeMat);
  patch.renderOrder=1;cut.renderOrder=2;outline.renderOrder=3;
  group.add(patch,cut,outline);
  const sphere=new THREE.SphereGeometry(.045,8,6);geometries.add(sphere);
  const markers=Array.from({length:6},()=>{const m=new THREE.Mesh(sphere,pointMat);m.renderOrder=4;group.add(m);return m;});
  // Reuse bounded buffers; changing the slider does not allocate GPU attributes.
  for(const [g,capacity] of [[planeGeometry,6],[cutGeometry,12],[lineGeometry,7]] as const){
   const attribute=new THREE.BufferAttribute(new Float32Array(capacity*3),3);
   attribute.setUsage(THREE.DynamicDrawUsage);g.setAttribute('position',attribute);
   g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),4);
  }
  const setPoints=(g:THREE.BufferGeometry,pts:readonly (readonly number[])[])=>{
   const a=g.getAttribute('position') as THREE.BufferAttribute;
   pts.forEach((p,i)=>a.setXYZ(i,p[0],p[1],p[2]));
   a.needsUpdate=true;g.setDrawRange(0,pts.length);
  };
  const triangulate=(pts:readonly (readonly number[])[])=>Array.from({length:Math.max(0,pts.length-2)},(_,i)=>[pts[0],pts[i+1],pts[i+2]]).flat();
  stage.scene.add(group);stage.renderer.domElement.addEventListener('webglcontextlost',lost);
  return {
   draw(frame,revealed){
    if(!stage||disposed)return;
    const pts=frame.points;
    setPoints(planeGeometry,triangulate(planePatch(frame)));
    cut.visible=revealed&&pts.length>=3;
    if(cut.visible)setPoints(cutGeometry,triangulate(pts));
    outline.visible=revealed&&pts.length>=2;
    if(outline.visible)setPoints(lineGeometry,pts.length>=3?[...pts,pts[0]]:pts);
    markers.forEach((m,i)=>{m.visible=revealed&&i<pts.length;if(m.visible)m.position.set(...pts[i]);});
    stage.render();
   },
   setView(frame,view,turn,zoom){
    if(!stage||disposed)return;
    const {direction,up}=viewAxes(frame,view,turn);
    const target=new THREE.Vector3(),position=new THREE.Vector3(...direction).multiplyScalar(10);
    stage.setCamera(position,target);
    // Override OrbitControls' pole clamp for the exact plane-normal view.
    stage.camera.position.copy(position);stage.camera.up.set(...up);stage.camera.lookAt(target);
    stage.camera.zoom=zoom;stage.camera.updateProjectionMatrix();stage.render();
   },
   dispose:cleanup,
  };
 }catch(e){cleanup();throw e;}
}
