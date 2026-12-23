import * as T from 'three';
type Hinge={node:T.Object3D;closed:T.Quaternion;open:T.Quaternion};
// Source FD assemblies share their local origins; positive source Z is forward.
export class PopupHeadlights{
 private progress=1;private target=1;private last=0;
 private constructor(private hinges:Hinge[]){}
 static bind(body:T.Object3D,car:string):PopupHeadlights|undefined{
  if(car!=='stock-fd')return;
  const sides=[[] as T.Object3D[],[] as T.Object3D[]];
  body.traverse(o=>{const match=/AnimatedHeadLight([LR])6_Mesh_/i.exec(o.name);if(match&&!(o instanceof T.Mesh)&&o.children.some(c=>c instanceof T.Mesh))sides[match[1].toUpperCase()==='L'?0:1].push(o);});
  if(sides.some(s=>s.length!==5))return;
  const hinges:Hinge[]=[];
  for(const side of sides){const origin=side[0].position;if(side.some(n=>n.parent!==side[0].parent||n.position.distanceTo(origin)>1e-5))return;}
  for(const side of sides)for(const node of side){const closed=node.quaternion.clone();const open=closed.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/3));hinges.push({node,closed,open});}
  const rig=new PopupHeadlights(hinges);rig.apply();body.updateWorldMatrix(true,true);return rig;
 }
 setEnabled(on:boolean,now=performance.now()){this.target=on?1:0;this.last=now;}
 get ready(){return this.progress===1;}
 update(now=performance.now()){if(this.progress===this.target)return false;const step=Math.max(0,now-this.last)/700;this.last=now;this.progress=this.target>this.progress?Math.min(this.target,this.progress+step):Math.max(this.target,this.progress-step);this.apply();return true;}
 private apply(){const t=this.progress*this.progress*(3-2*this.progress);for(const h of this.hinges)h.node.quaternion.slerpQuaternions(h.closed,h.open,t);}
}
