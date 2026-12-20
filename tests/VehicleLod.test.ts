import {it,expect} from 'vitest';
import {selectLod} from '../src/vehicle/VehicleLod';
it('preserves detail in cockpit and full mode',()=>{expect(selectLod(true,1,100,2)).toBe(0);expect(selectLod(false,0,100,2)).toBe(0);});
it('uses hysteresis',()=>{expect(selectLod(true,0,7,0)).toBe(1);expect(selectLod(true,0,23,1)).toBe(2);expect(selectLod(true,0,20,2)).toBe(2);expect(selectLod(true,0,17,2)).toBe(1);});
