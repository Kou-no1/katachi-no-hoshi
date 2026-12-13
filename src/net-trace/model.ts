import {correspondingFeatures,type Feature} from '../geometry/net-atlas';
import {oppositeFace,type BoxFace,type FaceId} from '../geometry/box';
export type TraceKind='face'|'edge'|'corner';
export type TraceMark={face:FaceId;type:TraceKind;index:number;source:boolean};
export const TRACE_KINDS=['face','edge','corner'] as const;
export const FACE_IDS=[1,2,3,4,5,6] as const;
export const PART_NAMES={edge:['した','みぎ','うえ','ひだり'],corner:['ひだりした','みぎした','みぎうえ','ひだりうえ']} as const;
export function traceMarks(faces:readonly BoxFace[],face:FaceId,kind:TraceKind,index:number,showAnswer=true):TraceMark[]{
 if(!faces.some(f=>f.id===face)||!TRACE_KINDS.includes(kind)||!Number.isInteger(index)||index<0||index>3)throw RangeError('invalid trace selection');
 if(kind==='face'){
  return [{face,type:kind,index:0,source:true},...(showAnswer?[{face:oppositeFace(face,faces),type:kind,index:0,source:false}]:[])];
 }
 const source:Feature={face,type:kind,index};
 return (showAnswer?correspondingFeatures(faces,source):[source]).map(t=>({...t,source:t.face===face&&t.index===index}));
}
export function answerFaces(faces:readonly BoxFace[],face:FaceId,kind:TraceKind,index:number):FaceId[]{
 return traceMarks(faces,face,kind,index,true).filter(t=>!t.source).map(t=>t.face).sort((a,b)=>a-b);
}
export function checkTracePrediction(faces:readonly BoxFace[],face:FaceId,kind:TraceKind,index:number,chosen:readonly FaceId[]){
 const expected=answerFaces(faces,face,kind,index);
 const unique=[...new Set(chosen)].sort((a,b)=>a-b);
 return {correct:chosen.length===unique.length&&unique.length===expected.length&&unique.every((id,i)=>id===expected[i]),expected};
}
