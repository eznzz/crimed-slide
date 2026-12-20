import {it,expect} from 'vitest';
import {gripCurve,tireForces} from '../src/physics/TireModel';
import {relaxSlip,steeringTarget} from '../src/physics/Handling';
it('has a peak and lower sliding grip',()=>{expect(gripCurve(1,.72)).toBeCloseTo(1);expect(gripCurve(5,.72)).toBeCloseTo(.72);});
it('wet sliding grip is lower and forces oppose lateral slip',()=>{const dry=tireForces(1,.3,3000,.7,0),wet=tireForces(1,.3,3000,.7,1);expect(wet.lateral).toBeLessThan(0);expect(Math.hypot(wet.longitudinal,wet.lateral)).toBeLessThan(Math.hypot(dry.longitudinal,dry.lateral));});
it('relaxation is timestep consistent',()=>{const a=relaxSlip(0,1,1/60,10,.2);const b=relaxSlip(relaxSlip(0,1,1/120,10,.2),1,1/120,10,.2);expect(a).toBeCloseTo(b);});
it('retains symmetric countersteer authority',()=>{expect(steeringTarget(1,35)).toBeGreaterThan(.5);expect(steeringTarget(-1,35)).toBeCloseTo(-steeringTarget(1,35));});
