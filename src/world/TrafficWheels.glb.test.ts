import {describe,it,expect} from 'vitest';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import * as T from 'three';
import {existsSync} from 'node:fs';
import {trafficFleet} from './TrafficFleet';
import {alignParkedVehicle} from '../vehicle/AlignParkedVehicle';
import {prepareTrafficWheels,animateTrafficWheels} from './TrafficWheels';
describe('real traffic GLB wheel calibration',()=>{
 for(const entry of trafficFleet)it(entry.id,async()=>{
  const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
  for(const level of [-1,0,1,2]){
   const file='public/models/'+entry.file.replace(/\.glb$/,level<0?'.glb':'-npc-lod'+level+'.glb');
   if(!existsSync(file))continue;
   const doc=await io.read(file),car=new T.Group();
   for(const node of doc.getRoot().listNodes()){
    const mesh=node.getMesh();if(!mesh)continue;
    for(const primitive of mesh.listPrimitives()){
     const position=primitive.getAttribute('POSITION');if(!position||primitive.getMode()!==4)continue;
     const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(position.getArray()!),3));
     const index=primitive.getIndices()?.getArray();if(index)geometry.setIndex(new T.BufferAttribute(new Uint32Array(index),1));
     const material=new T.MeshStandardMaterial();material.name=primitive.getMaterial()?.getName()??'';
     const part=new T.Mesh(geometry,material);part.name=node.getName();part.matrix.fromArray(node.getWorldMatrix());part.matrix.decompose(part.position,part.quaternion,part.scale);car.add(part);
    }
   }
   const root=new T.Group(),model=alignParkedVehicle(car,entry.length);model.rotation.y=['elf','altezza','impreza','gto'].includes(entry.id)?0:Math.PI;root.add(model);
   const count=prepareTrafficWheels(root,entry.id);const clone=root.clone(true);animateTrafficWheels(clone,1,0);
   const spins:T.Object3D[]=[];clone.traverse(o=>{if(o.name==='npc-wheel-spin')spins.push(o);});
   console.info('WHEEL_AUDIT',entry.id,level,count,spins.map(o=>o.rotation.x));
   expect(spins.length).toBe(count);expect(spins.every(o=>Math.abs(o.rotation.x)>0.01)).toBe(true);
   expect(count,entry.id+' LOD '+level+' wheel count').toBeGreaterThanOrEqual(4);
  }
 },60000);
});
