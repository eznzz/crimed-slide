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
 if(car.id==='elf'){model.updateMatrixWorld(true);model.traverse(o=>{if(!(o instanceof T.Mesh)||!/^Object_(56|57|58|59|61|62|63|64)$/.test(o.name))return;const parent=o.parent;if(!parent)return;const inverse=parent.matrixWorld.clone().invert();o.matrix.copy(inverse);o.matrixAutoUpdate=false;});}
 const holder=alignParkedVehicle(model,car.length);holder.rotation.y=importedYawCorrection(car.id);
 holder.updateMatrixWorld(true);
 const candidates:{mesh:T.Mesh;tire:boolean;rim:boolean;brake:boolean}[]=[];
 holder.traverse(o=>{if(!(o instanceof T.Mesh))return;const mat=Array.isArray(o.material)?o.material[0]:o.material;const n=o.name.toLowerCase(),m=mat.name.toLowerCase();
 const rules:Partial<Record<CarProfile['id'],[RegExp,RegExp,RegExp]>>={ae86:[/thick_tire/,/changea_rim|change_brake/,/caliper|sk_brake/],rx7:[/^ext_tyres$/,/^vs_rim_|^ext_ap_disc_/,/^ext_ap_caliper$/],lc500:[/^generic_tyre3$/,/^generic_tread2$|^wheel_bl$|^rotor_face$|^ln_1$/,/^caliper_[12]$/],r34:[/^ext_tyre$/,/^ext_thread$|^tc-iii$|^ext_wheel_lip_chrome$|^tciiicenter|^tciiinm|^rotor$/,/^endless_calpers$|^endless_logo$/],gt3rs:[/^ext_tyre$/,/^ext_rim_|^rim_chrome$|^ext_disc$/ ,/^ext_wheel_brake_caliper$/]};const rule=rules[car.id];
 const civilian= ['leaf','elf','alphard','march'].includes(car.id);const tire=car.id==='leaf'?m==='tyre':car.id==='elf'?/^object_(36|37|41|42|46|47|56|59|61|64)$/.test(n):civilian?m==='tyre1':rule?rule[0].test(m):car.id==='s15'?/^tire(?:2)?__spec$/.test(m):/wheel.*(?:tire|tyre)/.test(n);
 const rim=car.id==='leaf'?/^(ao_wheel_black|ao_wheel_chrome|rim_b|rim_met)$/.test(m):car.id==='elf'?/^object_(38|39|43|44|48|49|57|58|62|63)$/.test(n):car.id==='alphard'?/^rims[14]$/.test(m):car.id==='march'?/^mesh(13[0-6]|22[1-7]|23[1-7]|25[0-4]|24[89])_/.test(n):rule?rule[1].test(m):car.id==='s15'?/^blitz(?:03|_bolts|_bolts_gold|_cap)$/.test(m):/wheel.*(?:ssr|vs_kf)/.test(n);
 const brake=car.id==='leaf'?m==='breaks':civilian?false:rule?rule[2].test(m+' '+n)||rule[2].test(m):car.id==='s15'?m==='rotor':/wheel.*brake/.test(n);
 if(tire||rim||brake)candidates.push({mesh:o,tire,rim,brake});});
 const tires=candidates.filter(c=>c.tire);if(!tires.length)throw new Error('No tire geometry for '+car.id);
 const all=new T.Box3();for(const c of tires)all.union(new T.Box3().setFromObject(c.mesh,true));const mid=all.getCenter(new T.Vector3()).z;
 const boxes=new Map(ids.map(id=>[id,new T.Box3()]));const rims=new Map(ids.map(id=>[id,new T.Box3()]));
 const pending:{id:WheelId;g:T.BufferGeometry;material:T.Material|T.Material[];brake:boolean;tire:boolean}[]=[];
 for(const c of candidates){for(const [id,g] of parts(c.mesh,mid)){if(c.tire)boxes.get(id)!.union(g.boundingBox!);if(c.rim)rims.get(id)!.union(g.boundingBox!);pending.push({id,g,material:c.mesh.material,brake:c.brake,tire:c.tire});}}
 const centers=new Map<WheelId,T.Vector3>(),radii=new Map<WheelId,number>(),axes=new Map<WheelId,T.Vector3>();
 for(const id of ids){const fitted=fitWheel(pending.filter(p=>p.id===id&&p.tire).map(p=>p.g),car.id==='elf'?.65:.5);centers.set(id,fitted.center);radii.set(id,fitted.radius);axes.set(id,fitted.axis);}
 const front=(centers.get('FL')!.z+centers.get('FR')!.z)/2,rear=(centers.get('RL')!.z+centers.get('RR')!.z)/2;
 const rearEngine=car.id==='911'||car.id==='gt3rs';const fraction=car.id==='leaf'?.56:car.id==='elf'?.43:car.id==='alphard'?.59:car.id==='march'?.62:rearEngine?.39:car.id==='rx7'?.50:(car.id==='r34')?.57:.54,cg=front+(rear-front)*(1-fraction),cgHeight=car.id==='elf'?1.05:car.id==='alphard'?.75:car.id==='leaf'?.49:rearEngine?.48:.52;
 if(rear-front<1.8||rear-front>(car.id==='elf'?4.5:3.2))throw new Error('Invalid wheelbase');
 for(const c of candidates)c.mesh.removeFromParent();
 holder.position.y-=cgHeight;holder.position.z-=cg;rig.body.add(holder);rig.root.position.y=cgHeight;
 const mounts:WheelMount[]=ids.map(id=>{const p=centers.get(id)!.clone();p.y-=cgHeight;p.z-=cg;const w=rig.wheels.get(id)!;w.steer.position.copy(p);w.axis.copy(axes.get(id)!);return {id,x:p.x,y:p.y,z:p.z,steer:id.startsWith('F'),driven:car.id==='r34'||id.startsWith(isFwd(car.id)?'F':'R')};});
 for(const part of pending){const p=centers.get(part.id)!;part.g.translate(-p.x,-p.y,-p.z);part.g.computeBoundingSphere();const w=rig.wheels.get(part.id)!;(part.brake?w.steer:w.spin).add(new T.Mesh(part.g,part.material));}
 return {mounts,radii,cgHeight,mass:({leaf:1780,elf:3200,alphard:1850,march:980,ae86:970,rx7:1300,lc500:1935,r34:1560,gt3rs:1450,911:1320,s15:1240} as Record<string,number>)[car.id]??1220,frontWeightFraction:fraction};
}
