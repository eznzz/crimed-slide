import * as T from 'three';
import type {VehiclePhysics} from '../physics/VehiclePhysics';
import {wheelMounts} from '../vehicle/VehicleSpec';
import {sampleTrack} from '../world/TrackSurface';
export class WaterSpray {
 private readonly count=384;
 private readonly positions=new Float32Array(this.count*3);
 private readonly life=new Float32Array(this.count);
 private readonly velocity=new Float32Array(this.count*3);
 private cursor=0;private carry=0;
 readonly points:T.Points;
 constructor(){
  this.positions.fill(-1000);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(this.positions,3).setUsage(T.DynamicDrawUsage));
  this.points=new T.Points(g,new T.PointsMaterial({color:0xc2d0d5,size:.12,transparent:true,opacity:.23,depthWrite:false}));this.points.frustumCulled=false;
 }
 update(dt:number,physics:VehiclePhysics,enabled:boolean){
  const q=physics.state,speed=Math.hypot(q.vx,q.vz),c=Math.cos(q.yaw),n=Math.sin(q.yaw);
  for(let i=0;i<this.count;i++){if(this.life[i]<=0)continue;this.life[i]-=dt;const k=i*3;
   if(this.life[i]<=0){this.positions[k+1]=-1000;continue;}
   this.velocity[k+1]-=4*dt;for(let a=0;a<3;a++)this.positions[k+a]+=this.velocity[k+a]*dt;
   if(this.positions[k+1]<0){this.life[i]=0;this.positions[k+1]=-1000;}
  }
  this.carry+=enabled?Math.min(100,speed*5)*dt:0;
  while(this.carry>=1){this.carry--;for(const m of wheelMounts()){
   const x=q.x+c*m.x+n*m.z,z=q.z-n*m.x+c*m.z,s=sampleTrack(x,z);
   if(s.wetness<.6||speed<2)continue;
   const i=this.cursor++%this.count,k=i*3;
   this.positions.set([x,.08,z],k);this.velocity.set([q.vx*.35+c*m.x*.5,1.1+s.waterDepth*100,q.vz*.35-n*m.x*.5],k);this.life[i]=.45;
  }}
  this.points.geometry.getAttribute('position').needsUpdate=true;
 }
}
