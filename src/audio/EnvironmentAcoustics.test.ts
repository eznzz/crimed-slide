import {describe,it,expect} from 'vitest';
import {acousticZones,environmentImpulse,type AcousticZone} from './SpatialAudio';
describe('external environment acoustics',()=>{
 it('generates deterministic finite stereo responses at supported rates',()=>{
  for(const rate of [44100,48000,96000])for(const zone of Object.keys(acousticZones) as AcousticZone[]){
   const [l,r]=environmentImpulse(rate,zone);
   expect(l.length).toBe(Math.ceil(rate*acousticZones[zone].rt60));
   expect(r.length).toBe(l.length);
   expect(l.every(Number.isFinite)&&r.every(Number.isFinite)).toBe(true);
   expect(l.some((v,i)=>v!==r[i])).toBe(true);
   expect(l.some(v=>Math.abs(v)>0)).toBe(true);
   expect(environmentImpulse(rate,zone)[0]).toEqual(l);
  }
 });
 it('keeps open road dry and tunnel reflections strongest',()=>{
  expect(acousticZones.open.wet).toBe(0);
  expect(acousticZones.tunnel.wet).toBeGreaterThan(acousticZones.urban.wet);
 });
});
