import {describe,it,expect} from 'vitest';
import {COURSES,SKILLS,TASKS,TASK_BY_ID} from './catalog';
import {MOVIES} from '../movies/catalog';
import {curriculumInventory,curriculumReferenceAudit,dependencyAudit,curriculumScope} from './r01-curriculum-review';
describe('R01 curriculum inventory and dependency audit',()=>{
 it('separates unique catalog totals, grade tags, skills and movie counts',()=>{
  const s=curriculumInventory();
  expect(s.total).toBe(416);
  expect(s.movies).toBe(75);
  expect(s.mp4).toBe(18);
  expect(Object.values(s.byLab).reduce((a,b)=>a+b,0)).toBe(s.total);
  expect(s.grades.map(r=>r.grade)).toEqual(Object.keys(COURSES));
  expect(s.skills.map(r=>r.skill)).toEqual(Object.keys(SKILLS));
  for(const r of s.grades){
   expect(r.count).toBeGreaterThan(0);
   expect(r.count).toBe(TASKS.filter(t=>t.grades.includes(r.grade)).length);
   expect(r.movies).toBe(MOVIES.filter(m=>m.grade===r.grade).length);
  }
  expect(s.grades.reduce((a,b)=>a+b.count,0)).toBeGreaterThan(s.total);
  expect(TASK_BY_ID.size).toBe(TASKS.length);
 });
 it('checks 209 explicit task prerequisite entries, 9 theme entries and 75 movie entries',()=>{
  const r=curriculumReferenceAudit();
  expect(r.tasks.nodes).toBe(209);
  expect(r.themes.nodes).toBe(9);
  expect(r.movies.nodes).toBe(75);
  expect(r.tasks.issues).toEqual([]);
  expect(r.themes.issues).toEqual([]);
  expect(r.movies.issues).toEqual([]);
  expect(r.missingMovieTasks).toEqual([]);
 });
 it('reports missing, duplicated and cyclic references without infinite traversal',()=>{
  const known=new Set(['a','b','c','d']);
  const audit=dependencyAudit([
   {id:'a',prerequisiteIds:['b','b']},{id:'b',prerequisiteIds:['a']},
   {id:'c',prerequisiteIds:['c','absent','d']},
  ],known);
  expect(audit.nodes).toBe(3);
  expect(audit.edges).toBe(6);
  expect(audit.issues).toContain('duplicate edge: a');
  expect(audit.issues).toContain('cycle: a -> b -> a');
  expect(audit.issues).toContain('cycle: c -> c');
  expect(audit.issues).toContain('missing: c -> absent');
 });
 it('links all 16 grade categories and states scope limitations',()=>{
  const html=curriculumScope();
  expect(html.match(/data-curriculum-grade=/g)).toHaveLength(16);
  for(const g of Object.keys(COURSES))expect(html).toContain('href="#courses/'+encodeURIComponent(g)+'"');
  expect(html).toContain('教科書の全単元を網羅していることや、理解度を示す数ではありません');
 });
});
