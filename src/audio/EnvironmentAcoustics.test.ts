import {tunnelBlend,CHUNK} from '../world/ExpresswayProfile';
import {describe,it,expect} from 'vitest';
import {acousticZones,environmentImpulse,type AcousticZone} from './SpatialAudio';
describe('external environment acoustics',()=>{
 it('generates deterministic finite stereo responses at supported rates',()=>{
  for(const rate of [44100,48000,96000])for(const zone of Object.keys(acousticZones) as AcousticZone[]){
   const [l,r]=environmentImpulse(rate,zone);
   expect(l.length).toBe(Math.ceil(rate*acousticZones[zone].rt60));
   expect(r.length).toBe(l.length);
   expect(l.every(Number.isFinite)&&r.every(Number.isFinite)).toBe(true);
   expect(l.some((v,i)=>v!==r[i])).toBe(zone!=='open');
   expect(l.some(v=>Math.abs(v)>0)).toBe(zone!=='open');
  for(const channel of [l,r])expect(channel.reduce((sum,v)=>sum+v*v,0)).toBeCloseTo(zone==='open'?0:.64,5);
   expect(environmentImpulse(rate,zone)[0]).toEqual(l);
  }
 },20000);
 it('keeps open road dry and tunnel reflections strongest',()=>{
  expect(acousticZones.open.wet).toBe(0);
  expect(acousticZones.tunnel.wet).toBeGreaterThan(acousticZones.urban.wet);
 });
});

describe('tunnel portal geometry',()=>{
 it('blends smoothly at both portals and repeats along the road',()=>{
  const entry=5*CHUNK,exit=8*CHUNK;
  expect(tunnelBlend(entry-80)).toBe(0);
  expect(tunnelBlend(entry)).toBeCloseTo(.5);
  expect(tunnelBlend(entry+80)).toBe(1);
  expect(tunnelBlend(exit-80)).toBe(1);
  expect(tunnelBlend(exit)).toBeCloseTo(.5);
  expect(tunnelBlend(exit+80)).toBe(0);
  for(let s=-2000;s<4000;s+=17){
   expect(tunnelBlend(s)).toBeGreaterThanOrEqual(0);
   expect(tunnelBlend(s)).toBeLessThanOrEqual(1);
   expect(tunnelBlend(s+12*CHUNK)).toBeCloseTo(tunnelBlend(s));
  }
 });
});
