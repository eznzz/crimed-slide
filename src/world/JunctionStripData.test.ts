import {describe,it,expect} from 'vitest';
import {junctionStripData} from './JunctionStripData';
import {sampleJunction} from './JunctionAlignment';
import {point} from './ExpresswayProfile';
import {transitionSection} from './RoadCrossSection';
const spec={start:0,diverge:160,cruise:320,merge:160,offset:-18};
const edges=(s:number)=>{const o=sampleJunction(spec,s).offset;return [o-2.55,o+2.55] as const;};
describe('junction strip prototype',()=>{
  it('shares exact seam positions, normals and UVs across chunks',()=>{
    const a=junctionStripData(0,160,edges,point),b=junctionStripData(160,320,edges,point);
    expect(a.position.slice(-6)).toEqual(b.position.slice(0,6));
    expect(a.normal.slice(-6)).toEqual(b.normal.slice(0,6));
    expect(a.uv.slice(-4)).toEqual(b.uv.slice(0,4));
  });
  it('supports asymmetric lane tapers and upward winding',()=>{
    const m=junctionStripData(0,160,s=>{const p=transitionSection(3,2,s/160,-1);return [p.left,p.right];},(s,o)=>({x:o,y:0,z:-s}));
    expect(m.position[0]).toBeCloseTo(-5.8);
    expect(m.position[m.position.length-6]).toBeCloseTo(-2.55);
    expect(m.normal[1]).toBeCloseTo(1);
    expect([...m.index.slice(0,6)]).toEqual([0,1,2,2,1,3]);
  });
  it('rejects invalid extent and width',()=>{
    expect(()=>junctionStripData(0,0,edges,point)).toThrow();
    expect(()=>junctionStripData(0,160,()=>[1,0],point)).toThrow();
  });
});
