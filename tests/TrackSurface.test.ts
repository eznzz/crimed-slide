import {expect,test} from 'vitest';
import {sampleTrack,sampleHandlingTrack,TRACK_WIDTH,TRACK_LENGTH} from '../src/world/TrackSurface';
test('dry asphalt is deterministic and has no standing water',()=>{
 for(const x of [-50,0,50])for(const z of [-80,0,80]){
 const s=sampleTrack(x,z);expect(s).toEqual(sampleTrack(x,z));expect(s.wetness).toBe(0);expect(s.waterDepth).toBe(0);expect(s.friction).toBeCloseTo(.95);expect(s.roughness).toBeCloseTo(.85);
 }
});
test('dry off-track surface has lower grip',()=>{
 for(const [x,z] of [[TRACK_WIDTH/2+.01,0],[0,TRACK_LENGTH/2+.01],[-TRACK_WIDTH/2-.01,0]]){
 const s=sampleTrack(x,z);expect(s.friction).toBe(.55);expect(s.friction).toBeLessThan(sampleTrack(0,0).friction);expect(s.wetness).toBe(0);expect(s.waterDepth).toBe(0);
 }
});

test('legacy wet handling remains independent of dry visuals',()=>{const handling=sampleHandlingTrack(0,0);expect(handling.wetness).toBeCloseTo(.72);expect(handling.friction).toBeCloseTo(.734);expect(sampleTrack(0,0).wetness).toBe(0);expect(sampleHandlingTrack(51,0).friction).toBe(.42);});
