import {describe,it,expect} from 'vitest';
import {HullWorkspace} from './GeometryShadows';
describe('temporal hull parity',()=>{it('preserves contour coordinates through changing projections',()=>{const a=new HullWorkspace(false),b=new HullWorkspace(true),order:number[]=[];for(let frame=0;frame<40;frame++){const points=Array.from({length:256},(_,index)=>({index,x:Math.sin(index*1.7+frame*.013)*10,z:Math.cos(index*2.1-frame*.017)*8}));const ref=a.build(points,points.length,[]).map(p=>[p.x,p.z]);const opt=b.build(points,points.length,[],order).map(p=>[p.x,p.z]);expect(opt).toEqual(ref);}});});
