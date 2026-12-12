import { describe,it,expect } from 'vitest';
import { MINI_TOPICS, TURN_SHAPE, TURN_MARK, cw, MIRROR_POINT, mirrorX, personRight, NET_FACES, NET_OPPOSITE, miniFrame, miniLab, isMiniTopic } from './r01-mini-lab';
describe('R01 worked examples',()=>{
  it('rotates every cell clockwise around the same O without reflection',()=>{
    expect(TURN_SHAPE.map(cw)).toEqual([[2,0],[1,0],[0,0],[0,1]]);
    expect(cw(TURN_MARK)).toEqual([2,0]);
    for(const p of TURN_SHAPE) {
      const q=cw(p);
      expect(q[0]*q[0]+q[1]*q[1]).toBe(p[0]*p[0]+p[1]*p[1]);
      expect(cw(cw(cw(q))).map(n=>n||0)).toEqual([...p]);
    }
  });
  it('mirrors a point across the vertical axis at equal distance',()=>{
    expect(mirrorX(MIRROR_POINT)).toEqual([2,-1]);
    expect(mirrorX(mirrorX(MIRROR_POINT))).toEqual(MIRROR_POINT);
  });
  it('keeps the same person right hand but changes its screen side',()=>{
    expect(personRight(false)).toEqual([1,0]);
    expect(personRight(true)).toEqual([-1,0]);
  });
  it('uses a connected six-square cross net and reciprocal nonadjacent opposites',()=>{
    expect(new Set(NET_FACES.map(f=>f.x+','+f.y)).size).toBe(6);
    expect(NET_OPPOSITE.B).toBe('F');
    for(const face of NET_FACES){
      const opposite=NET_FACES.find(f=>f.name===NET_OPPOSITE[face.name])!;
      expect(NET_OPPOSITE[opposite.name]).toBe(face.name);
      expect(Math.abs(face.x-opposite.x)+Math.abs(face.y-opposite.y)).toBeGreaterThan(1);
    }
    const seen=new Set<string>(['B']);
    for(let i=0;i<6;i++)for(const f of NET_FACES)if(NET_FACES.some(g=>seen.has(g.name)&&Math.abs(f.x-g.x)+Math.abs(f.y-g.y)===1))seen.add(f.name);
    expect(seen.size).toBe(6);
  });
  it('has three distinct steps with accessible descriptions and no unsupported topic markup',()=>{
    for(const topic of MINI_TOPICS){
      expect(miniLab(topic)).toContain('data-r01-mini="'+topic+'"');
      expect(miniLab(topic).match(/data-mini-stage=/g)).toHaveLength(3);
      expect(miniLab(topic)).toContain('data-stage="0"');
      expect(new Set(([0,1,2] as const).map(stage=>miniFrame(topic,stage).svg)).size).toBe(3);
      for(const stage of [0,1,2] as const)expect(miniFrame(topic,stage).svg).toContain('role="img" aria-label="');
    }
    for(const value of ['school','blocks','__proto__','constructor','<script>','']){expect(isMiniTopic(value)).toBe(false);expect(miniLab(value)).toBe('');}
  });
});
