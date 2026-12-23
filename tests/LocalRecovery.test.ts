import {describe,it,expect} from 'vitest';
import {VehiclePhysics} from '../src/physics/VehiclePhysics';
describe('local recovery',()=>{it('preserves pose and resets motion and interpolation',()=>{const p=new VehiclePhysics();Object.assign(p.state,{x:12,z:-400,yaw:.7,vx:8,vz:-20,yawRate:2});p.reset(true);expect(p.state).toEqual({x:12,z:-400,yaw:.7,vx:0,vz:0,yawRate:0});expect(p.previous).toEqual(p.state);p.reset();expect(p.state.z).toBe(0);});});
