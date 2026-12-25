import * as T from 'three';
type Hinge={node:T.Object3D;closed:T.Quaternion;open:T.Quaternion};
// Source FD assemblies share their local origins; positive source Z is forward.
export class PopupHeadlights{
 private progress=1;private target=1;private last=0;
 private constructor(private hinges:Hinge[]){}
 static bind(body:T.Object3D,car:string):PopupHeadlights|undefined{
  if(car!=='stock-fd')return this.bindOther(body,car);
  const sides=[[] as T.Object3D[],[] as T.Object3D[]];
  body.traverse(o=>{const match=/AnimatedHeadLight([LR])6_Mesh_/i.exec(o.name);if(match&&!(o instanceof T.Mesh)&&o.children.some(c=>c instanceof T.Mesh))sides[match[1].toUpperCase()==='L'?0:1].push(o);});
  if(sides.some(s=>s.length!==5))return;
  const hinges:Hinge[]=[];
  for(const side of sides){const origin=side[0].position;if(side.some(n=>n.parent!==side[0].parent||n.position.distanceTo(origin)>1e-5))return;}
  for(const side of sides)for(const node of side){const closed=node.quaternion.clone();const open=closed.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/6));hinges.push({node,closed,open});}
  const rig=new PopupHeadlights(hinges);rig.apply();body.updateWorldMatrix(true,true);return rig;
 }
 private static bindOther(body:T.Object3D,car:string):PopupHeadlights|undefined{
  const hinges:Hinge[]=[];
  const nodes:T.Object3D[]=[];
  if(car==='stock-ae86'){
   body.traverse(o=>{if(/^stock-ae86-popup-hinge-(-1|1)$/.test(o.name))nodes.push(o);});
   if(nodes.length!==2)return;
   for(const node of nodes){const closed=node.quaternion.clone();const open=closed.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/4));hinges.push({node,closed,open});}
  }else if(car==='stock-fc3s'){
   body.traverse(o=>{if(/^stock-fc3s-popup-hinge-(-1|1)$/.test(o.name))nodes.push(o);});if(nodes.length!==2)return;
   for(const node of nodes){const closed=node.quaternion.clone();const open=closed.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/6));hinges.push({node,closed,open});}
  }else if(car==='stock-nsx'){
   body.traverse(o=>{if(/AnimatedHeadLight[LR]_SetA_(37|49)$/i.test(o.name))nodes.push(o);});
   if(nodes.length!==2)return;
   for(const node of nodes){const open=node.quaternion.clone();const closed=open.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-24.5*Math.PI/180));hinges.push({node,closed,open});}
  }else if(car==='240sx'||car==='180sx'||car==='ae86'){
   const nissan=car!=='ae86';
   body.traverse(o=>{if(nissan?o.name==='misc_a':/SK_Light_F_101_SK_Light_F_101_MI_Glass_Light(?:6|7|8|9|10|11)$/i.test(o.name))nodes.push(o);});
   if(nodes.length!==(nissan?1:6)||!nodes[0].parent||nodes.some(n=>n.parent!==nodes[0].parent))return;
   const parent=nodes[0].parent;
   const pivot=new T.Group();pivot.name='popup-headlight-hinge';
   // Candidate hinge at rear edge of the source assembly, in parent coordinates.
   pivot.position.set(0,nissan?0:.735,nissan?-2.155:1.805);
   parent.add(pivot);parent.updateWorldMatrix(true,true);
   for(const node of nodes)pivot.attach(node);
   const closed=pivot.quaternion.clone();
   const angle=car==='240sx'?Math.PI/4:car==='180sx'?Math.PI/4:-Math.PI/3;
   const open=closed.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),angle));
   hinges.push({node:pivot,closed,open});
  }else return;
  const rig=new PopupHeadlights(hinges);rig.apply();body.updateWorldMatrix(true,true);return rig;
 }
 setEnabled(on:boolean,now=performance.now()){this.target=on?1:0;this.last=now;}
 get ready(){return this.progress===1;}
 update(now=performance.now()){if(this.progress===this.target)return false;const step=Math.max(0,now-this.last)/700;this.last=now;this.progress=this.target>this.progress?Math.min(this.target,this.progress+step):Math.max(this.target,this.progress-step);this.apply();return true;}
 private apply(){const t=this.progress*this.progress*(3-2*this.progress);for(const h of this.hinges)h.node.quaternion.slerpQuaternions(h.closed,h.open,t);}
}
