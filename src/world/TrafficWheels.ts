import * as T from 'three';
import {separateWheelIslands} from './TrafficWheelSeparation';
type Wheel={pivot:T.Object3D;spin:T.Object3D;radius:number;front:boolean};
const wheels=new WeakMap<T.Group,Wheel[]>();
const wheelName=/wheel|tyre|tire|rim/i;
const brakeName=/call?iper|brake.?cal|badge/i;
const materialName=(o:T.Object3D)=>o instanceof T.Mesh?(Array.isArray(o.material)?o.material.map(m=>m.name).join(' '):o.material.name):'';
const isBrake=(o:T.Object3D)=>brakeName.test(o.name+' '+materialName(o));
const known=(o:T.Object3D,id:string)=>id==='elf'&&/^Object_(36|37|38|39|41|42|43|44|46|47|48|49|56|57|58|59|61|62|63|64)$/i.test(o.name)||id==='altezza'&&/Toyotasxe102004altezzars200limitediiwh0011Mtl/i.test(materialName(o))||id==='laurel'&&/Wheel1A/i.test(materialName(o));
export function prepareTrafficWheels(root:T.Group,id:string=''){
 separateWheelIslands(root,true);
 root.updateMatrixWorld(true);
 const candidates:T.Object3D[]=[];
 root.traverse(o=>{if(!(o instanceof T.Mesh)||isBrake(o)||(!wheelName.test(o.name)&&!known(o,id))||/steering|spare|arch|cover|well/i.test(o.name))return;let p=o.parent;while(p&&p!==root){if(p instanceof T.Mesh&&wheelName.test(p.name))return;p=p.parent;}candidates.push(o);});
 const bounds=new T.Box3().setFromObject(root),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 {root.traverse(o=>{if(!(o instanceof T.Mesh)||isBrake(o)||o.children.length||candidates.includes(o)||candidates.some(p=>{let q=o.parent;while(q){if(q===p)return true;q=q.parent;}return false;}))return;const b=new T.Box3().setFromObject(o),s=b.getSize(new T.Vector3()),p=b.getCenter(new T.Vector3());if(s.y>=.25&&s.y<=size.y*.75&&s.z>=.25&&s.z<=size.z*.32&&s.x<=s.y*(id==='gto'?1.15:.85)&&s.z/s.y>(id==='gto'?.5:.65)&&s.z/s.y<(id==='gto'?1.8:1.5)&&Math.abs(p.x-center.x)>size.x*(id==='gto'?.22:.28)&&p.y<bounds.min.y+size.y*(id==='gto'?.48:.38)&&Math.abs(p.z-center.z)>size.z*.16)candidates.push(o);});}
 const clusters:{center:T.Vector3;radius:number;objects:T.Object3D[]}[]=[];
 for(const o of candidates){const b=new T.Box3().setFromObject(o),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());if(b.isEmpty()||s.y<.2||s.y>size.y*.75||s.z<.2||s.z>size.z*.34||Math.abs(c.x-center.x)<size.x*(id==='gto'?.22:.25)||c.y>bounds.min.y+size.y*.45)continue;
 const cluster=clusters.find(g=>Math.sign(g.center.x-center.x)===Math.sign(c.x-center.x)&&Math.sign(g.center.z-center.z)===Math.sign(c.z-center.z)&&Math.abs(g.center.z-c.z)<.55&&Math.abs(g.center.y-c.y)<.35);if(cluster){cluster.objects.push(o);cluster.radius=Math.max(cluster.radius,s.y/2);}else clusters.push({center:c,radius:s.y/2,objects:[o]});}
 if(clusters.length!==4||new Set(clusters.map(g=>`${g.center.x<center.x}:${g.center.z<center.z}`)).size!==4)return clusters.length===4?0:clusters.length;
 for(const {radius,objects} of clusters){const box=new T.Box3();for(const o of objects)box.union(new T.Box3().setFromObject(o));const c=box.getCenter(new T.Vector3());const tire=objects.map(o=>new T.Box3().setFromObject(o)).sort((a,b)=>b.getSize(new T.Vector3()).y-a.getSize(new T.Vector3()).y)[0];if(tire){const hub=tire.getCenter(new T.Vector3());c.y=hub.y;c.z=hub.z;}const pivot=new T.Group(),spin=new T.Group();pivot.name='npc-wheel-steer';spin.name='npc-wheel-spin';spin.userData.npcWheelSpin=true;pivot.position.copy(root.worldToLocal(c.clone()));pivot.userData.npcWheel={radius:Math.max(.1,radius),front:c.z<center.z};root.add(pivot);pivot.add(spin);root.updateMatrixWorld(true);for(const o of objects)spin.attach(o);}
 return clusters.length;
}
export function animateTrafficWheels(root:T.Group,angleDistance:number,steer:number){let list=wheels.get(root);if(!list){list=[];root.traverse(o=>{if(o.userData.npcWheel){const spin=o.children.find(c=>c.userData.npcWheelSpin||/^npc-wheel-spin(?:_\d+)?$/.test(c.name));if(spin&&Number.isFinite(o.userData.npcWheel.radius)&&o.userData.npcWheel.radius>0)list!.push({pivot:o,spin,...o.userData.npcWheel});}});wheels.set(root,list);}for(const w of list){w.spin.rotation.x=-(angleDistance/w.radius)%(Math.PI*2);w.pivot.rotation.y=w.front?steer:0;}}
