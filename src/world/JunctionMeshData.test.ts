import {describe,it,expect} from 'vitest';
import {junctionMeshData} from './JunctionMeshData';
const spec={start:0,diverge:160,cruise:320,merge:160,offset:-18};
const point=(s:number,o:number)=>({x:o,y:0,z:-s});
describe('junction mesh assembly',()=>{
  it('assembles two pavement strips with matching chunk seams',()=>{
    const a=junctionMeshData(spec,0,160,point),b=junctionMeshData(spec,160,320,point);
    expect(a.pavement.length).toBe(2);
    for(let i=0;i<2;i++){
      expect(a.pavement[i].position.slice(-6)).toEqual(b.pavement[i].position.slice(0,6));
      expect(a.pavement[i].uv.slice(-4)).toEqual(b.pavement[i].uv.slice(0,4));
      expect(a.pavement[i].normal.slice(-6)).toEqual(b.pavement[i].normal.slice(0,6));
    }
  });
  it('keeps through-lane paint above the pavement',()=>{
    const a=junctionMeshData(spec,0,160,point);
    expect(a.markings.length).toBe(10);
    for(const m of a.markings) for(let i=1;i<m.position.length;i+=3) expect(m.position[i]).toBeCloseTo(.02);
  });
  it('rejects geometry outside the junction',()=>{
    expect(()=>junctionMeshData(spec,-1,160,point)).toThrow();
  });
});
