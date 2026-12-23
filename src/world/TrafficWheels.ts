import * as T from 'three';
import {separateWheelIslands} from './TrafficWheelSeparation';
type Wheel={pivot:T.Object3D;spin:T.Object3D;radius:number;front:boolean};
const wheels=new WeakMap<T.Group,Wheel[]>();
const wheelName=/wheel|tyre|tire|rim/i;
const bodyPart=/arch|fender|mudguard|wheel.?well|bumper|chassis|suspension|underbody|door|bonnet|hood|body|exhaust/i;
const brakeName=/call?iper|brake.?cal|badge/i;
const materialName=(o:T.Object3D)=>o instanceof T.Mesh?(Array.isArray(o.material)?o.material.map(m=>m.name).join(' '):o.material.name):'';
const isBrake=(o:T.Object3D)=>brakeName.test(o.name+' '+materialName(o));
const known=(o:T.Object3D,id:string)=>id==='elf'&&/^Object_(36|37|38|39|41|42|43|44|46|47|48|49|56|57|58|59|61|62|63|64)$/i.test(o.name)||id==='altezza'&&/Toyotasxe102004altezzars200limitediiwh0011Mtl/i.test(materialName(o))||id==='laurel'&&/Wheel1A/i.test(materialName(o));
// Fit the thinnest principal axis of referenced wheel vertices, in world space.
// Only used for the two models with reported wobble.
function fitAxle(object:T.Object3D){
 if(!(object instanceof T.Mesh))return;
 const g=object.geometry,p=g.getAttribute('position');if(!p)return;
 const ids=new Set<number>();if(g.index){for(let i=0;i<g.index.count;i++)ids.add(g.index.getX(i));}else for(let i=0;i<p.count;i++)ids.add(i);
 const points:T.Vector3[]=[],mean=new T.Vector3(),unique=new Set<string>();
 for(const i of ids){const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(object.matrixWorld);const key=v.toArray().map(x=>Math.round(x*100000)).join(':');if(unique.has(key))continue;unique.add(key);points.push(v);mean.add(v);}
 if(points.length<16)return;mean.multiplyScalar(1/points.length);
 const a=Array.from({length:3},()=>[0,0,0]);for(const v of points){const d=v.clone().sub(mean).toArray();for(let i=0;i<3;i++)for(let j=0;j<3;j++)a[i][j]+=d[i]*d[j]/points.length;}
 // Shifted power iteration for smallest eigenvector of covariance.
 const trace=a[0][0]+a[1][1]+a[2][2];if(trace<1e-8)return;
 const axis=new T.Vector3(1,0,0);for(let k=0;k<64;k++){const d=axis.toArray();axis.set(...([0,1,2].map(i=>trace*d[i]-a[i].reduce((sum,v,j)=>sum+v*d[j],0)) as [number,number,number])).normalize();}
 if(Math.abs(axis.x)<.65)return;if(axis.x<0)axis.negate();
 const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),axis),inv=q.clone().invert(),box=new T.Box3();
 for(const v of points)box.expandByPoint(v.clone().sub(mean).applyQuaternion(inv));
 const size=box.getSize(new T.Vector3());if(size.x>Math.min(size.y,size.z)*.85||Math.min(size.y,size.z)<.2)return;
 return {axis,center:box.getCenter(new T.Vector3()).applyQuaternion(q).add(mean),radius:(size.y+size.z)/4};
}
export function prepareTrafficWheels(root:T.Group,id:string=''){
 // NPR has four explicitly identified original wheel primitives; do not infer them from body islands.
 if(id==='npr'){
 root.updateMatrixWorld(true);
 const parts:T.Mesh[]=[];root.traverse(o=>{if(o instanceof T.Mesh&&/^mat_0000_(front|rear)$/i.test(materialName(o)))parts.push(o);});
 if(parts.length===4&&parts.filter(o=>/front$/i.test(materialName(o))).length===2){
 for(const o of parts){const front=/front$/i.test(materialName(o));const box=new T.Box3().setFromObject(o,true),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());const pivot=new T.Group(),spin=new T.Group();pivot.name='npc-wheel-steer';spin.name='npc-wheel-spin';pivot.position.copy(root.worldToLocal(center.clone()));pivot.userData.npcWheel={radius:(size.y+size.z)/4,front};spin.userData.npcWheelSpin=true;root.add(pivot);pivot.add(spin);root.updateMatrixWorld(true);spin.attach(o);}
 return 4;
 }
 }
 separateWheelIslands(root,true);
 root.updateMatrixWorld(true);
 const candidates:T.Object3D[]=[];
 root.traverse(o=>{if(!(o instanceof T.Mesh)||isBrake(o)||bodyPart.test(o.name+' '+materialName(o))||(!wheelName.test(o.name+' '+materialName(o))&&!known(o,id))||/steering|spare|arch|cover|well/i.test(o.name))return;let p=o.parent;while(p&&p!==root){if(p instanceof T.Mesh&&wheelName.test(p.name))return;p=p.parent;}candidates.push(o);});
 const bounds=new T.Box3().setFromObject(root),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 {root.traverse(o=>{if(!(o instanceof T.Mesh)||isBrake(o)||bodyPart.test(o.name+' '+materialName(o))||o.children.length||candidates.includes(o)||candidates.some(p=>{let q=o.parent;while(q){if(q===p)return true;q=q.parent;}return false;}))return;const b=new T.Box3().setFromObject(o),s=b.getSize(new T.Vector3()),p=b.getCenter(new T.Vector3());if(s.y>=.25&&s.y<=size.y*.75&&s.z>=.25&&s.z<=size.z*.32&&s.x<=s.y*(id==='gto'?1.15:.85)&&s.z/s.y>(id==='gto'?.5:.65)&&s.z/s.y<(id==='gto'?1.8:1.5)&&Math.abs(p.x-center.x)>size.x*(id==='gto'?.22:.28)&&p.y<bounds.min.y+size.y*(id==='gto'?.48:.38)&&Math.abs(p.z-center.z)>size.z*.16)candidates.push(o);});}
 const clusters:{center:T.Vector3;radius:number;objects:T.Object3D[]}[]=[];
 for(const o of candidates){const b=new T.Box3().setFromObject(o),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());if(b.isEmpty()||s.y<.2||s.y>size.y*.75||s.z<.2||s.z>size.z*.34||Math.abs(c.x-center.x)<size.x*(id==='gto'?.22:.25)||c.y>bounds.min.y+size.y*.45)continue;
 const cluster=clusters.find(g=>Math.sign(g.center.x-center.x)===Math.sign(c.x-center.x)&&Math.sign(g.center.z-center.z)===Math.sign(c.z-center.z)&&Math.abs(g.center.z-c.z)<.55&&Math.abs(g.center.y-c.y)<.35);if(cluster){cluster.objects.push(o);cluster.radius=Math.max(cluster.radius,s.y/2);}else clusters.push({center:c,radius:s.y/2,objects:[o]});}
 if(id.startsWith('stock-')||['corolla','alphard','townace','markx','npr'].includes(id)){const best=new Map<string,typeof clusters[number]>();for(const g of clusters){const key=`${g.center.x<center.x}:${g.center.z<center.z}`;const score=(v:typeof g)=>{const fitted=v.objects.filter(o=>fitAxle(o)).length;return id==='npr'?fitted*10+v.radius:v.radius*(1+v.objects.filter(o=>wheelName.test(o.name+' '+materialName(o))).length);};const old=best.get(key);if(!old||score(g)>score(old))best.set(key,g);}clusters.splice(0,clusters.length,...best.values());}
 if(clusters.length!==4||new Set(clusters.map(g=>`${g.center.x<center.x}:${g.center.z<center.z}`)).size!==4)return clusters.length===4?0:clusters.length;
 for(const {radius,objects} of clusters){const box=new T.Box3();for(const o of objects)box.union(new T.Box3().setFromObject(o));const c=box.getCenter(new T.Vector3());const tire=objects.map(o=>new T.Box3().setFromObject(o)).sort((a,b)=>b.getSize(new T.Vector3()).y-a.getSize(new T.Vector3()).y)[0];if(tire){const hub=tire.getCenter(new T.Vector3());c.y=hub.y;c.z=hub.z;}const special=id==='altezza'||id==='vellfire'||id==='npr';const fit=special?objects.map(o=>fitAxle(o)).filter((v):v is NonNullable<typeof v>=>!!v).sort((a,b)=>b.radius-a.radius)[0]:undefined;if(fit)c.copy(fit.center);const pivot=new T.Group(),spin=new T.Group();pivot.name='npc-wheel-steer';spin.name='npc-wheel-spin';spin.userData.npcWheelSpin=true;pivot.position.copy(root.worldToLocal(c.clone()));pivot.userData.npcWheel={radius:Math.max(.1,fit?.radius??radius),front:c.z<center.z};root.add(pivot);pivot.add(spin);if(fit){const axis=fit.axis.clone().applyQuaternion(root.getWorldQuaternion(new T.Quaternion()).invert());spin.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),axis);spin.userData.npcWheelAxis=axis.toArray();}root.updateMatrixWorld(true);for(const o of objects)spin.attach(o);if(fit&&id==='altezza'&&c.z<center.z){spin.quaternion.identity();spin.userData.npcWheelAxis=[1,0,0];}if(special)console.info('NPC axle fit',id,c.toArray(),fit?.axis.toArray(),fit?.radius);}
 return clusters.length;
}
// Repair baked wheel groups without deleting geometry: keep non-wheel attachments stationary.
export function repairVellfireWheelAttachments(root:T.Group){
 root.updateMatrixWorld(true);
 const spins:T.Object3D[]=[];root.traverse(o=>{if(o.userData.npcWheelSpin||/^npc-wheel-spin(?:_\d+)?$/.test(o.name))spins.push(o);});
 for(const spin of spins){const pivot=spin.parent;if(!pivot)continue;const radius=Number(pivot.userData.npcWheel?.radius);if(!Number.isFinite(radius)||radius<=0)continue;
 const center=pivot.getWorldPosition(new T.Vector3()),inverse=spin.matrixWorld.clone().invert(),origin=center.clone().applyMatrix4(inverse);
 const detach:T.Object3D[]=[];spin.traverse(o=>{if(!(o instanceof T.Mesh))return;const name=o.name+' '+materialName(o);const p=o.geometry.getAttribute('position');if(!p)return;const transform=inverse.clone().multiply(o.matrixWorld);let outside=0;const count=o.geometry.index?.count??p.count;const step=Math.max(1,Math.floor(count/1024));let samples=0;for(let i=0;i<count;i+=step){const v=new T.Vector3().fromBufferAttribute(p,o.geometry.index?o.geometry.index.getX(i):i).applyMatrix4(transform).sub(origin);samples++;if(Math.hypot(v.y,v.z)>radius*1.12||Math.abs(v.x)>radius*.85)outside++;}
 if(isBrake(o)||/arch|wheel.?well|fender|mudguard|suspension|body|bumper|chassis|underbody|exhaust/i.test(name)||outside>Math.max(1,samples*.015))detach.push(o);});
 for(const o of detach)root.attach(o);
 }
}
const wheelSpinX=new T.Vector3(1,0,0),wheelSpinAxis=new T.Vector3(),wheelSpinRotation=new T.Quaternion();
export function animateTrafficWheels(root:T.Group,angleDistance:number,steer:number){let list=wheels.get(root);if(!list){list=[];root.traverse(o=>{if(o.userData.npcWheel){const spin=o.children.find(c=>c.userData.npcWheelSpin||/^npc-wheel-spin(?:_\d+)?$/.test(c.name));if(spin&&Number.isFinite(o.userData.npcWheel.radius)&&o.userData.npcWheel.radius>0)list!.push({pivot:o,spin,...o.userData.npcWheel});}});wheels.set(root,list);}for(const w of list){const angle=-(angleDistance/w.radius)%(Math.PI*2);const axis=w.spin.userData.npcWheelAxis;if(Array.isArray(axis)&&axis.length===3){w.spin.quaternion.setFromUnitVectors(wheelSpinX,wheelSpinAxis.fromArray(axis)).multiply(wheelSpinRotation.setFromAxisAngle(wheelSpinX,angle));}else w.spin.rotation.x=angle;w.pivot.rotation.y=w.front?steer:0;}}
