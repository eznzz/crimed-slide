import {it,expect} from 'vitest';
import * as T from 'three';
import {wheelCalibration} from '../src/vehicle/WheelCalibration';
import {VehicleRig} from '../src/vehicle/VehicleRig';
it('keeps calibrated hub axis invariant through rotation',()=>{const r=new VehicleRig();for(const id of ['FL','FR','RL','RR'] as const){const a=wheelCalibration(id).axis;const w=r.wheels.get(id)!;w.axis.copy(a);r.setWheelPose(id,.2,2.4);expect(a.clone().applyQuaternion(w.spin.quaternion).distanceTo(a)).toBeLessThan(1e-8);expect(new T.Vector3().applyQuaternion(w.spin.quaternion).length()).toBe(0);}});
it('preserves mirrored front camber',()=>{expect(wheelCalibration('FL').axis.y).toBeCloseTo(-wheelCalibration('FR').axis.y);expect(Math.abs(wheelCalibration('FL').axis.y)).toBeGreaterThan(.18);});
