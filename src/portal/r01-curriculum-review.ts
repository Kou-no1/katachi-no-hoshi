/** Catalog inventory and reference audit, not a measure of mastery or official curriculum coverage. */
import { COURSES, SKILLS, TASKS, TASK_BY_ID, LESSON_THEMES } from './catalog';
import { ELEMENTARY_TASKS } from '../elementary/catalog';
import { JUNIOR_TASKS } from '../junior/catalog';
import { SENIOR_TASKS } from '../senior/catalog';
import { AUX_TASKS } from '../auxiliary/catalog';
import { MOVIES } from '../movies/catalog';
import { svgEscape as esc } from '../geometry/diagram';

export function curriculumInventory(){
 const grades=Object.entries(COURSES).map(([grade,description])=>{
  const tasks=TASKS.filter(t=>t.grades.includes(grade));
  return {grade,description,count:new Set(tasks.map(t=>t.id)).size,movies:MOVIES.filter(m=>m.grade===grade).length};
 });
 const skills=Object.entries(SKILLS).map(([skill,label])=>({skill,label,count:new Set(TASKS.filter(t=>t.skills.includes(skill)).map(t=>t.id)).size}));
 const byLab:Record<string,number>=Object.fromEntries([...new Set(TASKS.map(t=>t.lab))].sort().map(lab=>[lab,TASKS.filter(t=>t.lab===lab).length] as const));
 return {total:TASK_BY_ID.size,grades,skills,byLab,movies:MOVIES.length,mp4:MOVIES.filter(m=>m.mp4).length};
}

export type DependencyNode={id:string;prerequisiteIds:readonly string[]};
export function dependencyAudit(nodes:readonly DependencyNode[],known:ReadonlySet<string>){
 const byId=new Map(nodes.map(n=>[n.id,n]));
 const active=new Set<string>(),visited=new Set<string>();
 const issues=new Set<string>();
 let edges=0;
 for(const n of nodes){
  if(!known.has(n.id))issues.add('unknown node: '+n.id);
  if(new Set(n.prerequisiteIds).size!==n.prerequisiteIds.length)issues.add('duplicate edge: '+n.id);
  for(const previous of n.prerequisiteIds){
   edges++;
   if(!known.has(previous))issues.add('missing: '+n.id+' -> '+previous);
  }
 }
 if(byId.size!==nodes.length)issues.add('duplicate node');
 function visit(id:string,path:readonly string[]){
  if(active.has(id)){issues.add('cycle: '+[...path,id].join(' -> '));return;}
  if(visited.has(id))return;
  active.add(id);
  for(const previous of byId.get(id)?.prerequisiteIds??[])if(byId.has(previous))visit(previous,[...path,id]);
  active.delete(id);visited.add(id);
 }
 for(const id of byId.keys())visit(id,[]);
 return {nodes:byId.size,edges,issues:[...issues].sort()};
}
export function curriculumReferenceAudit(){
 const tasks=dependencyAudit([...ELEMENTARY_TASKS,...JUNIOR_TASKS,...SENIOR_TASKS,...AUX_TASKS],new Set(TASK_BY_ID.keys()));
 const themes=dependencyAudit(LESSON_THEMES.map(t=>({id:t.id,prerequisiteIds:t.prerequisiteIds})),new Set(LESSON_THEMES.map(t=>t.id)));
 const movies=dependencyAudit(MOVIES.map(m=>({id:m.id,prerequisiteIds:m.prerequisites})),new Set(MOVIES.map(m=>m.id)));
 const missingMovieTasks=MOVIES.filter(m=>!TASK_BY_ID.has(m.taskId)).map(m=>m.id+' -> '+m.taskId);
 return {tasks,themes,movies,missingMovieTasks};
}
/** Grade tags can overlap; do not sum them or infer that a grade is fully covered. */
export function curriculumScope():string{
 const data=curriculumInventory();
 return '<details class="hs-curriculum-scope" data-curriculum-scope><summary>収録している教材を学年・科目から確認する</summary>'+
 '<p>基準課題 '+data.total+' 系統・動画 '+data.movies+' 本（MP4 '+data.mp4+' 本）。学年は教材を探す目安です。同じ課題が複数の学年に含まれるため、下の数は合計できません。教科書の全単元を網羅していることや、理解度を示す数ではありません。</p>'+
 '<ul class="hs-curriculum-grades">'+data.grades.map(row=>'<li><a data-curriculum-grade="'+esc(row.grade)+'" href="#courses/'+encodeURIComponent(row.grade)+'"><strong>'+esc(row.grade)+'</strong><span>'+esc(row.description)+'</span><small>'+row.count+' 系統・動画 '+row.movies+' 本</small></a></li>').join('')+'</ul>'+
 '<p>基礎コース15ステップ、ミニ練習72条件、横断練習12問、家庭学習C 8問は、共通の基準課題数とは別に扱います。</p></details>';
}
