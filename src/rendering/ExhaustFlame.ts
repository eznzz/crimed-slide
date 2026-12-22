import * as T from 'three';
export class ExhaustFlame{
 private root=new T.Group();private outer:T.Mesh;private inner:T.Mesh;private light=new T.PointLight(0xff9a32,0,3,2);private life=0;private plume:T.Mesh;private clock=0;
 constructor(private body:T.Object3D,private car='240sx',private wangan=false){
 const make=(color:number,r:number,len:number)=>{const mesh=new T.Mesh(new T.ConeGeometry(r,len,12),new T.MeshBasicMaterial({color,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));mesh.rotation.x=Math.PI/2;mesh.position.z=len*.45;this.root.add(mesh);return mesh;};
 this.outer=make(0xff7620,.105,.65);this.inner=make(0x9acfff,.06,.27);this.plume=make(0x7094d0,.075,.42);this.plume.visible=false;this.root.add(this.light);this.root.visible=false;
 }
 bind(){this.body.updateWorldMatrix(true,true);const box=new T.Box3().setFromObject(this.body),p=box.getCenter(new T.Vector3());p.x=box.min.x+(box.max.x-box.min.x)*.22;p.y=box.min.y+.18;p.z=box.max.z-.08;if(this.car!=='240sx'){
 const tips=new T.Box3();this.body.traverse(o=>{if(!(o instanceof T.Mesh)||Array.isArray(o.material))return;const m=o.material.name.toLowerCase(),n=o.name.toLowerCase();if(!/^(exh1|exh2|exhw|exhaust|ext_exhaust|ae86mi_exhaust1|exh_hks)$/.test(m))return;if(this.car==='ae86'&&!n.includes('sk_exhaust_'))return;const b=new T.Box3().setFromObject(o,true);if(b.max.z>box.max.z-.65&&b.min.y<box.min.y+.65)tips.union(b);});
 if(!tips.isEmpty()){p.x=(tips.min.x+tips.max.x)/2;p.y=(tips.min.y+tips.max.y)/2;p.z=tips.max.z;}
 }
 this.root.position.copy(this.body.worldToLocal(p));this.body.add(this.root);}
 fire(){this.life=this.wangan?.18:.095;this.root.visible=true;this.root.scale.setScalar(.8+Math.random()*.4);}
 update(dt:number,throttle=0){this.clock+=Math.min(.1,dt);this.life=Math.max(0,this.life-dt);const k=this.life/(this.wangan?.18:.095);const glow=this.wangan?T.MathUtils.smoothstep(throttle,.75,1)*(.35+.15*Math.sin(this.clock*37)):0;this.root.visible=k>0||glow>.01;this.plume.visible=glow>.01;(this.plume.material as T.MeshBasicMaterial).opacity=glow*.22;this.plume.scale.y=.7+glow;this.light.intensity=18*k;for(const mesh of [this.outer,this.inner]){(mesh.material as T.MeshBasicMaterial).opacity=k*.9;mesh.visible=k>0;mesh.scale.y=.45+.55*k;}}
}
