import * as T from 'three';
import {separateWheelIslands} from './TrafficWheelSeparation';
type Wheel={pivot:T.Group;spin:T.Group;radius:number;front:boolean};
const wheels=new WeakMap<T.Group,Wheel[]>();
const wheelName=/wheel|tyre|tire|rim/i;
export function prepareTrafficWheels(root:T.Group){
 separateWheelIslands(root);
 root.updateMatrixWorld(true);
 const candidates:T.Object3D[]=[];
 root.traverse(o=>{if(!wheelName.test(o.name)||/steering|spare|arch|cover|well/i.test(o.name))return;let p=o.parent;while(p&&p!==root){if(wheelName.test(p.name))return;p=p.parent;}candidates.push(o);});
 const bounds=new T.Box3().setFromObject(root),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 {root.traverse(o=>{if(!(o instanceof T.Mesh)||o.children.length||candidates.includes(o)||candidates.some(p=>{let q=o.parent;while(q){if(q===p)return true;q=q.parent;}return false;}))return;const b=new T.Box3().setFromObject(o),s=b.getSize(new T.Vector3()),p=b.getCenter(new T.Vector3());if(s.y>=.25&&s.y<=size.y*.65&&s.z>=.25&&s.z<=size.z*.25&&s.x<=s.y*.85&&s.z/s.y>.65&&s.z/s.y<1.5&&Math.abs(p.x-center.x)>size.x*.28&&p.y<bounds.min.y+size.y*.38&&Math.abs(p.z-center.z)>size.z*.16)candidates.push(o);});}
 const clusters:{center:T.Vector3;radius:number;objects:T.Object3D[]}[]=[];
 for(const o of candidates){const b=new T.Box3().setFromObject(o),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());if(b.isEmpty()||s.y<.2||s.y>size.y*.65||s.z<.2||s.z>size.z*.3||Math.abs(c.x-center.x)<size.x*.25||c.y>bounds.min.y+size.y*.45)continue;
 const cluster=clusters.find(g=>g.center.distanceTo(c)<Math.max(.12,g.radius*.55));if(cluster){cluster.objects.push(o);cluster.radius=Math.max(cluster.radius,s.y/2);}else clusters.push({center:c,radius:s.y/2,objects:[o]});}
 for(const {center:c,radius,objects} of clusters){const pivot=new T.Group(),spin=new T.Group();pivot.name='npc-wheel-steer';spin.name='npc-wheel-spin';pivot.position.copy(root.worldToLocal(c.clone()));pivot.userData.npcWheel={radius:Math.max(.1,radius),front:c.z<center.z};root.add(pivot);pivot.add(spin);root.updateMatrixWorld(true);for(const o of objects)spin.attach(o);}
 return clusters.length;
}
export function animateTrafficWheels(root:T.Group,angleDistance:number,steer:number){let list=wheels.get(root);if(!list){list=[];root.traverse(o=>{if(o instanceof T.Group&&o.userData.npcWheel){const spin=o.children.find(c=>c.name==='npc-wheel-spin');if(spin instanceof T.Group)list!.push({pivot:o,spin,...o.userData.npcWheel});}});wheels.set(root,list);}for(const w of list){w.spin.rotation.x=-angleDistance/w.radius;w.pivot.rotation.y=w.front?steer:0;}}
