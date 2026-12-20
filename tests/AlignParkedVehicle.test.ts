import * as T from 'three';
import {test,expect} from 'vitest';
import {alignParkedVehicle} from '../src/vehicle/AlignParkedVehicle';
test('centers, grounds and scales an offset model without changing its local transform',()=>{
 const car=new T.Group();car.position.set(3,4,5);car.rotation.y=.1;
 car.add(new T.Mesh(new T.BoxGeometry(8,2,3)));
 const holder=alignParkedVehicle(car,4.5);const box=new T.Box3().setFromObject(holder,true);
 expect(box.min.y).toBeCloseTo(0);expect(box.getCenter(new T.Vector3()).x).toBeCloseTo(0);expect(box.getCenter(new T.Vector3()).z).toBeCloseTo(0);expect(box.getSize(new T.Vector3()).z).toBeCloseTo(4.5);expect(car.position.toArray()).toEqual([3,4,5]);
});
test('rejects empty assets',()=>expect(()=>alignParkedVehicle(new T.Group(),4)).toThrow());
