import {describe,it,expect} from 'vitest';import {weights,playbackRate,smoothLoop,periodicWave,seamWeights,SUPRA_VOICES,supraRate} from '../src/audio/EngineBank';
describe('engine bank',()=>{const c=[930,1950,4050,7050];it('selects anchors and clamps endpoints',()=>{expect(weights(850,c)).toEqual([1,0,0,0]);expect(weights(7600,c)).toEqual([0,0,0,1]);expect(weights(1950,c)[1]).toBeCloseTo(1);});it('crossfades adjacent layers at constant power',()=>{for(let rpm=850;rpm<=7600;rpm+=17){const w=weights(rpm,c);expect(w.reduce((s,x)=>s+x*x,0)).toBeCloseTo(1);expect(w.filter(x=>x>1e-8).length).toBeLessThanOrEqual(2);}});});
it('accelerates anchor playback',()=>{expect(playbackRate(1950,1950)).toBeCloseTo(1.35);});
it('crossfades loop seam without changing boundary samples',()=>{const x=Float32Array.from({length:100},(_,i)=>i);const y=smoothLoop(x,20);expect(y.length).toBe(80);expect(y[0]).toBe(20);expect(y[79]).toBe(19);expect(y[60]).toBe(80);});

it('extracts finite phase-stable engine cycle',()=>{const x=Float32Array.from({length:4800},(_,i)=>Math.sin(i*2*Math.PI/240));const y=periodicWave(x,48000,6000);expect(y.length).toBe(240);expect(y.every(Number.isFinite)).toBe(true);expect(Math.max(...y)-Math.min(...y)).toBeGreaterThan(1);});

it('four offset voices preserve normalized seam gain',()=>{for(let k=0;k<100;k++){const w=seamWeights(Array.from({length:SUPRA_VOICES},(_,i)=>(i/SUPRA_VOICES+k/100)%1));expect(w.reduce((a,b)=>a+b,0)).toBeCloseTo(1);expect(Math.max(...w)).toBeLessThanOrEqual(.501);}});

it('Supra pitch increases eight percent at anchor',()=>{expect(supraRate(3500,3500)).toBeCloseTo(1.08);});
