import {calibratedOutlets,calibrationMarker} from '../vehicle/VehicleCalibration';
import {exhaustOutlets} from '../vehicle/ExhaustAnchors';
import * as T from 'three';
export class ExhaustFlame{
 onFire?:(row:number)=>void;
 private root=new T.Group();private light=new T.PointLight(0xff9a32,0,3,2);
 private atlas=new T.TextureLoader().load(import.meta.env.BASE_URL+'textures/exhaust-flame-atlas.png');
 private material=new T.MeshBasicMaterial({map:this.atlas,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false});
 private smoke=new T.Group();private puffs:{sprite:T.Sprite;age:number;origin:T.Vector3;direction:T.Vector3}[]=[];private smokeIndex=0;private smokeOutlets:{origin:T.Vector3;direction:T.Vector3}[]=[{origin:new T.Vector3(),direction:new T.Vector3(0,0,1)}];
 private extraPlanes:T.Group[]=[];private outletScales:number[]=[1];private extraLights:T.PointLight[]=[];private planes=new T.Group();private life=0;private duration=.12;private row=0;private previous=0;private cooldown=0;private pops=0;
 constructor(private body:T.Object3D,private car='240sx',_wangan=false){
 this.atlas.colorSpace=T.SRGBColorSpace;this.atlas.generateMipmaps=false;this.atlas.minFilter=T.LinearFilter;
 const geo=new T.PlaneGeometry(1,1);geo.translate(.5,0,0);geo.rotateY(-Math.PI/2);
 for(let i=0;i<2;i++){const mesh=new T.Mesh(geo,this.material);mesh.rotation.z=i*Math.PI/2;this.planes.add(mesh);}
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const ctx=canvas.getContext('2d');if(ctx){const gradient=ctx.createRadialGradient(32,32,0,32,32,32);gradient.addColorStop(0,'rgba(255,255,255,.85)');gradient.addColorStop(.4,'rgba(255,255,255,.42)');gradient.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);const map=new T.CanvasTexture(canvas);for(let i=0;i<6;i++){const sprite=new T.Sprite(new T.SpriteMaterial({map,color:0x888888,transparent:true,opacity:0,depthWrite:false}));sprite.visible=false;this.smoke.add(sprite);this.puffs.push({sprite,age:1,origin:new T.Vector3(),direction:new T.Vector3(0,0,1)});}}
 this.root.add(this.planes,this.light,this.smoke);this.root.visible=false;
 }
 bind(){this.body.updateWorldMatrix(true,true);const box=new T.Box3().setFromObject(this.body),p=box.getCenter(new T.Vector3());p.x=box.min.x+(box.max.x-box.min.x)*.22;p.y=box.min.y+.18;p.z=box.max.z-.08;{
 const tips=new T.Box3();this.body.traverse(o=>{if(!(o instanceof T.Mesh)||Array.isArray(o.material))return;const m=o.material.name.toLowerCase(),n=o.name.toLowerCase();if(!/^(exh1|exh2|exhw|exhaust|ext_exhaust|ae86mi_exhaust1|exh_hks)$/.test(m))return;if(this.car==='ae86'&&!n.includes('sk_exhaust_'))return;const b=new T.Box3().setFromObject(o,true);if(b.max.z>box.max.z-.65&&b.min.y<box.min.y+.65)tips.union(b);});
 if(!tips.isEmpty()){p.x=(tips.min.x+tips.max.x)/2;p.y=(tips.min.y+tips.max.y)/2;p.z=tips.max.z;}
 }
 this.root.position.copy(this.body.worldToLocal(p));
 const outlets=calibratedOutlets(this.car,exhaustOutlets(this.body,this.car));
 // VeilSide FD: driver-requested mirror of the exhaust across the body centerline.
 if(this.car==='rx7'){this.root.position.x=-this.root.position.x;for(const outlet of outlets){outlet.position.x=-outlet.position.x;outlet.direction.x=-outlet.direction.x;}}{if(outlets.length){this.root.position.copy(outlets[0].position);this.smokeOutlets=outlets.map(o=>({origin:o.position.clone().sub(outlets[0].position),direction:o.direction.clone()}));this.planes.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),outlets[0].direction);this.outletScales=outlets.map(o=>T.MathUtils.clamp(o.diameter/.10,.65,1.35));for(const outlet of outlets.slice(1)){const clone=this.planes.clone();clone.position.copy(outlet.position).sub(outlets[0].position);clone.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),outlet.direction);this.root.add(clone);this.extraPlanes.push(clone);const light=this.light.clone();light.position.copy(clone.position);this.root.add(light);this.extraLights.push(light);}}if(new URLSearchParams(location.search).get('vehicleCal')==='1')console.info('Exhaust calibration',this.car,{source:outlets.length?'geometry-or-profile':'fallback',count:outlets.length||1,mirrored:this.car==='rx7',outlets:outlets.length?outlets.map(o=>({position:o.position.toArray(),diameter:o.diameter,direction:o.direction.toArray()})):[{position:this.root.position.toArray(),direction:[0,0,1]}]});}
 if(this.puffs.length&&this.smokeOutlets.length>1){const template=this.puffs[0].sprite;while(this.puffs.length<6*this.smokeOutlets.length){const sprite=template.clone();sprite.material=template.material.clone();sprite.visible=false;this.smoke.add(sprite);this.puffs.push({sprite,age:1,origin:new T.Vector3(),direction:new T.Vector3(0,0,1)});}}
 this.body.add(this.root);{if(outlets.length){for(const o of outlets)calibrationMarker(this.body,o.position,o.direction,0xffa020,true);}else calibrationMarker(this.body,this.root.position,new T.Vector3(0,0,1),0xffa020,false);}}

 setWarmupLight(active:boolean){this.root.visible=active;this.planes.visible=false;for(const p of this.extraPlanes)p.visible=false;this.light.intensity=0;for(const l of this.extraLights)l.intensity=0;}
 fire(row=0){this.row=row;this.duration=row===2?.09:.14;this.life=this.duration;this.root.visible=true;this.planes.visible=true;this.planes.scale.set(.42,.42,.32+Math.random()*.16);for(let i=0;i<this.extraPlanes.length;i++){const p=this.extraPlanes[i];p.visible=true;p.scale.copy(this.planes.scale);p.scale.x*=this.outletScales[i+1];p.scale.y*=this.outletScales[i+1];}this.planes.scale.x*=this.outletScales[0];this.planes.scale.y*=this.outletScales[0];for(const outlet of this.smokeOutlets){const puff=this.puffs[this.smokeIndex++%this.puffs.length];if(puff){puff.age=0;puff.origin.copy(outlet.origin);puff.direction.copy(outlet.direction);puff.sprite.position.copy(puff.origin).addScaledVector(puff.direction,.06);puff.sprite.scale.setScalar(.10);puff.sprite.material.opacity=0;puff.sprite.visible=true;}}this.onFire?.(row);}
 update(dt:number,throttle=0,rpm=0,active=true){dt=Math.max(0,Math.min(.1,dt));this.cooldown-=dt;for(const p of this.puffs){p.age=active&&this.car!=='leaf'?p.age+dt:1;const t=p.age/.32;p.sprite.visible=t<1;if(t<1){p.sprite.position.copy(p.origin).addScaledVector(p.direction,.06+.36*t);p.sprite.position.y+=.10*t;p.sprite.scale.setScalar(.10+.20*t);p.sprite.material.opacity=.13*Math.min(1,t*8)*(1-t)*(1-t)/Math.sqrt(this.smokeOutlets.length);}}this.life=Math.max(0,this.life-dt);
 if(!active||this.car==='leaf'){this.previous=0;this.pops=0;this.life=0;this.cooldown=0;}else{
 if(this.previous>.65&&throttle<.2&&rpm>.65){this.pops=1+Math.floor(Math.random()*3);this.cooldown=0;}
 if(throttle>.3)this.pops=0;
 if(this.cooldown<=0&&this.life<=0){if(throttle>.8&&rpm>=.985){this.fire(2);this.cooldown=this.duration+.025+Math.random()*.045;}else if(this.pops>0){this.fire(1);this.pops--;this.cooldown=this.duration+.025+Math.random()*.10;}}
 this.previous=throttle;}
 const k=this.life/this.duration;const progress=1-k,attack=T.MathUtils.smoothstep(progress,0,.125),release=1-T.MathUtils.smoothstep(progress,.75,1),envelope=(.35+.65*attack)*release;this.root.visible=k>0||this.puffs.some(p=>p.sprite.visible);this.planes.visible=k>0;for(const p of this.extraPlanes)p.visible=k>0;this.light.intensity=k>0?envelope*k*3/(1+this.extraLights.length):0;for(const l of this.extraLights)l.intensity=this.light.intensity;this.material.opacity=k>0?envelope:0;
 const frame=Math.min(7,Math.floor((1-k)*8));this.atlas.repeat.set(248/2048,248/1024);this.atlas.offset.set((frame*256+4)/2048,((3-this.row)*256+4)/1024);
 }
}
