import * as T from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {alignParkedVehicle} from './AlignParkedVehicle';
import type {VehicleRig} from './VehicleRig';
import type {WheelId,WheelMount} from './VehicleSpec';
import type {CarProfile} from './CarCatalog';
const ids:WheelId[]=['FL','FR','RL','RR'];
function quadrant(x:number,z:number,mid:number):WheelId{return z<mid?(x<0?'FL':'FR'):(x<0?'RL':'RR');}
function parts(mesh:T.Mesh,mid:number){
 const g=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();g.applyMatrix4(mesh.matrixWorld);
 const p=g.getAttribute('position'),bins=new Map<WheelId,number[]>();
 for(let i=0;i<p.count;i+=3){const id=quadrant((p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3,mid);const list=bins.get(id)??[];list.push(i,i+1,i+2);bins.set(id,list);}
 const result=new Map<WheelId,T.BufferGeometry>();
 for(const [id,list] of bins){const out=new T.BufferGeometry();for(const name of Object.keys(g.attributes)){const a=g.getAttribute(name),values:number[]=[];for(const i of list)for(let k=0;k<a.itemSize;k++)values.push(a.getComponent(i,k));out.setAttribute(name,new T.Float32BufferAttribute(values,a.itemSize));}const compact=mergeVertices(out,1e-6);out.dispose();compact.computeBoundingBox();result.set(id,compact);}
 g.dispose();return result;
}
export function bindImportedVehicle(model:T.Group,rig:VehicleRig,car:CarProfile){
 const holder=alignParkedVehicle(model,car.length);holder.updateMatrixWorld(true);
 const candidates:{mesh:T.Mesh;tire:boolean;rim:boolean;brake:boolean}[]=[];
 holder.traverse(o=>{if(!(o instanceof T.Mesh))return;const mat=Array.isArray(o.material)?o.material[0]:o.material;const n=o.name.toLowerCase(),m=mat.name.toLowerCase();
 const tire=car.id==='s15'?/^tire(?:2)?__spec$/.test(m):/wheel.*(?:tire|tyre)/.test(n);
 const rim=car.id==='s15'?/^blitz(?:03|_bolts|_bolts_gold|_cap)$/.test(m):/wheel.*(?:ssr|vs_kf)/.test(n);
 const brake=car.id==='s15'?m==='rotor':/wheel.*brake/.test(n);
 if(tire||rim||brake)candidates.push({mesh:o,tire,rim,brake});});
 const tires=candidates.filter(c=>c.tire);if(!tires.length)throw new Error('No tire geometry for '+car.id);
 const all=new T.Box3();for(const c of tires)all.union(new T.Box3().setFromObject(c.mesh,true));const mid=all.getCenter(new T.Vector3()).z;
 const boxes=new Map(ids.map(id=>[id,new T.Box3()]));const rims=new Map(ids.map(id=>[id,new T.Box3()]));
 const pending:{id:WheelId;g:T.BufferGeometry;material:T.Material|T.Material[];brake:boolean}[]=[];
 for(const c of candidates){for(const [id,g] of parts(c.mesh,mid)){if(c.tire)boxes.get(id)!.union(g.boundingBox!);if(c.rim)rims.get(id)!.union(g.boundingBox!);pending.push({id,g,material:c.mesh.material,brake:c.brake});}}
 const centers=new Map<WheelId,T.Vector3>(),radii=new Map<WheelId,number>();
 for(const id of ids){const b=boxes.get(id)!;if(b.isEmpty())throw new Error('Missing tire '+id);const size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());if(size.y<.3||size.y>1||size.z<.3||size.z>1)throw new Error('Invalid tire dimensions '+id);const rim=rims.get(id)!;if(!rim.isEmpty()){const rc=rim.getCenter(new T.Vector3());center.y=rc.y;center.z=rc.z;}centers.set(id,center);radii.set(id,size.y/2);}
 const front=(centers.get('FL')!.z+centers.get('FR')!.z)/2,rear=(centers.get('RL')!.z+centers.get('RR')!.z)/2;
 const fraction=car.id==='911'?.39:.54,cg=front+(rear-front)*(1-fraction),cgHeight=car.id==='911'?.48:.52;
 if(rear-front<1.8||rear-front>3.2)throw new Error('Invalid wheelbase');
 for(const c of candidates)c.mesh.removeFromParent();
 holder.position.y=-cgHeight;holder.position.z=-cg;rig.body.add(holder);rig.root.position.y=cgHeight;
 const mounts:WheelMount[]=ids.map(id=>{const p=centers.get(id)!.clone();p.y-=cgHeight;p.z-=cg;const w=rig.wheels.get(id)!;w.steer.position.copy(p);w.axis.set(1,0,0);return {id,x:p.x,y:p.y,z:p.z,steer:id.startsWith('F'),driven:id.startsWith('R')};});
 for(const part of pending){const p=centers.get(part.id)!;part.g.translate(-p.x,-p.y,-p.z);part.g.computeBoundingSphere();const w=rig.wheels.get(part.id)!;(part.brake?w.steer:w.spin).add(new T.Mesh(part.g,part.material));}
 return {mounts,radii,cgHeight,mass:car.id==='911'?1320:car.id==='s15'?1240:1220,frontWeightFraction:fraction};
}
