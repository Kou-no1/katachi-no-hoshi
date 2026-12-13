import { describe, it, expect } from 'vitest';
import { TOPIC_STEPS } from './r01-topic-history';
import { TASK_BY_ID, LESSON_THEMES } from './catalog';
import { R01_TOPICS, GUIDE_UNIT_TOPICS, DEEP_MODE_BY_TOPIC, guideEntry, guidePage } from './r01-guide';

describe('R01 guide links in the actual portal', () => {
  it('only links to current task IDs, unit IDs, and registered entry routes', () => {
    const root = new Set(['preschool','puzzle','blocks','net-atlas','courses']);
    const units = new Set<string>(['hirosa',...LESSON_THEMES.map(t=>t.id)]);
    for (const topic of R01_TOPICS) for (const step of topic.steps) {
      if (step.kind === 'paper') {
        expect(step.href).toMatch(/^\.\/r01-paper\/index\.html\?unit=(lines|left-right|transform|fold|blocks|net)$/);
        continue;
      }
      const [key,id] = step.href.slice(1).split('?')[0].split('/');
      if (key === 'task') expect(TASK_BY_ID.has(id),step.href).toBe(true);
      else if (key === 'unit') expect(units.has(id),step.href).toBe(true);
      else expect(root.has(key),step.href).toBe(true);
    }
  });
  it('adds the continuous section entrance only to the school guide',()=>{
    for(const topic of R01_TOPICS)
      expect(guidePage(topic.id).includes('data-r01-section-entry href="#section-lab"')).toBe(topic.id==='school');
  });
  it('adds the cube-net trace link only to the net guide',()=>{
    for(const topic of R01_TOPICS)
      expect(guidePage(topic.id).includes('data-r01-net-trace-entry href="#net-atlas"')).toBe(topic.id==='net');
  });
  it('adds the projection observation link only to the blocks guide',()=>{
    for(const topic of R01_TOPICS){
      expect(guidePage(topic.id).includes('data-r01-projection-entry href="#projection-lab"')).toBe(topic.id==='blocks');
      expect(guidePage(topic.id).includes('data-r01-reconstruction-entry href="#reconstruction"')).toBe(topic.id==='blocks');
    }
  });
  it('offers the optional workshop only for relevant topics', () => {
    const expected: Record<string,string[]> = {lines:['points','lines'],compose:['compose'],fold:['fold']};
    for (const topic of R01_TOPICS) {
      const links = [...guidePage(topic.id).matchAll(/href="\.\/r01-workshop\/index\.html\?mode=([^"]+)"/g)].map(match=>match[1]);
      expect(links).toEqual(expected[topic.id] ?? []);
    }
  });
  it('offers focused spatial practice only in the existing spatial topics', () => {
    const expected: Record<string,string[]> = {blocks:['count','view'],net:['net']};
    for (const topic of R01_TOPICS) {
      const links = [...guidePage(topic.id).matchAll(/href="\.\/r01-space\/index\.html\?mode=([^"]+)"/g)].map(match=>match[1]);
      expect(links).toEqual(expected[topic.id] ?? []);
    }
  });
  it('exposes the recovered workshops without removing the course or school links', () => {
    expect(guidePage()).toContain('./r01-deep/index.html#r01/guide');
    expect(guidePage()).toContain('./r01-course/index.html');
    for (const [topic, mode] of Object.entries(DEEP_MODE_BY_TOPIC)) {
      expect(R01_TOPICS.some(t=>t.id===topic)).toBe(true);
      expect(guidePage(topic)).toContain('./r01-deep/index.html#r01/'+mode);
      expect(guidePage(topic)).toContain('./r01-deep/index.html#r01/guide');
    }
    expect(guidePage('school')).not.toContain('./r01-deep/');
  });
  it('offers every additional course step only in its mapped topic while preserving the primary URL',()=>{
    for (const topic of R01_TOPICS) {
      const html=guidePage(topic.id), steps=TOPIC_STEPS[topic.id] ?? [];
      const choices=[...html.matchAll(/data-r01-step-choice="([^"]+)" href="([^"]+)"/g)].map(m=>[m[1],m[2]]);
      expect(choices).toEqual(steps.slice(1).map(step=>[step,'./r01-course/index.html?topic='+topic.id+'&amp;step='+step]));
      expect(html).toContain('data-r01-start="'+topic.id+'" href="'+(topic.id==='school'?'#courses':'./r01-course/index.html?topic='+topic.id)+'"');
    }
  });
  it('exposes one mixed geometry challenge on each of the three intended guides only',()=>{
    for(const topic of R01_TOPICS){
      const html=guidePage(topic.id),count=(html.match(/data-r01-mix[> ]/g)??[]).length;
      expect(count).toBe(['left-right','rotate','mirror'].includes(topic.id)?1:0);
    }
  });
  it('offers a quick jump only when the corresponding exercise exists, with child-readable labels',()=>{
    const destinations=[
      ['worked','data-r01-mini='],['quiz','data-r01-quiz='],['mixed','data-r01-mix>'],
      ['paper','data-r01-paper-cycle>'],['options','data-r01-options>'],
    ] as const;
    for(const topic of R01_TOPICS){
      const html=guidePage(topic.id);
      expect(html.match(/data-r01-guide-jump-menu/g)).toHaveLength(1);
      for(const [id,target] of destinations){
        expect(html.includes('data-r01-guide-jump="'+id+'"')).toBe(html.includes(target));
      }
      const labels=[...html.matchAll(/data-r01-guide-jump="[^"]+">([^<]+)<\/button>/g)].map(m=>m[1]);
      expect(labels.length).toBeGreaterThan(0);
      expect(labels.every(label=>!/[\p{Script=Han}々]/u.test(label))).toBe(true);
    }
    expect(guidePage()).not.toContain('data-r01-guide-jump-menu');
  });
  it('preserves nine optional topics and three voluntary activities per topic', () => {
    expect(new Set(R01_TOPICS.map(t=>t.id)).size).toBe(9);
    for (const topic of R01_TOPICS) {
      expect(topic.steps).toHaveLength(3);
      expect(guidePage(topic.id)).toContain('実物でも');
      expect(guidePage(topic.id)).toContain('おうちの方・先生へ');
    }
    for (const [unit,id] of Object.entries(GUIDE_UNIT_TOPICS)) {
      expect(LESSON_THEMES.some(t=>t.id===unit)).toBe(true);
      expect(guideEntry(unit)).toContain('#check/'+id);
    }
    expect(guidePage('invalid')).toContain('data-r01-guide="index"');
  });
});
