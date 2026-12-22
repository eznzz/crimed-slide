import {describe,it,expect} from 'vitest';
import {junctionFurniture,goreHatches} from './JunctionFurniture';
import {junctionDeck} from './JunctionDeck';
const spec={start:0,diverge:160,cruise:320,merge:160,offset:-18};
describe('junction furniture',()=>{
  it('omits inner barriers at both noses',()=>{
    for(const s of [0,1,639,640]) expect(junctionFurniture(spec,s).innerBarriers).toEqual([]);
    expect(junctionFurniture(spec,320).innerBarriers).toEqual(junctionDeck(spec,320).gore);
  });
  it('keeps hatch endpoints inside the gore and stations globally aligned',()=>{
    const h=goreHatches(spec,0,640);
    expect(h.length).toBeGreaterThan(0);
    for(const line of h){
      expect(line[0].s%4).toBe(0);
      for(const p of line){
        const [a,b]=junctionDeck(spec,p.s).gore;
        expect(p.o).toBeGreaterThan(a);
        expect(p.o).toBeLessThan(b);
      }
    }
    expect([...goreHatches(spec,0,160),...goreHatches(spec,160,640)]).toEqual(h);
  });
  it('retains the through-lane divider for mirrored exits',()=>{
    expect(junctionFurniture(spec,320).laneDivider).toBeCloseTo(1.625);
    expect(junctionFurniture({...spec,offset:18},320).laneDivider).toBeCloseTo(-1.625);
  });
});
