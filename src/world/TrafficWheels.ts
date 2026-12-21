import * as T from 'three';
type Wheel={pivot:T.Group;spin:T.Group;radius:number;front:boolean};
const wheels=new WeakMap<T.Group,Wheel[]>();
const wheelName=/wheel|tyre|tire|rim/i;
export function prepareTrafficWheels(root:T.Group){
 root.updateMatrixWorld(true);
 const candidates:T.Object3D[]=[];
 root.traverse(o=>{if(!wheelName.test(o.name)||/steering|spare|arch|cover|well/i.test(o.name))return;let p=o.parent;while(p&&p!==root){if(wheelName.test(p.name))return;p=p.parent;}candidates.push(o);});
 const bounds=new T.Box3().setFromObject(root),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 for(const o of candidates){const b=new T.Box3().setFromObject(o),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());if(b.isEmpty()||s.y<.2||s.y>size.y*.65||s.z<.2||s.z>size.z*.3||Math.abs(c.x-center.x)<size.x*.25||c.y>bounds.min.y+size.y*.45)continue;
 const pivot=new T.Group(),spin=new T.Group();pivot.name='npc-wheel-steer';spin.name='npc-wheel-spin';pivot.position.copy(root.worldToLocal(c.clone()));pivot.userData.npcWheel={radius:Math.max(.1,s.y/2),front:c.z<center.z};root.add(pivot);pivot.add(spin);root.updateMatrixWorld(true);spin.attach(o);}
}
export function animateTrafficWheels(root:T.Group,angleDistance:number,steer:number){let list=wheels.get(root);if(!list){list=[];root.traverse(o=>{if(o instanceof T.Group&&o.userData.npcWheel){const spin=o.children.find(c=>c.name==='npc-wheel-spin');if(spin instanceof T.Group)list!.push({pivot:o,spin,...o.userData.npcWheel});}});wheels.set(root,list);}for(const w of list){w.spin.rotation.x=-angleDistance/w.radius;w.pivot.rotation.y=w.front?steer:0;}}
