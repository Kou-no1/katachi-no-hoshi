import {describe, it, expect} from 'vitest';
import {Ray, Vector3} from 'three';
import {pickBlockColumn} from './block-picking';

describe('三面図の模型から列を選ぶ', () => {
  const down = (x:number, z:number) => new Ray(new Vector3(x,10,z), new Vector3(0,-1,0));
  it('maps all nine floor cells from back left to front right', () => {
    for (let i=0; i<9; i++) {
      const x = i%3, z = Math.floor(i/3);
      expect(pickBlockColumn(down(x-1,z-1), [])).toBe(i);
      expect(pickBlockColumn(down(x-1,z-1), [{x,y:0,z}])).toBe(i);
    }
  });
  it('picks the first visible face regardless of array order or the floor behind it', () => {
    const blocks = [{x:0,y:0,z:0},{x:0,y:0,z:2},{x:1,y:0,z:2}];
    const front = new Ray(new Vector3(-1,.5,10),new Vector3(0,0,-1));
    const side = new Ray(new Vector3(10,.5,1),new Vector3(-1,0,0));
    expect(pickBlockColumn(front,blocks)).toBe(6);
    expect(pickBlockColumn(front,blocks.slice().reverse())).toBe(6);
    expect(pickBlockColumn(side,blocks)).toBe(7);
    expect(pickBlockColumn(new Ray(new Vector3(-1,2,4),new Vector3(0,-.5,-1).normalize()),blocks)).toBe(6);
  });
  it('ignores taps outside, below and parallel to an empty board', () => {
    expect(pickBlockColumn(down(-1.51,0),[])).toBeNull();
    expect(pickBlockColumn(down(0,1.51),[])).toBeNull();
    expect(pickBlockColumn(new Ray(new Vector3(0,-2,0),new Vector3(0,1,0)),[{x:1,y:0,z:1}])).toBeNull();
    expect(pickBlockColumn(new Ray(new Vector3(0,1,10),new Vector3(0,0,-1)),[])).toBeNull();
  });
});
