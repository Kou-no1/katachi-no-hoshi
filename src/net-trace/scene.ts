import * as THREE from 'three';
import {foldMatrices,type BoxFace,type FaceId} from '../geometry/box';
import {faceCorners} from '../geometry/net-atlas';
import {createThreeStage,COLORS} from '../shared/three-stage';
import type {TraceMark} from './model';

export interface NetTraceFrame{
 faces:readonly BoxFace[];
 amount:number;
 marks:readonly TraceMark[];
 yaw:number;
 pitch:number;
 preserveCamera?:boolean;
}
export interface NetTraceScene{
 draw(frame:NetTraceFrame):void;
 zoomBy(factor:number):void;
 resetZoom():void;
 dispose():void;
}
type FaceParts={mesh:THREE.Mesh;label:THREE.Sprite;edges:THREE.Mesh[];corners:THREE.Mesh[]};
/** Renderer owns only GPU resources. Learning state, selection, answer and fallback belong to caller.
 * All geometry derives from the same hinge matrices as the existing SVG atlas. */
export function createNetTraceScene(host:HTMLElement,onFailure:()=>void,onFace:(face:FaceId)=>void):NetTraceScene{
 let stage:ReturnType<typeof createThreeStage>|null=null;
 let disposed=false,zoom=1;
 const parts=new Map<FaceId,FaceParts>();
 const textures:THREE.Texture[]=[];
 const spriteMaterials:THREE.SpriteMaterial[]=[];
 const geometries:THREE.BufferGeometry[]=[];
 const materials:THREE.Material[]=[];
 const raycaster=new THREE.Raycaster();
 const taps=new AbortController();
 // OrbitControls owns rotation and pinch. Only a stationary, single pointer
 // may select the closest visible face; labels and highlights are not hit targets.
 let tap:{id:number;x:number;y:number}|undefined;
 function track(e:PointerEvent){
  if(tap && (tap.id!==e.pointerId || Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>7))tap=undefined;
 }
 function pick(e:PointerEvent){
  track(e);
  if(!tap||!stage||disposed)return;
  tap=undefined;
  const box=stage.renderer.domElement.getBoundingClientRect();
  if(!box.width||!box.height)return;
  const point=new THREE.Vector2(2*(e.clientX-box.left)/box.width-1,1-2*(e.clientY-box.top)/box.height);
  raycaster.setFromCamera(point,stage.camera);
  const hit=raycaster.intersectObjects([...parts.values()].map(p=>p.mesh),false)[0];
  if(hit)for(const [id,p] of parts)if(p.mesh===hit.object){onFace(id);break;}
 }
 const cleanup=()=>{
  if(disposed)return;
  disposed=true;
  taps.abort();
  if(stage){
   stage.renderer.domElement.removeEventListener('webglcontextlost',lost);
   stage.controls.removeEventListener('change',onChange);
   // Prevent double disposal by stage traversal; all resources here are explicitly owned.
   for(const p of parts.values())stage.scene.remove(p.mesh,p.label);
   stage.dispose();stage=null;
  }
  textures.forEach(t=>t.dispose());
  spriteMaterials.forEach(m=>m.dispose());
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
  parts.clear();host.replaceChildren();
 };
 const lost=(e:Event)=>{e.preventDefault();cleanup();onFailure();};
 const onChange=()=>{labels();stage?.render();};
 const labels=()=>{
  if(!stage||disposed)return;
  stage.scene.updateMatrixWorld(true);
  const dir=stage.camera.getWorldDirection(new THREE.Vector3());
  const meshes=[...parts.values()].map(p=>p.mesh);
  for(const p of parts.values()){
   const pos=new THREE.Vector3().setFromMatrixPosition(p.mesh.matrixWorld);
   const normal=new THREE.Vector3(0,0,1).transformDirection(p.mesh.matrixWorld);
   const facing=-normal.dot(dir);
   raycaster.set(pos.clone().addScaledVector(dir,-20),dir);
   const first=raycaster.intersectObjects(meshes,false)[0];
   p.label.visible=Math.abs(facing)>.23&&first?.object===p.mesh;
   p.label.position.copy(pos).addScaledVector(normal,.035*(facing>=0?1:-1));
  }
 };
 try{
  stage=createThreeStage(host,{span:6,maxDpr:1.5,antialias:false,position:new THREE.Vector3(0,0,10)});
  stage.controls.enableZoom=true;stage.controls.minZoom=.8;stage.controls.maxZoom=1.5;
  const plane=new THREE.PlaneGeometry(1,1),outline=new THREE.EdgesGeometry(plane);
  const rod=new THREE.CylinderGeometry(.027,.027,1,8),dot=new THREE.SphereGeometry(.065,8,6);
  geometries.push(plane,outline,rod,dot);
  const line=new THREE.LineBasicMaterial({color:COLORS.ink});
  const source=new THREE.MeshBasicMaterial({color:0x803522}),target=new THREE.MeshBasicMaterial({color:0x235a88});
  materials.push(line,source,target);
  for(let i=1;i<=6;i++){
   const face=i as FaceId;
   const mat=new THREE.MeshStandardMaterial({color:COLORS.sky,side:THREE.DoubleSide,roughness:1});
   materials.push(mat);
   const mesh=new THREE.Mesh(plane,mat);mesh.matrixAutoUpdate=false;
   mesh.add(new THREE.LineSegments(outline,line));
   const edges:THREE.Mesh[]=[],corners:THREE.Mesh[]=[];
   for(let j=0;j<4;j++){
    const a=new THREE.Vector3(...faceCorners[j],0),b=new THREE.Vector3(...faceCorners[(j+1)%4],0);
    const edge=new THREE.Mesh(rod,source);edge.position.copy(a).add(b).multiplyScalar(.5);
    edge.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());
    edge.visible=false;mesh.add(edge);edges.push(edge);
    const corner=new THREE.Mesh(dot,source);corner.position.copy(a);corner.visible=false;mesh.add(corner);corners.push(corner);
   }
   const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;
   const ctx=canvas.getContext('2d');if(!ctx)throw Error('face label canvas unavailable');
   ctx.fillStyle='#fffdf8';ctx.beginPath();ctx.arc(64,64,48,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#20314e';ctx.font='bold 68px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(face),64,67);
   const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;textures.push(texture);
   const sm=new THREE.SpriteMaterial({map:texture,depthTest:false,depthWrite:false,transparent:true});spriteMaterials.push(sm);
   const label=new THREE.Sprite(sm);label.renderOrder=10;label.scale.set(.31,.31,1);
   stage.scene.add(mesh,label);parts.set(face,{mesh,label,edges,corners});
  }
  const canvas=stage.renderer.domElement;
  const options={signal:taps.signal};
  canvas.addEventListener('pointerdown',e=>{
   tap=!tap&&e.button===0&&e.isPrimary?{id:e.pointerId,x:e.clientX,y:e.clientY}:undefined;
  },options);
  canvas.addEventListener('pointermove',track,options);
  canvas.addEventListener('pointercancel',()=>{tap=undefined;},options);
  canvas.addEventListener('pointerup',pick,options);
  canvas.addEventListener('webglcontextlost',lost);
  stage.controls.addEventListener('change',onChange);
  return {
   draw(frame){
    if(!stage||disposed)return;
    const matrices=foldMatrices(frame.amount,frame.faces);
    const center=new THREE.Vector3(),allCorners:THREE.Vector3[]=[];
    for(const f of frame.faces){
     const p=parts.get(f.id)!,m=matrices.get(f.id)!;
     p.mesh.matrix.copy(m);p.mesh.matrixWorldNeedsUpdate=true;
     (p.mesh.material as THREE.MeshStandardMaterial).color.set(f.color);
     center.add(new THREE.Vector3().applyMatrix4(m));
     for(const [x,y] of faceCorners)allCorners.push(new THREE.Vector3(x,y,0).applyMatrix4(m));
     p.edges.forEach(e=>e.visible=false);p.corners.forEach(c=>c.visible=false);
    }
    for(const mark of frame.marks){
     const p=parts.get(mark.face)!;
     const show=(obj:THREE.Mesh)=>{obj.material=mark.source?source:target;obj.visible=true;};
     if(mark.type==='face')p.edges.forEach(show);
     else if(mark.type==='edge')show(p.edges[mark.index]);
     else show(p.corners[mark.index]);
    }
    center.divideScalar(frame.faces.length);
    const radius=Math.max(...allCorners.map(p=>p.distanceTo(center)));
    const yaw=frame.yaw,pitch=Math.max(-Math.PI*.46,Math.min(Math.PI*.46,frame.pitch));
    const offset=new THREE.Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(10);
    zoom=Math.max(.8,Math.min(1.5,stage.camera.zoom));
    stage.camera.zoom=zoom;
    stage.setSpan(Math.max(3,radius*2.35));
    if(!frame.preserveCamera)stage.setCamera(center.clone().add(offset),center);
    labels();stage.render();
   },
   zoomBy(factor){
    if(!stage||disposed||!Number.isFinite(factor)||factor<=0)return;
    zoom=Math.max(.8,Math.min(1.5,stage.camera.zoom*factor));stage.camera.zoom=zoom;stage.camera.updateProjectionMatrix();stage.render();
   },
   resetZoom(){if(!stage||disposed)return;zoom=1;stage.camera.zoom=1;stage.camera.updateProjectionMatrix();stage.render();},
   dispose:cleanup
  };
 }catch(e){cleanup();throw e;}
}
