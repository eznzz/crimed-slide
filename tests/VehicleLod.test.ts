import {it,expect} from 'vitest';
import {selectLod} from '../src/vehicle/VehicleLod';
it('preserves detail in cockpit and full mode',()=>{expect(selectLod(true,1,100,2)).toBe(0);expect(selectLod(false,0,100,2)).toBe(0);});
it('uses hysteresis',()=>{expect(selectLod(true,0,7,0)).toBe(1);expect(selectLod(true,0,23,1)).toBe(2);expect(selectLod(true,0,20,2)).toBe(2);expect(selectLod(true,0,17,2)).toBe(1);});

import {Group} from 'three';
import {VehicleLod} from '../src/vehicle/VehicleLod';
it('switches body only and preserves original visibility',async()=>{const body=new Group(),original=new Group(),hidden=new Group(),l1=new Group(),l2=new Group();hidden.visible=false;body.add(original,hidden);const lod=new VehicleLod(body);lod.prepare(async n=>n===1?l1:l2);lod.update(true,0,7);await Promise.resolve();lod.update(true,0,7);expect(original.visible).toBe(false);expect(l1.visible).toBe(true);lod.update(true,1,7);expect(original.visible).toBe(true);expect(hidden.visible).toBe(false);expect(l1.visible).toBe(false);});

it('loads only requested levels and deduplicates requests',async()=>{const body=new Group(),lod=new VehicleLod(body),calls:number[]=[];lod.prepare(async n=>{calls.push(n);return new Group();});lod.update(true,1,7);expect(calls).toEqual([]);lod.update(true,0,7);lod.update(true,0,7);expect(calls).toEqual([1]);await Promise.resolve();lod.update(true,0,7);lod.update(true,0,25);expect(calls).toEqual([1,2]);});
