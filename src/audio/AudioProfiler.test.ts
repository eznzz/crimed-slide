import {describe,it,expect} from 'vitest';
import {AudioProfiler} from './AudioProfiler';
describe('audio profiler',()=>{it('aggregates and resets timing windows',()=>{const p=new AudioProfiler();p.record('update',1);p.record('update',3);p.record('traffic',2);expect(p.snapshot()).toEqual({update:{calls:2,meanMs:2,maxMs:3},traffic:{calls:1,meanMs:2,maxMs:2}});expect(p.snapshot().update.calls).toBe(0);});it('limits reporting cadence',()=>{const p=new AudioProfiler();expect(p.due(100)).toBe(false);expect(p.due(2099)).toBe(false);expect(p.due(2100)).toBe(true);});});
