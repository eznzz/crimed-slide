import {it,expect} from 'vitest';
import {Suspension} from '../src/physics/Suspension';
import {vehicleSpec} from '../src/vehicle/VehicleSpec';
it('conserves total normal load and transfers rearward under acceleration',()=>{const s=new Suspension();for(let i=0;i<240;i++)s.step(1/120,5,0);expect(s.loads.RL+s.loads.RR).toBeGreaterThan(vehicleSpec.mass*9.81*(1-vehicleSpec.frontWeightFraction));expect(Object.values(s.loads).reduce((a,b)=>a+b,0)).toBeCloseTo(vehicleSpec.mass*9.81);});
it('loads outside wheels during rightward acceleration',()=>{const s=new Suspension();for(let i=0;i<240;i++)s.step(1/120,0,5);expect(s.loads.FL).toBeGreaterThan(s.loads.FR);expect(s.roll).toBeGreaterThan(0);s.reset();expect(s.roll).toBe(0);});
it('remains finite with nonnegative loads under hard braking',()=>{const s=new Suspension();for(let i=0;i<600;i++)s.step(1/120,-10,8);expect(Object.values(s.loads).every(v=>Number.isFinite(v)&&v>=0)).toBe(true);expect(s.pitch).toBeLessThan(0);});
