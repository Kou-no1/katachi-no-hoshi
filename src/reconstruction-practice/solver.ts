import type {Block} from '../geometry/blocks';

export type Heights = readonly (readonly [number,number,number])[];
export const total = (h: Heights) => h.flat().reduce((a,b)=>a+b,0);
export const toBlocks = (h: Heights): Block[] => h.flatMap((row,z) =>
  row.flatMap((n,x)=>Array.from({length:n},(_,y)=>({x,y,z}))));
export function toHeights(blocks: readonly Block[]): Heights {
  const rows: [number,number,number][] = [[0,0,0],[0,0,0],[0,0,0]];
  for (const {x,y,z} of blocks) rows[z][x]++;
  return rows;
}
export function profile(h: Heights) {
  const front = [0,1,2].map(x=>Math.max(...h.map(row=>row[x])));
  const side = h.map(row=>Math.max(...row)); // z increases from back to front
  return {front,side,limit:(x:number,z:number)=>Math.min(front[x],side[z])};
}
export function solve(h: Heights) {
  const goal=profile(h);
  const work:[number,number,number][]=[[0,0,0],[0,0,0],[0,0,0]];
  const solutions:Heights[]=[];
  function visit(i:number): void {
    if(i===9){
      const p=profile(work);
      if(p.front.every((n,x)=>n===goal.front[x]) && p.side.every((n,z)=>n===goal.side[z]))
        solutions.push(work.map(row=>[...row]));
      return;
    }
    const x=i%3,z=Math.floor(i/3);
    if(!h[z][x]) return visit(i+1);
    for(let n=1;n<=goal.limit(x,z);n++){
      work[z][x]=n;
      visit(i+1);
    }
  }
  visit(0);
  solutions.sort((a,b)=>total(a)-total(b));
  return {solutions,min:total(solutions[0]),max:total(solutions[solutions.length-1])};
}
