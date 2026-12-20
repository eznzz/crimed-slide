import * as T from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import manifest from '../../assets/vehicles/nissan-240sx.json';
import { wheelCalibration } from './WheelCalibration';
import { VehicleRig } from './VehicleRig';
import { vehicleSpec, type WheelId } from './VehicleSpec';

// Asset-specific calibration from the original GLB world-space geometry.
const scale = vehicleSpec.wheelbase / manifest.calibration.sourceWheelbase;
const cgZ = manifest.calibration.frontAxleZ + manifest.calibration.sourceWheelbase * (1-vehicleSpec.frontWeightFraction);
const offset = new T.Vector3(0, -manifest.calibration.groundY*scale-vehicleSpec.cgHeight, -cgZ*scale);
export function splitSide(source: T.BufferGeometry, right: boolean): T.BufferGeometry {
  const g = source.index ? source.toNonIndexed() : source.clone();
  const p = g.getAttribute('position');
  const indices: number[] = [];
  for(let i=0;i<p.count;i+=3) {
    const xs=[p.getX(i),p.getX(i+1),p.getX(i+2)];
    if(Math.min(...xs)<-1e-5 && Math.max(...xs)>1e-5) throw new Error('Wheel triangle crosses centreline');
    if((xs.reduce((a,b)=>a+b,0)>0)===right) indices.push(i,i+1,i+2);
  }
  if(!indices.length) throw new Error('Empty wheel side');
  const out = new T.BufferGeometry();
  for(const name of Object.keys(g.attributes)) {
    const a=g.getAttribute(name);
    const values:number[]=[];
    for(const i of indices) for(let j=0;j<a.itemSize;j++) values.push(a.getComponent(i,j));
    out.setAttribute(name,new T.Float32BufferAttribute(values,a.itemSize));
  }
  const compact=mergeVertices(out,1e-6);out.dispose();g.dispose();
  compact.computeBoundingBox();compact.computeBoundingSphere();return compact;
}
export function alignVehicleBody(model:T.Group){
 model.scale.multiplyScalar(scale);model.position.multiplyScalar(scale).add(offset);
}
export function bindVehicle(model:T.Group, rig:VehicleRig) {
  model.updateMatrixWorld(true);
  const groups=manifest.protectedNodes.map(n=>model.getObjectByName(n));
  if(groups.some(g=>!g)) throw new Error('Expected wheel groups missing');
  const pending:{id:WheelId; mesh:T.Mesh; pivot:T.Vector3; brake:boolean}[]=[];
  for(let axle=0;axle<2;axle++) {
    const meshes:T.Mesh[]=[];
    groups[axle]!.traverse(o=>{if(o instanceof T.Mesh) meshes.push(o);});
    const tire=meshes.find(m=>m.name.includes('tire3'));
    if(!tire) throw new Error('Expected tire missing');
    for(const right of [false,true]) {
      const id:WheelId=axle===0?(right?'FR':'FL'):(right?'RR':'RL');
      const pivot=wheelCalibration(id).center.multiplyScalar(scale).add(offset);
      for(const m of meshes) {
        const world=m.geometry.clone().applyMatrix4(m.matrixWorld);
        const part=splitSide(world,right); world.dispose();
        part.scale(scale,scale,scale);
        part.translate(offset.x-pivot.x,offset.y-pivot.y,offset.z-pivot.z);
        pending.push({id,mesh:new T.Mesh(part,m.material),pivot,brake:m.name.includes('brakedisc')});
      }
    }
  }
  const retired=new Set<T.BufferGeometry>();
  for(const g of groups){g!.traverse(o=>{if(o instanceof T.Mesh)retired.add(o.geometry);});g!.removeFromParent();}
  model.traverse(o=>{if(o instanceof T.Mesh)retired.delete(o.geometry);});
  for(const g of retired)g.dispose();
  alignVehicleBody(model);
  rig.body.add(model);
  for(const p of pending) {
    const w=rig.wheels.get(p.id)!;
    w.steer.position.copy(p.pivot);
    w.axis.copy(wheelCalibration(p.id).axis);
    (p.brake?w.steer:w.spin).add(p.mesh);
  }
}
