import { describe,it,expect } from 'vitest';
import { NET_FACES, NET_OPPOSITE } from './r01-mini-lab';
import { QUIZ_TOPICS, miniQuestions, miniQuiz, quizFigure, turnPoint, reflectedPoint, handPoint, STRIP_FACES, STRIP_OPPOSITE, completePractice, completedPracticeCount, nextUnfinishedPractice } from './r01-mini-quiz';
describe('R01 mini quiz geometry',()=>{
  it('calculates clockwise, counterclockwise and half turns around the specified origin',()=>{
    expect(turnPoint([0,-2],[0,0],1)).toEqual([2,0]);
    expect(turnPoint([2,-1],[0,0],3)).toEqual([-1,-2]);
    expect(turnPoint([-1,-1],[1,0],2)).toEqual([3,1]);
    expect(miniQuestions('rotate')[2].choices[0].label).toBe('O から みぎ 2マス、した 1マス');
    for(const origin of [[0,0],[1,-1]] as const)for(const p of [[-2,1],[1,2],[0,0]] as const){
      for(const turns of [1,2,3]){const q=turnPoint(p,origin,turns);expect((q[0]-origin[0])**2+(q[1]-origin[1])**2).toBe((p[0]-origin[0])**2+(p[1]-origin[1])**2);}
      expect(turnPoint(p,origin,4)).toEqual(p);
    }
  });
  it('reflects across both axes and a displaced line',()=>{
    expect(reflectedPoint([-2,-1],'x',0)).toEqual([2,-1]);
    expect(reflectedPoint([1,-2],'y',0)).toEqual([1,2]);
    expect(reflectedPoint([-1,1],'x',1)).toEqual([3,1]);
    for(const axis of ['x','y'] as const)for(const offset of [-1,0,1]){
      const p=[-2,1] as const;expect(reflectedPoint(reflectedPoint(p,axis,offset),axis,offset)).toEqual(p);
    }
  });
  it('uses the person’s hand rather than the screen side',()=>{
    expect(handPoint(0,'right')).toEqual([2,0]);
    expect(handPoint(2,'right')).toEqual([-2,0]);
    expect(handPoint(1,'left')).toEqual([0,-2]);
    expect(handPoint(3,'left')).toEqual([0,2]);
    expect(miniQuestions('left-right')[0].choices.map(c=>c.label)).toEqual(['がめんの ひだり','がめんの みぎ','がめんの した']);
  });
  it('folds both authored nets into six distinct normals with the declared opposite pairs',()=>{
    type V=readonly [number,number,number];
    type F={name:string;x:number;y:number};
    type B={u:V;v:V;n:V};
    const neg=(p:V):V=>[-p[0]||0,-p[1]||0,-p[2]||0];
    function fold(faces:readonly F[],opposites:Readonly<Record<string,string>>){
      const start=faces.find(f=>f.name==='B')!;
      const map=new Map<string,B>([['B',{u:[1,0,0],v:[0,1,0],n:[0,0,1]}]]);
      const queue=[start];
      while(queue.length){
        const face=queue.shift()!,b=map.get(face.name)!;
        for(const other of faces){
          const dx=other.x-face.x,dy=other.y-face.y;
          if(Math.abs(dx)+Math.abs(dy)!==1)continue;
          const next:B=dx===1?{u:neg(b.n),v:b.v,n:b.u}:dx===-1?{u:b.n,v:b.v,n:neg(b.u)}:dy===1?{u:b.u,v:neg(b.n),n:b.v}:{u:b.u,v:b.n,n:neg(b.v)};
          if(map.has(other.name))expect(map.get(other.name)).toEqual(next);
          else{map.set(other.name,next);queue.push(other);}
        }
      }
      expect(map.size).toBe(6);expect(new Set([...map.values()].map(b=>b.n.join(','))).size).toBe(6);
      for(const [name,b] of map)expect(map.get(opposites[name])?.n).toEqual(neg(b.n));
    }
    fold(NET_FACES,NET_OPPOSITE);fold(STRIP_FACES,STRIP_OPPOSITE);
  });
  it('provides twenty-four distinct three-choice questions with independently reviewed answer keys',()=>{
    const expected={'left-right':['B','C','A'],rotate:['B','C','A'],mirror:['A','C','B'],net:['B','C','A'],lines:['B','C','A'],compose:['B','A','C'],fold:['A','B','C'],blocks:['B','C','A']};
    for(const topic of QUIZ_TOPICS){
      const qs=miniQuestions(topic);expect(qs).toHaveLength(3);expect(qs.map(q=>q.correct)).toEqual(expected[topic]);
      for(const q of qs){
        expect(q.choices.map(c=>c.id)).toEqual(['A','B','C']);expect(new Set(q.choices.map(c=>c.label)).size).toBe(3);
        const initial=quizFigure(q),revealed=quizFigure(q,q.correct,true);
        expect(initial).toContain('role="img"');expect(initial).not.toContain('正解は');expect(revealed).toContain('正解は'+q.correct);
        expect(initial).not.toEqual(revealed);
      }
      expect(miniQuiz(topic).match(/data-quiz-level=/g)).toHaveLength(3);
    }
    for(const topic of ['school','constructor','__proto__',''])expect(miniQuiz(topic)).toBe('');
  });
});

describe('R01 session-only practice trail',()=>{
  it('counts each of the nine conditions once and recommends an unfinished drawing in skill order',()=>{
    let mask=0;
    expect(completedPracticeCount(mask)).toBe(0);
    expect(nextUnfinishedPractice(mask,0,0)).toBeUndefined();
    for(let level=0;level<3;level++)for(let variant=0;variant<3;variant++){
      mask=completePractice(mask,level,variant);
      expect(completedPracticeCount(mask)).toBe(level*3+variant+1);
      expect(completePractice(mask,level,variant)).toBe(mask);
      const next=level*3+variant+1;
      expect(nextUnfinishedPractice(mask,level,variant)).toEqual(next===9?undefined:{level:Math.floor(next/3),variant:next%3});
    }
  });
  it('skips completed drawings, wraps to earlier gaps and validates the finite position',()=>{
    let mask=completePractice(0,2,2);
    expect(nextUnfinishedPractice(mask,2,2)).toEqual({level:0,variant:0});
    mask=completePractice(mask,0,0);
    mask=completePractice(mask,0,1);
    expect(nextUnfinishedPractice(mask,2,2)).toEqual({level:0,variant:2});
    expect(nextUnfinishedPractice(mask,1,1)).toBeUndefined();
    expect(()=>completePractice(0,3,0)).toThrow(RangeError);
    expect(()=>completePractice(0,0,-1)).toThrow(RangeError);
    expect(()=>nextUnfinishedPractice(0,0,.5)).toThrow(RangeError);
  });
  it('starts at zero without exposing answers or claiming mastery',()=>{
    for(const topic of QUIZ_TOPICS){
      const html=miniQuiz(topic);
      expect(html).toContain('data-completed="0"');
      expect(html).toContain('data-quiz-trail-next hidden');
      expect(html).toContain('ヒントを つかった ずも ふくむよ');
      expect(html).not.toContain('正解は');
    }
  });
});
