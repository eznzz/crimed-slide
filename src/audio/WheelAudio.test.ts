import {describe,it,expect} from 'vitest';
import {contactAudio} from './WheelAudio';
describe('wheel contact audio',()=>{
 const a=(speed:number,slip=0,load=3500,active=true)=>contactAudio(speed,slip,0,load,.85,0,active);
 it('silences stopped, unloaded and inactive wheels',()=>{expect(a(0,1).skid).toBe(0);expect(a(0).road).toBe(0);expect(a(100,1,0).skid).toBe(0);expect(a(100,1,3500,false).road).toBe(0);});
 it('tracks rolling speed and slip independently',()=>{expect(a(100).road).toBeGreaterThan(a(20).road);expect(a(100).skid).toBe(0);expect(a(100,.7).skid).toBeGreaterThan(0);});
});
