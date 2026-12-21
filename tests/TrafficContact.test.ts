import {it,expect} from 'vitest';import {resolveTrafficContact} from '../src/world/TrafficContact';
it('separates overlapping cars and resolves closing speed',()=>{const q={x:0,z:3,yaw:0,vx:0,vz:-30,yawRate:0};expect(resolveTrafficContact(q,4,2,{x:0,z:0,yaw:0},4,2,20)).toBeCloseTo(10);expect(q.z).toBeGreaterThan(4);expect(q.vz).toBeGreaterThan(-20);});
it('does not contact adjacent lanes',()=>{const q={x:3.7,z:0,yaw:0,vx:0,vz:-30,yawRate:0};expect(resolveTrafficContact(q,4,2,{x:0,z:0,yaw:0},4,2,20)).toBe(0);expect(q.x).toBe(3.7);});
