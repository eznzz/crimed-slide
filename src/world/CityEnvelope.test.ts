import {describe,it,expect} from 'vitest';
import {validCityShapes} from './CityEnvelope';
const shape={width:10,height:30,depth:8,boxes:[{x:0,y:15,z:0,width:10,height:30,depth:8}]};
describe('city manifest validation',()=>{
 it('accepts eight valid templates',()=>expect(validCityShapes(Array(8).fill(shape))).toBe(true));
 it('rejects invalid counts and dimensions',()=>{expect(validCityShapes([shape])).toBe(false);expect(validCityShapes(Array(8).fill({...shape,width:0}))).toBe(false);});
});
