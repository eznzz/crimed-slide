import {it,expect} from 'vitest';import {perspective,tireAudio,reflectionImpulse} from '../src/audio/SpatialAudio';
it('distinguishes cockpit and hood',()=>{expect(perspective(4).hz[0]).toBeLessThan(perspective(0).hz[0]);});
it('tire sound follows load, motion and wetness',()=>{expect(tireAudio(1,1,0,20,0).gain).toBe(0);expect(tireAudio(1,1,3500,0,0).gain).toBe(0);expect(tireAudio(1,1,3500,20,1).gain).toBeLessThan(tireAudio(1,1,3500,20,0).gain);});
it('generates deterministic finite stereo reflections',()=>{for(const rate of [44100,48000]){const [l,r]=reflectionImpulse(rate);expect(l.length).toBe(Math.round(rate*.85));expect(l).not.toEqual(r);expect(l).toEqual(reflectionImpulse(rate)[0]);expect(l.every(Number.isFinite)).toBe(true);}});
