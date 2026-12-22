import * as T from 'three';
import type {VehiclePhysics} from '../physics/VehiclePhysics';
import type {VehicleRig} from '../vehicle/VehicleRig';
import type {WheelId} from '../vehicle/VehicleSpec';
const ids:WheelId[]=['FL','FR','RL','RR'];
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
export class TireEffects {
 readonly root=new T.Group();
 private readonly limit=8192;
 private readonly vertices=new Float32Array(this.limit*18);
 private readonly marks=new T.BufferGeometry();
 private readonly markMesh:T.Mesh;
 private cursor=0;private used=0;
 private previous=new Map<WheelId,T.Vector3>();
 private widths=new Map<WheelId,number>();
 private readonly pool=420;
 private particles:{sprite:T.Sprite;life:number;age:number;vx:number;vz:number;size:number}[]=[];
 private carry=new Map<WheelId,number>();
 private texture:T.CanvasTexture;
 private contact=new T.Vector3();
 constructor(){
  this.marks.setAttribute('position',new T.BufferAttribute(this.vertices,3).setUsage(T.DynamicDrawUsage));this.marks.setDrawRange(0,0);
  this.markMesh=new T.Mesh(this.marks,new T.MeshBasicMaterial({color:0x171719,transparent:true,opacity:.48,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}));this.markMesh.frustumCulled=false;this.root.add(this.markMesh);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d')!;
  for(let i=0;i<36;i++){const a=i*2.39996,r=30*Math.sqrt(i/36),x=64+Math.cos(a)*r,y=64+Math.sin(a)*r,rad=22+10*Math.sin(i*1.7);const g=ctx.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,'rgba(255,255,255,0.19)');g.addColorStop(.55,'rgba(255,255,255,0.10)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);}
  this.texture=new T.CanvasTexture(canvas);
  for(let i=0;i<this.pool;i++){const sprite=new T.Sprite(new T.SpriteMaterial({map:this.texture,color:0xc9c9c7,transparent:true,opacity:0,depthWrite:false}));sprite.visible=false;this.root.add(sprite);this.particles.push({sprite,life:0,age:0,vx:0,vz:0,size:0});}
 }
 measure(rig:VehicleRig){
  for(const id of ids){const wheel=rig.wheels.get(id);if(!wheel)continue;const box=new T.Box3().setFromObject(wheel.spin),size=box.getSize(new T.Vector3());const width=Math.min(size.x,size.y,size.z);this.widths.set(id,Number.isFinite(width)&&width>.10&&width<.55?width:.225);}
 }
 update(dt:number,physics:VehiclePhysics,rig:VehicleRig,ground:(x:number,z:number)=>number,enabled:boolean){
  dt=Math.min(.05,Math.max(0,dt));const q=physics.state,speed=Math.hypot(q.vx,q.vz);
  for(const p of this.particles){if(p.life<=0)continue;p.age+=dt;if(p.age>=p.life){p.life=0;p.sprite.visible=false;continue;}const t=p.age/p.life;p.sprite.position.x+=p.vx*dt;p.sprite.position.z+=p.vz*dt;p.sprite.position.y+=dt*(.45+t*.6);p.sprite.scale.setScalar(p.size*(1+3*t));p.sprite.material.opacity=.46*Math.min(1,t*12)*Math.pow(1-t,1.5);}
  if(!enabled){this.previous.clear();this.carry.clear();return;}
  rig.root.updateMatrixWorld(true);
  for(const id of ids){
   const w=physics.wheels[id],wheel=rig.wheels.get(id);if(!wheel)continue;
   wheel.steer.getWorldPosition(this.contact);const x=this.contact.x,z=this.contact.z,y=ground(x,z)+.018;
   const brake=speed>4&&physics.telemetry.acceleration<-3&&Math.abs(w.slip)>.12;
   const drift=speed>3&&Math.abs(w.slipAngle)>.18&&w.load>100;
   const width=this.widths.get(id)??.225;
   if(brake||drift){const last=this.previous.get(id);if(last){const dx=x-last.x,dz=z-last.z,len=Math.hypot(dx,dz);if(len>.045&&len<4){const nx=-dz/len*width/2,nz=dx/len*width/2;const a=[last.x+nx,ground(last.x+nx,last.z+nz)+.018,last.z+nz],b=[last.x-nx,ground(last.x-nx,last.z-nz)+.018,last.z-nz],c=[x+nx,ground(x+nx,z+nz)+.018,z+nz],d=[x-nx,ground(x-nx,z-nz)+.018,z-nz];this.vertices.set([...a,...b,...c,...b,...d,...c],this.cursor*18);this.cursor=(this.cursor+1)%this.limit;this.used=Math.min(this.limit,this.used+1);this.marks.setDrawRange(0,this.used*6);this.marks.getAttribute('position').needsUpdate=true;}}this.previous.set(id,new T.Vector3(x,y,z));}else this.previous.delete(id);
   const intensity=drift?clamp((Math.abs(w.slipAngle)-.15)*3+Math.abs(w.slip)*.6):0;
   let carry=(this.carry.get(id)??0)+intensity*65*dt;
   while(carry>=1){carry--;const p=this.particles.find(p=>p.life<=0);if(!p)break;p.life=2.2+Math.random()*1.3;p.age=0;p.size=.48+Math.random()*.38;p.vx=q.vx*.12+(Math.random()-.5)*1.5;p.vz=q.vz*.12+(Math.random()-.5)*1.5;p.sprite.position.set(x+(Math.random()-.5)*width,y+.16,z+(Math.random()-.5)*width);p.sprite.material.rotation=Math.random()*6.28;p.sprite.material.opacity=0;p.sprite.scale.setScalar(p.size);p.sprite.visible=true;}
   this.carry.set(id,carry);
  }
 }
 dispose(){this.marks.dispose();(this.markMesh.material as T.Material).dispose();for(const p of this.particles)p.sprite.material.dispose();this.texture.dispose();this.root.clear();}
}
