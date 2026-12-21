import * as T from 'three';
export class ExhaustFlame{
 private root=new T.Group();private outer:T.Mesh;private inner:T.Mesh;private light=new T.PointLight(0xff9a32,0,3,2);private life=0;
 constructor(private body:T.Object3D){
 const make=(color:number,r:number,len:number)=>{const mesh=new T.Mesh(new T.ConeGeometry(r,len,12),new T.MeshBasicMaterial({color,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));mesh.rotation.x=Math.PI/2;mesh.position.z=len*.45;this.root.add(mesh);return mesh;};
 this.outer=make(0xff7620,.105,.65);this.inner=make(0x9acfff,.06,.27);this.root.add(this.light);this.root.visible=false;
 }
 bind(){this.body.updateWorldMatrix(true,true);const box=new T.Box3().setFromObject(this.body),p=box.getCenter(new T.Vector3());p.x=box.min.x+(box.max.x-box.min.x)*.22;p.y=box.min.y+.18;p.z=box.max.z-.08;this.root.position.copy(this.body.worldToLocal(p));this.body.add(this.root);}
 fire(){this.life=.095;this.root.visible=true;this.root.scale.setScalar(.8+Math.random()*.4);}
 update(dt:number){this.life=Math.max(0,this.life-dt);const k=this.life/.095;this.root.visible=k>0;this.light.intensity=18*k;for(const mesh of [this.outer,this.inner]){(mesh.material as T.MeshBasicMaterial).opacity=k*.9;mesh.scale.y=.45+.55*k;}}
}
