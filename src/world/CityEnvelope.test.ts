import {describe,it,expect} from 'vitest';
import {cityEnvelope} from './CityEnvelope';
describe('city proxy envelope',()=>{
 it('uses a single box for sparse input',()=>expect(cityEnvelope([],10,30,8)).toEqual([{x:0,y:15,z:0,width:10,height:30,depth:8}]));
 it('preserves dimensions and captures a narrower upper band',()=>{
 const points:number[]=[];for(const [y,w,d] of [[0,10,8],[15,10,8],[30,4,4]])for(const x of [-w/2,w/2])for(const z of [-d/2,d/2])points.push(x,y,z);
 const boxes=cityEnvelope(points,10,30,8);expect(boxes.length).toBe(3);expect(boxes[2].width).toBe(4);expect(boxes[2].depth).toBe(4);expect(boxes[2].y+boxes[2].height/2).toBe(30);
 });
});
