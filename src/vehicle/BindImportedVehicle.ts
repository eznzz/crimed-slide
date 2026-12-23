import {prepareTrafficWheels} from '../world/TrafficWheels';
import {fitWheel} from './FitWheel';
import * as T from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {alignParkedVehicle} from './AlignParkedVehicle';
import type {VehicleRig} from './VehicleRig';
import type {WheelId,WheelMount} from './VehicleSpec';
import {isFwd,importedYawCorrection,type CarProfile} from './CarCatalog';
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
 const holder=alignParkedVehicle(model,car.length);holder.rotation.y=importedYawCorrection(car.id);
 holder.updateMatrixWorld(true);
 if(car.id.startsWith('stock-')){
 const count=prepareTrafficWheels(holder,car.id);const pivots:T.Object3D[]=[];holder.traverse(o=>{if(o.userData.npcWheel)pivots.push(o);});
 if(count!==4||pivots.length!==4)throw new Error('Stock wheel calibration incomplete: '+car.id+' '+count);
 const centers=pivots.map(p=>({p,center:p.getWorldPosition(new T.Vector3())}));const front=Math.min(...centers.map(v=>v.center.z)),rear=Math.max(...centers.map(v=>v.center.z));const fraction=.54,cg=front+(rear-front)*(1-fraction),cgHeight=.52;
 const radii=new Map<WheelId,number>(),mounts:WheelMount[]=[];
 for(const {p,center} of centers){const id=quadrant(center.x,center.z,(front+rear)/2),w=rig.wheels.get(id)!;const spin=p.children.find(o=>o.userData.npcWheelSpin)!;spin.updateWorldMatrix(true,true);const inv=new T.Matrix4().makeTranslation(-center.x,-center.y,-center.z);for(const child of [...spin.children]){child.updateWorldMatrix(true,true);const matrix=inv.clone().multiply(child.matrixWorld);child.removeFromParent();matrix.decompose(child.position,child.quaternion,child.scale);w.spin.add(child);}p.removeFromParent();w.steer.position.set(center.x,center.y-cgHeight,center.z-cg);radii.set(id,p.userData.npcWheel.radius);mounts.push({id,x:w.steer.position.x,y:w.steer.position.y,z:w.steer.position.z,steer:id.startsWith('F'),driven:['stock-evo6','stock-r34','stock-sti'].includes(car.id)||id.startsWith(isFwd(car.id)?'F':'R')});}
 holder.position.y-=cgHeight;holder.position.z-=cg;rig.body.add(holder);rig.root.position.y=cgHeight;console.info('Stock wheel calibration',car.id,count);
 return {mounts,radii,cgHeight,mass:({"stock-z432":1040,"stock-ae86":940,"stock-fc3s":1250,"stock-s13":1150,"stock-nsx":1230,"stock-evo6":1360,"stock-s15":1240,"stock-r34":1560,"stock-sti":1490,"stock-m3":1655,"stock-abarth":1035,"stock-brz":1270} as Record<string,number>)[car.id]??1250,frontWeightFraction:fraction};
 }
 const candidates:{mesh:T.Mesh;tire:boolean;rim:boolean;brake:boolean}[]=[];
 holder.traverse(o=>{if(!(o instanceof T.Mesh))return;const mat=Array.isArray(o.material)?o.material[0]:o.material;const n=o.name.toLowerCase(),m=mat.name.toLowerCase();
 const rules:Partial<Record<CarProfile['id'],[RegExp,RegExp,RegExp]>>={ae86:[/thick_tire/,/changea_rim|change_brake/,/caliper|sk_brake/],rx7:[/^ext_tyres$/,/^vs_rim_|^ext_ap_disc_/,/^ext_ap_caliper$/],r34:[/^ext_tyre$/,/^ext_thread$|^tc-iii$|^ext_wheel_lip_chrome$|^tciiicenter|^tciiinm|^rotor$/,/^endless_calpers$|^endless_logo$/],gt3rs:[/^ext_tyre$/,/^ext_rim_|^rim_chrome$|^ext_disc$/ ,/^ext_wheel_brake_caliper$/]};const rule=rules[car.id];
 const tire=rule?rule[0].test(m):car.id==='s15'?/^tire(?:2)?__spec$/.test(m):/wheel.*(?:tire|tyre)/.test(n);
 const rim=rule?rule[1].test(m):car.id==='s15'?/^blitz(?:03|_bolts|_bolts_gold|_cap)$/.test(m):/wheel.*(?:ssr|vs_kf)/.test(n);
 const brake=rule?rule[2].test(m+' '+n)||rule[2].test(m):car.id==='s15'?m==='rotor':/wheel.*brake/.test(n);
 if(tire||rim||brake)candidates.push({mesh:o,tire,rim,brake});});
 const tires=candidates.filter(c=>c.tire);if(!tires.length)throw new Error('No tire geometry for '+car.id);
 const all=new T.Box3();for(const c of tires)all.union(new T.Box3().setFromObject(c.mesh,true));const mid=all.getCenter(new T.Vector3()).z;
 const boxes=new Map(ids.map(id=>[id,new T.Box3()]));const rims=new Map(ids.map(id=>[id,new T.Box3()]));
 const pending:{id:WheelId;g:T.BufferGeometry;material:T.Material|T.Material[];brake:boolean;tire:boolean}[]=[];
 for(const c of candidates){for(const [id,g] of parts(c.mesh,mid)){if(c.tire)boxes.get(id)!.union(g.boundingBox!);if(c.rim)rims.get(id)!.union(g.boundingBox!);pending.push({id,g,material:c.mesh.material,brake:c.brake,tire:c.tire});}}
 const centers=new Map<WheelId,T.Vector3>(),radii=new Map<WheelId,number>(),axes=new Map<WheelId,T.Vector3>();
 for(const id of ids){const fitted=fitWheel(pending.filter(p=>p.id===id&&p.tire).map(p=>p.g),.5);centers.set(id,fitted.center);radii.set(id,fitted.radius);axes.set(id,fitted.axis);}
 const front=(centers.get('FL')!.z+centers.get('FR')!.z)/2,rear=(centers.get('RL')!.z+centers.get('RR')!.z)/2;
 const rearEngine=car.id==='911'||car.id==='gt3rs';const fraction=rearEngine?.39:car.id==='rx7'?.50:(car.id==='r34')?.57:.54,cg=front+(rear-front)*(1-fraction),cgHeight=rearEngine?.48:.52;
 if(rear-front<1.8||rear-front>3.2)throw new Error('Invalid wheelbase');
 for(const c of candidates)c.mesh.removeFromParent();
 holder.position.y-=cgHeight;holder.position.z-=cg;rig.body.add(holder);rig.root.position.y=cgHeight;
 const mounts:WheelMount[]=ids.map(id=>{const p=centers.get(id)!.clone();p.y-=cgHeight;p.z-=cg;const w=rig.wheels.get(id)!;w.steer.position.copy(p);w.axis.copy(axes.get(id)!);return {id,x:p.x,y:p.y,z:p.z,steer:id.startsWith('F'),driven:car.id==='r34'||id.startsWith(isFwd(car.id)?'F':'R')};});
 for(const part of pending){const p=centers.get(part.id)!;part.g.translate(-p.x,-p.y,-p.z);part.g.computeBoundingSphere();const w=rig.wheels.get(part.id)!;(part.brake?w.steer:w.spin).add(new T.Mesh(part.g,part.material));}
 return {mounts,radii,cgHeight,mass:({ae86:970,rx7:1300,r34:1560,gt3rs:1450,911:1320,s15:1240} as Record<string,number>)[car.id]??1220,frontWeightFraction:fraction};
}
