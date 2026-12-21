import {it,expect} from 'vitest';
import {Drivetrain,engineTorque,splitLsd} from '../src/physics/Drivetrain';
it('conserves axle torque and biases toward slower wheel',()=>{const t=splitLsd(1000,30,10);expect(t.left+t.right).toBeCloseTo(1000);expect(t.right).toBeGreaterThan(t.left);});
it('limits engine torque at redline',()=>{expect(engineTorque(4500)).toBe(367);expect(engineTorque(7600)).toBe(0);});
it('engages clutch and produces launch torque',()=>{const d=new Drivetrain();let peak=0;for(let i=0;i<240;i++){const t=d.step(1/120,1,0,0);peak=Math.max(peak,t.left+t.right);}expect(peak).toBeGreaterThan(100);expect(d.rpm).toBeLessThanOrEqual(7600);d.reset();expect(d.gear).toBe(1);});
