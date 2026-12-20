import * as T from 'three';
import { expect,it } from 'vitest';
import { splitSide } from '../src/vehicle/BindVehicle';
it('splits paired wheel triangles without losing UVs',()=>{
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute([-2,0,0,-1,1,0,-1,0,1,1,0,0,2,1,0,2,0,1],3));
 g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1],2));
 const left=splitSide(g,false),right=splitSide(g,true);
 expect(left.getAttribute('position').count).toBe(3);
 expect(right.getAttribute('uv').count).toBe(3);
 expect(left.boundingBox!.max.x).toBeLessThan(0);
 expect(right.boundingBox!.min.x).toBeGreaterThan(0);
});
