import {describe,it,expect} from 'vitest';
import {junctionDeck} from './JunctionDeck';
import {MAIN_HALF_WIDTH,LANE_WIDTH,SHOULDER} from './RoadCrossSection';
const spec={start:0,diverge:160,cruise:320,merge:160,offset:-18};
describe('junction deck partition',()=>{
  it('partitions the original deck without a missing lane at either end',()=>{
    for(const s of [0,640]){
      const d=junctionDeck(spec,s);
      expect(d.exit[0]).toBeCloseTo(-MAIN_HALF_WIDTH);
      expect(d.exit[1]).toBeCloseTo(d.main[0]);
      expect(d.main[1]).toBeCloseTo(MAIN_HALF_WIDTH);
      expect(d.gore[0]).toBeCloseTo(d.gore[1]);
    }
  });
  it('keeps mainline, exit and gore ordered throughout the junction',()=>{
    for(let s=0;s<=640;s++){
      const d=junctionDeck(spec,s);
      expect(d.exit[0]).toBeLessThan(d.exit[1]);
      expect(d.exit[1]).toBeLessThanOrEqual(d.main[0]+1e-10);
      expect(d.gore[0]).toBe(d.exit[1]);
      expect(d.gore[1]).toBe(d.main[0]);
      const mirror=junctionDeck({...spec,offset:18},s);
      expect(mirror.main[0]).toBeCloseTo(-d.main[1]);
      expect(mirror.exit[1]).toBeCloseTo(-d.exit[0]);
    }
  });
  it('provides two mainline lanes and a one-lane exit with shoulders at full separation',()=>{
    const d=junctionDeck(spec,320);
    expect(d.main[1]-d.main[0]).toBeCloseTo(2*LANE_WIDTH+2*SHOULDER);
    expect(d.exit[1]-d.exit[0]).toBeCloseTo(LANE_WIDTH+2*SHOULDER);
  });
});
