import {ELEMENTARY_TASKS,elementaryHref} from '../elementary/catalog';
import {LESSON_TASKS,LESSON_THEMES} from '../lessons/catalog';
import {AUX_TASKS} from '../auxiliary/catalog';
import {JUNIOR_TASKS} from '../junior/catalog';
import {SENIOR_TASKS,seniorById} from '../senior/catalog';
import {independentlySolved,type Episode} from '../progress/evidence';
import {TASKS,taskHref} from './catalog';

export const messages:Record<string,[string,string]>={
'el-split-shape':['むかいの かどを むすぶと、さんかくが ふたつ できる','しかくに せんを 1本 ひくと、どうなる？'],
'el-missing-tiles':['あいた マスは、1だんずつ 数えると わかる','あいた ところは、タイル なんまいぶん？'],
'el-hidden-triangles':['小さい 三角形を 合わせた、大きい 三角形も ある','線で 分けた 三角形。ぜんぶで いくつ あるかな？'],
'el-shape-corners':['辺の 数と かどの 数は 同じ','かどを 数えると、形の 名前が わかるかな？'],
'el-equal-sides':['同じ しるしの 辺は、長さが 同じ','つぎは、辺の 長さに 目を 向けよう'],
'el-equal-angles':['同じ 長さの 辺の むかいの 角は、大きさも 同じ','辺の 長さが 同じ とき、角は どうなる？'],
'el-diameter':['直径は、半径 2つぶんの 長さ','こんどは 円。まん中を 通る 長さを 考えよう'],
'el-rectangle-area':['1だんの 数と だんの 数を かけると、面積が わかる','マスを ぜんぶ 数えなくても、広さが わかるかな？'],
'el-split-floor':['Ｌの形は、ふたつの 長方形に 分けられる','でこぼこの 形は、どこで 分けると いい？'],
'el-parallelogram-area':['はしを うつすと、同じ 広さの 長方形に なる','ななめの 形も、長方形に できるかな？'],
'el-triangle-area':['三角形は、同じ 三角形 2まいで できる 平行四辺形の 半分','同じ 三角形を 2まい つなぐと、どんな 形？'],
'el-trapezoid-area':['同じ 台形を ふたつ つなぐと、平行四辺形に なる','台形も、ふたつ つないで みよう'],
'el-rhombus-area':['ひし形は、対角線を たてと よこに した 長方形の 半分','ひし形を、ぴったり 長方形で かこむと？'],
'el-corresponding-vertex':['しるしの 同じ 辺を たどると、対応する 頂点が わかる','向きが ちがっても、ぴったり 重なる 点は どこ？'],
'el-cuboid-volume':['直方体の 体積は、3つの 辺の 長さを かけると わかる','面積の つぎは 体積。1だんに いくつ ならぶ？'],
'el-symmetry':['うつる 点は、おりめや 中心から 同じ 長さの ところに ある','折ったり 半回転したり すると、点は どこへ いく？'],
'el-scale-area':['長さが 2倍なら 面積は 4倍、3倍なら 9倍','長さを 2倍に すると、面積も 2倍かな？'],
'el-circle-area':['円の 面積は、半径 × 半径 × 円周率','半径が わかると、円の 面積も わかるかな？'],
'el-prism-volume':['三角柱の 体積も、底面の 面積 × 高さ','底面が 三角形に なっても、同じ 考え方で できる？']
};
type Link={href:string;label:string};
type Plan={progress:{total:number;count:number;lesson?:boolean};primary?:Link;secondary?:Link;reason?:string};
const records={href:'#records',label:'きろくを 見る'};
const invite='おなじ 考え方が、ちがう 図でも つかえるかな？';
const research=[...AUX_TASKS,...JUNIOR_TASKS,...SENIOR_TASKS];
const grade=(s:string)=>Number(s.slice(-1))+(s.startsWith('中')?6:0);
export function nextStep(id:string,seed:number,page:string,history:readonly Episode[]):Plan|undefined{
  const solved=history.filter(r=>r.source==='portal'&&r.mode!=='example'&&r.version===1&&r.correct);
  function figures(key:string,total=8){
    const rows=solved.filter(r=>r.taskId===key&&Number(r.seed)<total&&/^[0-7]$/.test(r.seed));
    const done=new Set(rows.map(r=>Number(r.seed)));
    const direct=new Set(rows.filter(independentlySolved).map(r=>r.seed));
    const missing=(start=0)=>Array.from({length:total},(_,i)=>(i+start)%total).find(n=>!done.has(n));
    return {rows,missing,progress:{total,count:done.size},ready:direct.size>=2||done.size>=Math.min(4,total)};
  }
  const list=ELEMENTARY_TASKS;
  const index=list.findIndex(t=>t.id===id);
  if(index>=0){
    const task=list[index], g=grade(task.grade);
    const {rows,missing,progress,ready}=figures(id,task.variantCount);
    const other=missing(seed+1);
    const secondary=other===undefined?undefined:{href:elementaryHref(id,other),label:'べつの 図'};
    if(!ready&&secondary){
      const last=rows.filter(r=>Number(r.seed)===seed).sort((a,b)=>b.updatedAt-a.updatedAt)[0];
      const prior=list.find(t=>task.prerequisiteIds.includes(t.id));
      return {progress,primary:{...secondary,label:'べつの 図で ためす'},reason:invite,
        secondary:prior&&last?.checks>=3?{href:elementaryHref(prior.id),label:'ひとつ前の 考え方'}:undefined};
    }
    const unfinished=(t:typeof task)=>!figures(t.id,t.variantCount).ready;
    const target=list.slice(index+1).find(t=>[g,g+1].includes(grade(t.grade))&&unfinished(t))
      ??list.slice(0,index).find(t=>g===grade(t.grade)&&unfinished(t));
    if(!target)return {progress,primary:records,secondary};
    return {progress,primary:{href:elementaryHref(target.id,figures(target.id,target.variantCount).missing()),label:'つぎの課題'},
      reason:(target.grade===task.grade?'':'ここから '+target.grade+'の 図形だよ。')+messages[target.id][1],secondary};
  }
  const lesson=LESSON_TASKS.find(t=>t.id===id);
  if(lesson){
    const group=LESSON_TASKS.filter(t=>t.themeId===lesson.themeId);
    const done=new Set(solved.map(r=>r.taskId));
    const progress={total:group.length,count:group.filter(t=>done.has(t.id)).length,lesson:true};
    if(group.at(-1)!==lesson)return {progress};
    for(const theme of LESSON_THEMES){
      if(!theme.prerequisiteIds.includes(lesson.themeId))continue;
      const target=LESSON_TASKS.find(t=>t.themeId===theme.id&&!done.has(t.id));
      if(target)return {progress,primary:{href:taskHref(target.id)+'?view=check',label:'つぎの課題'}};
    }
    return {progress,primary:records};
  }
  const task=research.find(t=>t.id===id);
  if(!task||page!=='task'||seniorById.get(id)?.assessment==='self')return;
  const {progress,missing,ready}=figures(id);
  const link=(key:string,n:number)=>({href:taskHref(key)+'?view=check&seed='+n,label:key===id?'べつの 図で ためす':'つぎの課題'});
  const n=missing();
  if(!ready&&n!==undefined)return {progress,primary:link(id,n),reason:invite};
  const secondary=n===undefined?undefined:{...link(id,n),label:'べつの 図'};
  for(const t of TASKS){
    const candidate=research.find(c=>c.id===t.id);
    if(!candidate||!candidate.prerequisiteIds.some(key=>key===id)||seniorById.get(t.id)?.assessment==='self')continue;
    if(!seniorById.has(id)&&![0,1].includes(grade(candidate.grade)-grade(task.grade)))continue;
    const target=figures(t.id), first=target.missing();
    if(!target.ready&&first!==undefined)return {progress,primary:link(t.id,first),secondary};
  }
  return {progress,primary:records,secondary};
}
