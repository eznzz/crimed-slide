import {describe,it,expect} from 'vitest';
import {sampleJunction} from './JunctionAlignment';
const spec={start:100,diverge:160,cruise:320,merge:160,offset:-18};
describe('junction alignment',()=>{
  it('joins mainline and plateau with zero lateral derivatives',()=>{
    for(const [s,offset] of [[100,0],[260,-18],[580,-18],[740,0]]){
      const p=sampleJunction(spec,s);
      expect(p.offset).toBeCloseTo(offset);
      expect(p.slope).toBeCloseTo(0);
      expect(p.curvature).toBeCloseTo(0);
    }
  });
  it('is monotonic on each taper and mirrors on the opposite side',()=>{
    for(let s=101;s<260;s++){
      const p=sampleJunction(spec,s);
      expect(p.slope).toBeLessThan(0);
      expect(sampleJunction({...spec,offset:18},s).offset).toBeCloseTo(-p.offset);
    }
    for(let s=581;s<740;s++) expect(sampleJunction(spec,s).slope).toBeGreaterThan(0);
  });
  it('returns mainline outside junction and rejects invalid geometry',()=>{
    expect(sampleJunction(spec,0).offset).toBe(0);
    expect(sampleJunction(spec,800).offset).toBe(0);
    expect(()=>sampleJunction({...spec,merge:0},200)).toThrow();
  });
});
