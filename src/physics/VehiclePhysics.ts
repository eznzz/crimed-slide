import { vehicleSpec as s, wheelMounts, type WheelId } from '../vehicle/VehicleSpec';
import type { SurfaceSample } from './SurfaceModel';
import { Drivetrain } from './Drivetrain';
import { steeringTarget, relaxSlip } from './Handling';
import { tireForces } from './TireModel';
export interface DriverInput {throttle:number;brake:number;steer:number;handbrake:number}
const initial=()=>({x:0,z:0,yaw:0,vx:0,vz:0,yawRate:0});
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export class VehiclePhysics {
 state=initial(); previous=initial();
 readonly drivetrain=new Drivetrain();
 wheels=Object.fromEntries(wheelMounts().map(w=>[w.id,{omega:0,angle:0,slip:0,slipAngle:0,load:0}])) as Record<WheelId,{omega:number;angle:number;slip:number;slipAngle:number;load:number}>;
 private steer=0;private ax=0;private lateral=0;
 reset(){this.drivetrain.reset();this.state=initial();this.previous=initial();this.steer=this.ax=this.lateral=0;for(const w of Object.values(this.wheels)){w.omega=w.angle=w.slip=w.slipAngle=w.load=0;}}
 steeringFor(id:WheelId){return id.startsWith('F')?this.steer:0;}
 interpolate(a:number){const p=this.previous,q=this.state;return {x:p.x+(q.x-p.x)*a,z:p.z+(q.z-p.z)*a,yaw:p.yaw+(q.yaw-p.yaw)*a,vx:q.vx,vz:q.vz};}
 step(dt:number,input:DriverInput,surface:SurfaceSample,gripScale=1){
  if(!(dt>0&&dt<=0.02))return;
  const q=this.state;this.previous={...q};
  const c=Math.cos(q.yaw),n=Math.sin(q.yaw);
  const u=-n*q.vx-c*q.vz, v=c*q.vx-n*q.vz;
  this.steer+=clamp(steeringTarget(input.steer,Math.hypot(u,v))-this.steer,-2.8*dt,2.8*dt);
  const weight=s.mass*9.81;
  const front=clamp(weight*s.frontWeightFraction-s.mass*this.ax*s.cgHeight/s.wheelbase,weight*0.15,weight*0.85);
  const torque=this.drivetrain.step(dt,input.throttle,this.wheels.RL.omega,this.wheels.RR.omega,input.handbrake);
  let forwardForce=0,rightForce=0,moment=0;
  for(const m of wheelMounts()){
   const w=this.wheels[m.id],delta=m.steer?this.steer:0,cd=Math.cos(delta),sd=Math.sin(delta);
   const wu=u+q.yawRate*m.x,wv=v+q.yawRate*m.z;
   const longitudinal=wu*cd-wv*sd,lateral=wu*sd+wv*cd;
   const axle=m.steer?front:weight-front;
   const track=m.steer?s.frontTrack:s.rearTrack;
   const transfer=clamp(s.mass*this.lateral*s.cgHeight/track*(axle/weight),-axle*0.45,axle*0.45);
   const load=axle/2-Math.sign(m.x)*transfer;
   const drive=m.id==='RL'?torque.left:m.id==='RR'?torque.right:0;
   const brake=clamp(input.brake,0,1)*(m.steer?1250:850)+(m.driven?clamp(input.handbrake,0,1)*1800:0);
   const slip=(w.omega*s.wheelRadius-longitudinal)/Math.max(3,Math.abs(longitudinal),Math.abs(w.omega*s.wheelRadius));
   w.slip=relaxSlip(w.slip,slip,dt,Math.abs(longitudinal),0.18);
   w.slipAngle=relaxSlip(w.slipAngle,Math.atan2(lateral,Math.max(1.5,Math.abs(longitudinal))),dt,Math.abs(longitudinal),0.24);
   w.load=load;
   const f=tireForces(w.slip,w.slipAngle,load,surface.friction*gripScale,surface.wetness);
   const free=w.omega+(drive-f.longitudinal*s.wheelRadius)*dt/1.8;
   w.omega=Math.sign(free)*Math.max(0,Math.abs(free)-brake*dt/1.8);
   w.angle-=w.omega*dt;
   const fu=f.longitudinal*cd+f.lateral*sd, fv=-f.longitudinal*sd+f.lateral*cd;
   forwardForce+=fu;rightForce+=fv;moment+=m.z*fv+m.x*fu;
  }
  forwardForce-=u*(35+0.42*Math.abs(u));rightForce-=v*35;
  this.ax=forwardForce/s.mass;this.lateral=rightForce/s.mass;
  q.vx+=(-n*this.ax+c*this.lateral)*dt;q.vz+=(-c*this.ax-n*this.lateral)*dt;
  q.yawRate+=(moment/1900-q.yawRate*0.15)*dt;
  q.yaw+=q.yawRate*dt;q.x+=q.vx*dt;q.z+=q.vz*dt;
 }
}
