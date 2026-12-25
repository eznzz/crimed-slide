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
 private readonly markUV=new Float32Array(this.limit*12);
 private readonly markAlpha=new Float32Array(this.limit*6);
 private runs=new Map<WheelId,{distance:number;segments:{slot:number;start:number;end:number;a:number;b:number}[];strength:number}>();
 private owners=new Map<number,object>();
 private readonly marks=new T.BufferGeometry();
 private readonly markMesh:T.Mesh;
 private cursor=0;private used=0;
 private previous=new Map<WheelId,T.Vector3>();
 private edges=new Map<WheelId,{left:number[];right:number[]}>();
 private localSmoke=new T.Vector3();private inverse=new T.Matrix4();private bodyBounds=new T.Box3();
 private widths=new Map<WheelId,number>();
 private readonly pool=420;
 private particles:{sprite:T.Sprite;life:number;age:number;vx:number;vz:number;size:number}[]=[];
 private carry=new Map<WheelId,number>();
 private texture:T.CanvasTexture;
 private contact=new T.Vector3();
 private finish(id:WheelId){
  const run=this.runs.get(id);if(!run)return;
  for(const seg of run.segments){if(this.owners.get(seg.slot)!==seg)continue;const a=seg.a*T.MathUtils.smoothstep(run.distance-seg.start,0,.85),b=seg.b*T.MathUtils.smoothstep(run.distance-seg.end,0,.85);this.markAlpha.set([a,a,b,a,b,b],seg.slot*6);}
  this.marks.getAttribute('markAlpha').needsUpdate=true;this.runs.delete(id);
 }
 constructor(){
  this.marks.setAttribute('position',new T.BufferAttribute(this.vertices,3).setUsage(T.DynamicDrawUsage));this.marks.setAttribute('uv',new T.BufferAttribute(this.markUV,2).setUsage(T.DynamicDrawUsage));this.marks.setAttribute('markAlpha',new T.BufferAttribute(this.markAlpha,1).setUsage(T.DynamicDrawUsage));this.marks.setDrawRange(0,0);
  this.markMesh=new T.Mesh(this.marks,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,vertexShader:`attribute float markAlpha;varying float vAlpha;varying vec2 vMark;void main(){vAlpha=markAlpha;vMark=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying float vAlpha;varying vec2 vMark;void main(){float edge=smoothstep(0.,.13,vMark.x)*smoothstep(0.,.13,1.-vMark.x);float grain=fract(sin(dot(floor(vMark*vec2(36.,85.)),vec2(12.9898,78.233)))*43758.5453);float tread=.86+.14*smoothstep(.15,.45,fract(vMark.x*5.));gl_FragColor=vec4(vec3(.012,.012,.013),vAlpha*edge*tread*(.83+.17*grain));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));this.markMesh.frustumCulled=false;this.root.add(this.markMesh);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d')!;
  for(let i=0;i<36;i++){const a=i*2.39996,r=30*Math.sqrt(i/36),x=64+Math.cos(a)*r,y=64+Math.sin(a)*r,rad=22+10*Math.sin(i*1.7);const g=ctx.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,'rgba(255,255,255,0.19)');g.addColorStop(.55,'rgba(255,255,255,0.10)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);}
  this.texture=new T.CanvasTexture(canvas);
  for(let i=0;i<this.pool;i++){const sprite=new T.Sprite(new T.SpriteMaterial({map:this.texture,color:0xc9c9c7,transparent:true,opacity:0,depthWrite:false}));sprite.visible=false;this.root.add(sprite);this.particles.push({sprite,life:0,age:0,vx:0,vz:0,size:0});}
 }
 measure(rig:VehicleRig){
  rig.root.updateMatrixWorld(true);this.bodyBounds.setFromObject(rig.body);this.bodyBounds.applyMatrix4(new T.Matrix4().copy(rig.root.matrixWorld).invert());
  for(const id of ids){const wheel=rig.wheels.get(id);if(!wheel)continue;const box=new T.Box3().setFromObject(wheel.spin),size=box.getSize(new T.Vector3());const width=Math.min(size.x,size.y,size.z);this.widths.set(id,Number.isFinite(width)&&width>.10&&width<.55?width:.225);}
 }
 update(dt:number,physics:VehiclePhysics,rig:VehicleRig,ground:(x:number,z:number)=>number,enabled:boolean){
  dt=Math.min(.05,Math.max(0,dt));const q=physics.state,speed=Math.hypot(q.vx,q.vz);rig.root.updateMatrixWorld(true);this.inverse.copy(rig.root.matrixWorld).invert();
  for(const p of this.particles){if(p.life<=0)continue;p.age+=dt;if(p.age>=p.life){p.life=0;p.sprite.visible=false;continue;}const t=p.age/p.life;p.sprite.position.x+=p.vx*dt;p.sprite.position.z+=p.vz*dt;p.sprite.position.y+=dt*(.45+t*.6);p.sprite.scale.setScalar(p.size*(1+3*t));this.localSmoke.copy(p.sprite.position).applyMatrix4(this.inverse);const b=this.bodyBounds;const margin=p.sprite.scale.x*.5;const gap=Math.max(b.min.x-this.localSmoke.x,this.localSmoke.x-b.max.x,b.min.z-this.localSmoke.z,this.localSmoke.z-b.max.z,this.localSmoke.y-b.max.y);p.sprite.material.opacity=.46*Math.min(1,t*12)*Math.pow(1-t,1.5)*T.MathUtils.smoothstep(gap,margin,margin+.35);}
  if(!enabled){for(const id of ids)this.finish(id);this.previous.clear();this.edges.clear();this.carry.clear();return;}
  rig.root.updateMatrixWorld(true);
  for(const id of ids){
   const w=physics.wheels[id],wheel=rig.wheels.get(id);if(!wheel)continue;
   wheel.steer.getWorldPosition(this.contact);const x=this.contact.x,z=this.contact.z,y=ground(x,z)+.018;
   const brake=speed>4&&physics.telemetry.acceleration<-3&&Math.abs(w.slip)>.12;
   const drift=speed>3&&Math.abs(w.slipAngle)>.18&&w.load>100;
   const burnout=w.slip>.16&&w.load>100&&Math.abs(w.omega)>5;
   const width=this.widths.get(id)??.225;
   if(brake||drift||burnout){
    const last=this.previous.get(id);
    if(!last){this.runs.set(id,{distance:0,segments:[],strength:0});this.previous.set(id,new T.Vector3(x,y,z));}
    else{const dx=x-last.x,dz=z-last.z,len=Math.hypot(dx,dz);
     if(len>=4){this.finish(id);this.runs.set(id,{distance:0,segments:[],strength:0});this.edges.delete(id);this.previous.set(id,new T.Vector3(x,y,z));}
     else if(len>.045){const nx=-dz/len*width/2,nz=dx/len*width/2;
      const edge=(px:number,pz:number)=>({left:[px+nx,ground(px+nx,pz+nz)+.018,pz+nz],right:[px-nx,ground(px-nx,pz-nz)+.018,pz-nz]});
      const old=this.edges.get(id)??edge(last.x,last.z),next=edge(x,z);
      this.vertices.set([...old.left,...old.right,...next.left,...old.right,...next.right,...next.left],this.cursor*18);
      const run=this.runs.get(id)!;const start=run.distance,end=start+len;
      const target=.55+.40*clamp(Math.max(Math.abs(w.slip)*1.8,Math.abs(w.slipAngle)*2.5))*clamp(w.load/1500);
      const a=run.strength*T.MathUtils.smoothstep(start,0,.75);run.strength=T.MathUtils.lerp(run.strength,target,1-Math.exp(-len*5));const b=run.strength*T.MathUtils.smoothstep(end,0,.75);
      const seg={slot:this.cursor,start,end,a,b};this.owners.set(this.cursor,seg);run.segments.push(seg);run.distance=end;while(run.segments.length>1&&run.segments[0].end<end-1.2)run.segments.shift();
      this.markUV.set([0,start,1,start,0,end,1,start,1,end,0,end],this.cursor*12);this.markAlpha.set([a,a,b,a,b,b],this.cursor*6);this.marks.getAttribute('uv').needsUpdate=true;this.marks.getAttribute('markAlpha').needsUpdate=true;
      this.edges.set(id,next);this.previous.set(id,new T.Vector3(x,y,z));this.cursor=(this.cursor+1)%this.limit;this.used=Math.min(this.limit,this.used+1);this.marks.setDrawRange(0,this.used*6);this.marks.getAttribute('position').needsUpdate=true;
     }
    }
   }else{this.finish(id);this.previous.delete(id);this.edges.delete(id);}
   const intensity=Math.max(drift&&id.startsWith('R')?clamp((Math.abs(w.slipAngle)-.15)*3+Math.abs(w.slip)*.6):0,burnout?clamp((w.slip-.12)*2)*clamp(w.load/1500):0);
   let carry=(this.carry.get(id)??0)+intensity*65*dt;
   while(carry>=1){carry--;const p=this.particles.find(p=>p.life<=0);if(!p)break;p.life=2.2+Math.random()*1.3;p.age=0;p.size=.48+Math.random()*.38;const outward=new T.Vector3(id.endsWith('L')?-1:1,0,1.3).transformDirection(rig.root.matrixWorld);p.vx=q.vx*.12+outward.x*2.2+(Math.random()-.5)*.6;p.vz=q.vz*.12+outward.z*2.2+(Math.random()-.5)*.6;p.sprite.position.set(x+(Math.random()-.5)*width,y+.16,z+(Math.random()-.5)*width);p.sprite.material.rotation=Math.random()*6.28;p.sprite.material.opacity=0;p.sprite.scale.setScalar(p.size);p.sprite.visible=true;}
   this.carry.set(id,carry);
  }
 }
 dispose(){this.marks.dispose();(this.markMesh.material as T.Material).dispose();for(const p of this.particles)p.sprite.material.dispose();this.texture.dispose();this.root.clear();}
}
