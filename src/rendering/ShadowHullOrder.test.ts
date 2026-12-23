import {describe,it,expect} from 'vitest';
import {repairHullOrder} from './ShadowHullOrder';
describe('shadow hull order',()=>{
 it('matches stable native sort for coherent and reversed input including ties',()=>{
  for(const limit of [0,4,10000])for(const reverse of [false,true]){
   const points=Array.from({length:128},(_,index)=>({x:Math.floor(index/4)+(index%7===0?2:0),z:index%3,index}));
   if(reverse)points.reverse();
   const expected=points.slice().sort((a,b)=>a.x-b.x||a.z-b.z);
   repairHullOrder(points,limit);expect(points).toEqual(expected);
  }
 });
});
