import * as T from 'three';
export class ExhaustFlame{
 onFire?:(row:number)=>void;
 private root=new T.Group();private light=new T.PointLight(0xff9a32,0,3,2);
 private atlas=new T.TextureLoader().load(import.meta.env.BASE_URL+'textures/exhaust-flame-atlas.png');
 private material=new T.MeshBasicMaterial({map:this.atlas,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false});
 private planes=new T.Group();private life=0;private duration=.12;private row=0;private previous=0;private cooldown=0;private pops=0;
 constructor(private body:T.Object3D,private car='240sx',_wangan=false){
 this.atlas.colorSpace=T.SRGBColorSpace;this.atlas.generateMipmaps=false;this.atlas.minFilter=T.LinearFilter;
 const geo=new T.PlaneGeometry(1,1);geo.translate(.5,0,0);geo.rotateY(-Math.PI/2);
 for(let i=0;i<2;i++){const mesh=new T.Mesh(geo,this.material);mesh.rotation.z=i*Math.PI/2;this.planes.add(mesh);}
 this.root.add(this.planes,this.light);this.root.visible=false;
 }
 bind(){this.body.updateWorldMatrix(true,true);const box=new T.Box3().setFromObject(this.body),p=box.getCenter(new T.Vector3());p.x=box.min.x+(box.max.x-box.min.x)*.22;p.y=box.min.y+.18;p.z=box.max.z-.08;{
 const tips=new T.Box3();this.body.traverse(o=>{if(!(o instanceof T.Mesh)||Array.isArray(o.material))return;const m=o.material.name.toLowerCase(),n=o.name.toLowerCase();if(!/^(exh1|exh2|exhw|exhaust|ext_exhaust|ae86mi_exhaust1|exh_hks)$/.test(m))return;if(this.car==='ae86'&&!n.includes('sk_exhaust_'))return;const b=new T.Box3().setFromObject(o,true);if(b.max.z>box.max.z-.65&&b.min.y<box.min.y+.65)tips.union(b);});
 if(!tips.isEmpty()){p.x=(tips.min.x+tips.max.x)/2;p.y=(tips.min.y+tips.max.y)/2;p.z=tips.max.z;}
 }
 this.root.position.copy(this.body.worldToLocal(p));this.body.add(this.root);}

 setWarmupLight(active:boolean){this.root.visible=active;this.planes.visible=false;this.light.intensity=0;}
 fire(row=0){this.row=row;this.duration=row===2?.09:.14;this.life=this.duration;this.root.visible=true;this.planes.visible=true;this.planes.scale.set(.42,.42,.32+Math.random()*.16);this.onFire?.(row);}
 update(dt:number,throttle=0,rpm=0,active=true){dt=Math.max(0,Math.min(.1,dt));this.cooldown-=dt;this.life=Math.max(0,this.life-dt);
 if(!active||this.car==='leaf'){this.previous=0;this.pops=0;this.life=0;this.cooldown=0;}else{
 if(this.previous>.65&&throttle<.2&&rpm>.65){this.pops=1+Math.floor(Math.random()*3);this.cooldown=0;}
 if(throttle>.3)this.pops=0;
 if(this.cooldown<=0&&this.life<=0){if(throttle>.8&&rpm>=.985){this.fire(2);this.cooldown=this.duration+.025+Math.random()*.045;}else if(this.pops>0){this.fire(1);this.pops--;this.cooldown=this.duration+.025+Math.random()*.10;}}
 this.previous=throttle;}
 const k=this.life/this.duration;this.root.visible=k>0;this.planes.visible=k>0;this.light.intensity=k*3;this.material.opacity=Math.min(1,k*3);
 const frame=Math.min(7,Math.floor((1-k)*8));this.atlas.repeat.set(248/2048,248/1024);this.atlas.offset.set((frame*256+4)/2048,((3-this.row)*256+4)/1024);
 }
}
