import {describe,it,expect} from 'vitest';
import {NodeIO} from '@gltf-transform/core';
import * as T from 'three';
import {cars} from '../src/vehicle/CarCatalog';
import {bindImportedVehicle} from '../src/vehicle/BindImportedVehicle';
import {VehicleRig} from '../src/vehicle/VehicleRig';
describe('real fleet geometry',()=>{
 for(const car of cars.slice(4))it(car.id+' binds four actual wheel assemblies',async()=>{
 const doc=await new NodeIO().read('public/models/'+car.file);
 const model=new T.Group();
 for(const node of doc.getRoot().listNodes()){
 const mesh=node.getMesh();if(!mesh)continue;
 for(const primitive of mesh.listPrimitives()){
 const pos=primitive.getAttribute('POSITION');if(!pos)continue;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(pos.getArray()!),3));
 const idx=primitive.getIndices();if(idx)g.setIndex(new T.BufferAttribute(new Uint32Array(idx.getArray()!),1));
 const mat=new T.MeshBasicMaterial();mat.name=primitive.getMaterial()?.getName()??'';
 const o=new T.Mesh(g,mat);o.name=node.getName();o.matrix.fromArray(node.getWorldMatrix());o.matrixAutoUpdate=false;model.add(o);
 }}
 const rig=new VehicleRig(),spec=bindImportedVehicle(model,rig,car);
 expect(spec.mounts).toHaveLength(4);
 for(const m of spec.mounts){const w=rig.wheels.get(m.id)!;expect(w.spin.children.length).toBeGreaterThan(0);expect(w.axis.length()).toBeCloseTo(1,5);expect(spec.radii.get(m.id)).toBeGreaterThan(.15);expect(spec.radii.get(m.id)).toBeLessThan(.5);expect(Math.sign(m.x)).toBe(m.id.endsWith('L')?-1:1);}
 expect(spec.mounts[0].z).toBeLessThan(spec.mounts[2].z);
 expect(spec.mounts.filter(m=>m.driven)).toHaveLength(car.id==='r34'||car.id==='r35'?4:2);
 },30000);
});
