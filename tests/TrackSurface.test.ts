import {it,expect} from 'vitest';
import {sampleTrack} from '../src/world/TrackSurface';
it('is deterministic and bounded',()=>{for(let x=-50;x<=50;x+=3)for(let z=-80;z<=80;z+=3){const s=sampleTrack(x,z);expect(s).toEqual(sampleTrack(x,z));expect(s.wetness).toBeGreaterThanOrEqual(.35);expect(s.friction).toBeGreaterThan(0);expect(s.waterDepth).toBeGreaterThanOrEqual(0);}});
it('uses distinct off-track grip',()=>{expect(sampleTrack(51,0).friction).toBe(.42);expect(sampleTrack(0,0).friction).toBeGreaterThan(.42);});
