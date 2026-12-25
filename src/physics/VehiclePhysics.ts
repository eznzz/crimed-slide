import {defaults} from '../vehicle/Setup';
import { vehicleSpec as s, wheelMounts, type WheelId, type WheelMount } from '../vehicle/VehicleSpec';
import type { SurfaceSample } from './SurfaceModel';
import { Suspension } from './Suspension';
import { Drivetrain } from './Drivetrain';
import { steeringTarget, relaxSlip } from './Handling';
import { tireForces } from './TireModel';
export interface DriverInput {throttle:number;brake:number;steer:number;handbrake:number;shift?:number}

const initial=()=>({x:0,z:0,yaw:0,vx:0,vz:0,yawRate:0});
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export class VehiclePhysics {
 private downforceArea=0;private aeroEnabled=false;private aeroFront=.45;
 setAero(enabled:boolean){this.aeroEnabled=enabled;}
 telemetry={speedKmh:0,acceleration:0,dragN:0,rollingN:0,downforceN:0};
 private cdA=.70;private crr=.012;private wheelbase=2.6;
 configureRoadLoad(id:string){this.downforceArea=({'240sx':.12,'180sx':.12,s15:.18,'911':.45,ae86:.06,rx7:.25,r34:.30,gt3rs:1.15} as Record<string,number>)[id]??0;this.aeroFront=id==='911'||id==='gt3rs'?.40:.45;this.cdA=({ '240sx':.68,'180sx':.66,s15:.66,'911':.82,ae86:.70,rx7:.64,r34:.76,gt3rs:.95 } as Record<string,number>)[id]??.70;}
 private mounts=wheelMounts();private mass:number=s.mass;private radii=new Map<WheelId,number>();private wangan=false;private cgHeight:number=s.cgHeight;private fraction:number=s.frontWeightFraction;
 setWangan(enabled:boolean){this.wangan=enabled;this.suspension.configure(this.mounts,this.mass,this.cgHeight*(enabled?.72:1),this.fraction);}
 configure(mounts:WheelMount[],radii:Map<WheelId,number>,mass:number,cgHeight:number,fraction:number){this.mounts=mounts;this.wheelbase=Math.max(1,Math.max(...mounts.map(m=>m.z))-Math.min(...mounts.map(m=>m.z)));this.radii=radii;this.mass=mass;this.cgHeight=cgHeight;this.fraction=fraction;this.setWangan(this.wangan);}
 state=initial(); previous=initial();
 readonly setup=defaults();
 readonly drivetrain=new Drivetrain(this.setup);
 readonly suspension=new Suspension(this.setup);
 wheels=Object.fromEntries(wheelMounts().map(w=>[w.id,{omega:0,angle:0,slip:0,slipAngle:0,load:0}])) as Record<WheelId,{omega:number;angle:number;slip:number;slipAngle:number;load:number}>;
 private arenaSteering=false;setArenaSteering(enabled:boolean){this.arenaSteering=enabled;}
 private launchCharge=0;private launchTime=0;private kickActive=false;private movingKick=false;private kickAge=0;
 private softSteering=false;setSoftSteering(enabled:boolean){this.softSteering=enabled;}
 private highwayTuning=false;setHighwayTuning(enabled:boolean){this.highwayTuning=enabled;this.drivetrain.setHighwayTuning(enabled);}
 reversing=false;
 private steer=0;private ax=0;private lateral=0;private highwayInput=0;
 reset(preservePose=false){this.launchCharge=0;this.launchTime=0;this.kickActive=false;this.movingKick=false;this.kickAge=0;this.reversing=false;const {x,z,yaw}=this.state;this.suspension.reset();this.drivetrain.reset();this.state=preservePose?{...initial(),x,z,yaw}:initial();this.previous={...this.state};this.steer=this.ax=this.lateral=this.highwayInput=0;for(const w of Object.values(this.wheels)){w.omega=w.angle=w.slip=w.slipAngle=w.load=0;}}
 recover(x:number,z:number,yaw:number){this.reset();Object.assign(this.state,{x,z,yaw});this.previous={...this.state};}
 // Approximate solid perimeter; oriented footprint, no parked-car contacts.
 resolveArenaBoundary(){
 const q=this.state,c=Math.abs(Math.cos(q.yaw)),n=Math.abs(Math.sin(q.yaw));
 const xLimit=48.55-(.9*c+2.3*n),zLimit=78.55-(.9*n+2.3*c);
 let impact=0;
 if(Math.abs(q.x)>xLimit){const sign=Math.sign(q.x);q.x=sign*xLimit;if(q.vx*sign>0){impact=Math.max(impact,Math.abs(q.vx));q.vx*=-.18;q.vz*=.8;}}
 if(Math.abs(q.z)>zLimit){const sign=Math.sign(q.z);q.z=sign*zLimit;if(q.vz*sign>0){impact=Math.max(impact,Math.abs(q.vz));q.vz*=-.18;q.vx*=.8;}}
 if(impact>0)q.yawRate*=.5;return impact;
 }
 steeringFor(id:WheelId){return id.startsWith('F')?this.steer:0;}
 interpolate(a:number){const p=this.previous,q=this.state;return {x:p.x+(q.x-p.x)*a,z:p.z+(q.z-p.z)*a,yaw:p.yaw+(q.yaw-p.yaw)*a,vx:q.vx,vz:q.vz};}
 step(dt:number,input:DriverInput,surface:SurfaceSample,gripScale=1,sampleAt?:(x:number,z:number)=>SurfaceSample,heightAt?:(x:number,z:number)=>number){
  if(!(dt>0&&dt<=0.02))return;
  if(!this.reversing&&input.shift)this.drivetrain.requestShift(input.shift);
  // Stationary handbrake rev test: no wheel torque or vehicle motion.
  if(input.handbrake>.8&&Math.hypot(this.state.vx,this.state.vz)<.25&&!this.reversing){
   this.previous={...this.state};this.state.vx=this.state.vz=this.state.yawRate=0;this.ax=this.lateral=0;
   this.drivetrain.freeRev(dt,input.throttle);this.launchCharge=input.throttle>.9?clamp((this.drivetrain.rpmFraction-.85)/.13,0,1):0;this.launchTime=0;this.suspension.step(dt,0,0);
   for(const m of this.mounts){const w=this.wheels[m.id];w.omega=w.slip=w.slipAngle=0;w.load=this.suspension.loads[m.id];}
   this.telemetry={speedKmh:0,acceleration:0,dragN:0,rollingN:0,downforceN:0};return;
  }
  const movingSpeed=Math.hypot(this.state.vx,this.state.vz);
  if(input.handbrake>.5){this.kickActive=false;this.launchCharge=input.throttle>.9?clamp((this.drivetrain.rpmFraction-.85)/.13,0,1):0;this.launchTime=0;}
  if(this.launchCharge>0&&input.handbrake<.2){if(input.throttle>.9){this.kickActive=true;this.movingKick=movingSpeed>=.5;this.kickAge=0;this.launchTime=.65*this.launchCharge;this.drivetrain.prepareLaunch(movingSpeed<.5);}this.launchCharge=0;}
  if(input.throttle<.5)this.kickActive=false;
  if(this.kickActive)this.kickAge+=dt;
  this.launchTime=input.throttle>.5?Math.max(0,this.launchTime-dt):0;
  if(this.reversing|| (input.brake>.05&&input.throttle<.05&&Math.hypot(this.state.vx,this.state.vz)<.35)){
   this.reversing=true;this.stepReverse(dt,input,surface,gripScale);return;
  }
  if(this.wangan){this.stepHighway(dt,input,surface,gripScale,heightAt);return;}
  const q=this.state;this.previous={...q};
  const c=Math.cos(q.yaw),n=Math.sin(q.yaw);
  const u=-n*q.vx-c*q.vz, v=c*q.vx-n*q.vz;
  const speed=Math.hypot(u,v),wheelbase=this.wheelbase;
  const blend=this.wangan?clamp((speed-20)/15,0,1):0;
  const low=this.softSteering?clamp(speed/14,0,1):1;const target=steeringTarget(input.steer,this.arenaSteering?0:speed)*this.setup.steering*(this.arenaSteering?1:.65+.35*low);
  const limit=Math.max(.045,Math.atan(9*wheelbase/Math.max(1,speed*speed)));
  const desired=target+(clamp(target,-limit,limit)-target)*blend;
  const rate=(2.8-1.4*blend)*(.42+.58*low);
  this.steer+=clamp(desired-this.steer,-rate*dt*this.setup.steerRate,rate*dt*this.setup.steerRate);
  this.suspension.step(dt,this.ax,this.lateral);
  const frontDriven=this.mounts.some(w=>w.steer&&w.driven),rearDriven=this.mounts.some(w=>!w.steer&&w.driven);const torque=this.drivetrain.step(dt,input.throttle,frontDriven&&!rearDriven?this.wheels.FL.omega:this.wheels.RL.omega,frontDriven&&!rearDriven?this.wheels.FR.omega:this.wheels.RR.omega,frontDriven&&!rearDriven&&input.throttle<=.8?0:input.handbrake);
  const downforce=this.wangan&&this.aeroEnabled?.5*1.225*this.downforceArea*u*u:0;
  let forwardForce=0,rightForce=0,moment=0;
  for(const m of this.mounts){
   const radius=this.radii.get(m.id)??s.wheelRadius;const w=this.wheels[m.id],delta=m.steer?this.steer:0,cd=Math.cos(delta),sd=Math.sin(delta);
   const wu=u+q.yawRate*m.x,wv=v+q.yawRate*m.z;
   const longitudinal=wu*cd-wv*sd,lateral=wu*sd+wv*cd;
   const load=this.suspension.loads[m.id]+downforce*(m.steer?this.aeroFront:1-this.aeroFront)*.5;
   const awd=frontDriven&&rearDriven;const drive=m.driven?(m.id.endsWith('L')?torque.left:torque.right)*(awd?(m.steer?.35:.65):1):0;
   const brake=clamp(input.brake,0,1)*(m.steer?1250:850)*this.setup.brake+(!m.steer?clamp(input.handbrake,0,1)*this.setup.handbrake:0);
   const slip=(w.omega*radius-longitudinal)/Math.max(3,Math.abs(longitudinal),Math.abs(w.omega*radius));
   w.slip=relaxSlip(w.slip,slip,dt,Math.max(Math.abs(longitudinal),Math.abs(w.omega*radius)),0.18);
   w.slipAngle=relaxSlip(w.slipAngle,Math.atan2(lateral,Math.max(1.5,Math.abs(longitudinal))),dt,Math.abs(longitudinal),0.24);
   w.load=load;
   const contact=sampleAt?.(q.x+c*m.x+n*m.z,q.z-n*m.x+c*m.z)??surface;
   const f=tireForces(w.slip,w.slipAngle,load,contact.friction*gripScale*this.setup.grip,contact.wetness);
   const free=w.omega+(drive-f.longitudinal*radius)*dt/1.8;
   w.omega=Math.sign(free)*Math.max(0,Math.abs(free)-brake*dt/1.8);
   w.angle-=w.omega*dt;
   const fu=f.longitudinal*cd+f.lateral*sd, fv=-f.longitudinal*sd+f.lateral*cd;
   forwardForce+=fu;rightForce+=fv;moment+=m.z*fv+m.x*fu;
  }
  const dragN=this.wangan?.5*1.225*this.cdA*u*Math.abs(u):u*(35+.42*Math.abs(u));const rollingN=this.wangan?this.crr*this.mass*9.81*Math.tanh(u/1.5):0;forwardForce-=dragN+rollingN;rightForce-=v*35;
  this.ax=forwardForce/this.mass;this.telemetry.speedKmh=speed*3.6;this.telemetry.acceleration=this.ax;this.telemetry.dragN=dragN;this.telemetry.rollingN=rollingN;this.telemetry.downforceN=downforce;this.lateral=rightForce/this.mass;
  q.vx+=(-n*this.ax+c*this.lateral)*dt;q.vz+=(-c*this.ax-n*this.lateral)*dt;
  if(heightAt){const gx=(heightAt(q.x+.5,q.z)-heightAt(q.x-.5,q.z)),gz=(heightAt(q.x,q.z+.5)-heightAt(q.x,q.z-.5));q.vx-=9.81*gx*dt;q.vz-=9.81*gz*dt;}
  q.yawRate+=(moment/(1900*(1+.15*blend))-q.yawRate*(.15+.20*blend))*dt;
  q.yaw+=q.yawRate*dt;q.x+=q.vx*dt;q.z+=q.vz*dt;
 }
 private stepReverse(dt:number,input:DriverInput,surface:SurfaceSample,gripScale:number){
  const q=this.state;this.previous={...q};const c=Math.cos(q.yaw),n=Math.sin(q.yaw);
  let u=-n*q.vx-c*q.vz;const grip=clamp(surface.friction*gripScale*this.setup.grip,.35,1.3);
  const brake=clamp(input.throttle,0,1),drive=clamp(input.brake,0,1);
  if(brake>.05&&u>=-.05){this.reversing=false;this.drivetrain.reset();q.vx=q.vz=q.yawRate=0;this.ax=0;return;}
  const old=u;u=Math.min(0,u);u=brake>.05?Math.min(0,u+brake*8*grip*dt):Math.max(-25/3.6,u-drive*2.8*grip*dt+(.35*(1-drive))*dt);
  this.steer+=clamp(input.steer*.45-this.steer,-2.8*dt,2.8*dt);
  q.yawRate=u*Math.tan(this.steer)/this.wheelbase;q.yaw+=q.yawRate*dt;
  q.vx=-Math.sin(q.yaw)*u;q.vz=-Math.cos(q.yaw)*u;q.x+=q.vx*dt;q.z+=q.vz*dt;
  this.ax=(u-old)/dt;this.lateral=0;this.suspension.step(dt,this.ax,0);
  this.drivetrain.rpm=900+Math.abs(u)*350;this.telemetry.speedKmh=Math.abs(u)*3.6;this.telemetry.acceleration=this.ax;
  for(const m of this.mounts){const w=this.wheels[m.id];w.omega=(u+q.yawRate*m.x)/(this.radii.get(m.id)??s.wheelRadius);w.angle-=w.omega*dt;w.slip=w.slipAngle=0;w.load=this.suspension.loads[m.id];}
 }
 // Independent expressway hybrid: acceleration envelope + inertial bicycle response.
 private stepHighway(dt:number,input:DriverInput,surface:SurfaceSample,gripScale:number,heightAt?:(x:number,z:number)=>number){
  const q=this.state;this.previous={...q};const c=Math.cos(q.yaw),n=Math.sin(q.yaw);
  let u=-n*q.vx-c*q.vz,v=c*q.vx-n*q.vz;const speed=Math.hypot(u,v),top=310/3.6;
  const throttle=clamp(input.throttle,0,1),brake=clamp(input.brake,0,1),hand=clamp(input.handbrake,0,1);
  const smooth=(x:number)=>{x=clamp(x,0,1);return x*x*(3-2*x);};
  // Freeze steering response at the 70 km/h reference above that speed.
  const steeringSpeed=Math.min(Math.abs(u),70/3.6);
  const high=smooth(Math.min(speed,70/3.6)/65),grip=clamp(surface.friction*gripScale*this.setup.grip,.35,1.3);
  const crawl=1-smooth(speed/(45/3.6));
  this.highwayInput+=(clamp(input.steer,-1,1)-this.highwayInput)*(1-Math.exp(-dt/(.085*(1+.02*high)*(1+.65*crawl))));
  const lowBoost=1-smooth(speed/(60/3.6));
  const lateralLimit=8.2*(1-.02*high)*grip*(1-.25*crawl+.12*lowBoost*(1-crawl));
  const highBoost=1+.05*smooth((speed-60/3.6)/(80/3.6));
  const maxSteer=Math.min(.52*(1-.28*crawl+.10*lowBoost*(1-crawl)),Math.atan(lateralLimit*this.wheelbase/Math.max(1,steeringSpeed*steeringSpeed)))*highBoost;
  const desired=this.highwayInput*maxSteer*(this.highwayTuning?this.setup.steering:1);
  this.steer+=(desired-this.steer)*(1-Math.exp(-dt*(this.highwayTuning?this.setup.steerRate:1)/(.065*(1+.02*high)*(1+.55*crawl))));
  const yawTarget=Math.sign(u)*steeringSpeed*Math.tan(this.steer)/this.wheelbase;
  const yawLimit=lateralLimit/Math.max(5,steeringSpeed)*highBoost;
  q.yawRate+=(clamp(yawTarget,-yawLimit,yawLimit)-q.yawRate)*(1-Math.exp(-dt*(1-.75*hand)/(.10*(1+.02*high)*(1-.12*lowBoost))));
  const slipTarget=-q.yawRate*Math.min(1.2,this.wheelbase*.45);
  const oldV=v;v+=(slipTarget-v)*(1-Math.exp(-dt*5*(1-hand)));
  // Restore legacy rear-wheel brake torque and tire-force yaw response only while handbraking.
  let handForce=0,handSide=0,handMoment=0;
  if(hand>0){for(const m of this.mounts){const w=this.wheels[m.id],r=this.radii.get(m.id)??s.wheelRadius,delta=m.steer?this.steer:0,cd=Math.cos(delta),sd=Math.sin(delta),wu=u+q.yawRate*m.x,wv=v+q.yawRate*m.z;
   const longitudinal=wu*cd-wv*sd,lateral=wu*sd+wv*cd,load=this.suspension.loads[m.id];
   const omega=m.steer?longitudinal/r:Math.sign(w.omega)*Math.max(0,Math.abs(w.omega)-hand*this.setup.handbrake*dt/1.8);
   const slip=(omega*r-longitudinal)/Math.max(3,Math.abs(longitudinal),Math.abs(omega*r));
   const tire=tireForces(slip,Math.atan2(lateral,Math.max(1.5,Math.abs(longitudinal))),load,surface.friction*gripScale*this.setup.grip,surface.wetness);
   if(!m.steer)tire.lateral*=1-.85*hand;
   const fu=tire.longitudinal*cd+tire.lateral*sd,fv=-tire.longitudinal*sd+tire.lateral*cd;handForce+=fu;handSide+=fv;handMoment+=m.z*fv+m.x*fu;w.omega=omega;w.slip=slip;
  }v+=handSide/this.mass*dt*hand;q.yawRate+=(handMoment/1900-q.yawRate*.15)*dt*hand;v=clamp(v,-Math.max(1,u)*.85,Math.max(1,u)*.85);}
  const drag=.5*1.225*this.cdA*u*Math.abs(u),rolling=this.crr*this.mass*9.81*Math.tanh(u/1.5);
  const driven=this.mounts.filter(m=>m.driven);
  const radius=driven.reduce((sum,m)=>sum+(this.radii.get(m.id)??s.wheelRadius),0)/Math.max(1,driven.length)||s.wheelRadius;
  const topLoad=.5*1.225*this.cdA*top*top+this.crr*this.mass*9.81;
  const wheelSpeed=driven.reduce((sum,m)=>sum+Math.max(0,this.wheels[m.id].omega*(this.radii.get(m.id)??s.wheelRadius)),0)/Math.max(1,driven.length);const launchBlend=Math.max(1-smooth(speed/14),this.kickActive?1:0,clamp(this.launchTime/.65,0,1));const force=this.drivetrain.stepHighway(dt,throttle,Math.max(u,u+(wheelSpeed-u)*launchBlend),radius,topLoad,this.mass,hand);
  const available=Math.sqrt(Math.max(0,(9.81*grip)**2-(u*q.yawRate)**2));
  const limiter=1-smooth((u-(top-1.5))/1.5);
  const launchSlip=clamp((wheelSpeed-u)/Math.max(3,wheelSpeed),0,1)*launchBlend;const drive=Math.min(force/this.mass,available,7.8)*(this.kickActive&&this.movingKick?smooth(this.kickAge/.35):1)*(1-.25*launchSlip)*limiter*(1-brake)*(1-hand);
  const serviceBrake=brake*16*this.setup.brake*grip*(.75+.25*clamp(available/(9.81*grip),0,1));
  const parkingBrake=Math.max(0,-handForce/this.mass)*hand;
  const slideAngle=Math.atan2(Math.abs(v),Math.max(.5,Math.abs(u)));
  const slideDrag=hand*grip*(1.2+3.8*Math.sin(slideAngle));
  const targetAx=drive-(drag+rolling)/this.mass-serviceBrake-parkingBrake-slideDrag;
  this.ax+=(targetAx-this.ax)*(1-Math.exp(-dt/(brake>.01?.055:.16)));
  u=Math.max(0,u+this.ax*dt);if(u>top)u=top+(u-top)*Math.exp(-dt*3);
  // Rotate local velocity opposite the body rotation to preserve world-space inertia.
  // Handbrake cannot inject translational kinetic energy.
  if(hand>0){const turn=q.yawRate*dt*hand,ct=Math.cos(turn),st=Math.sin(turn),nextU=u*ct-v*st;v=u*st+v*ct;u=nextU;
   const cap=Math.max(0,speed-dt*hand*grip*(.8+2.5*Math.sin(slideAngle))),actual=Math.hypot(u,v);if(actual>cap&&actual>0){u*=cap/actual;v*=cap/actual;}}
  this.lateral=(v-oldV)/dt-u*q.yawRate;
  q.yaw+=q.yawRate*dt;const nc=Math.cos(q.yaw),nn=Math.sin(q.yaw);
  q.vx=-nn*u+nc*v;q.vz=-nc*u-nn*v;
  if(heightAt){q.vx-=9.81*(heightAt(q.x+.5,q.z)-heightAt(q.x-.5,q.z))*dt;q.vz-=9.81*(heightAt(q.x,q.z+.5)-heightAt(q.x,q.z-.5))*dt;}
  q.x+=q.vx*dt;q.z+=q.vz*dt;
  this.suspension.step(dt,this.ax,this.lateral);
  for(const m of this.mounts){const w=this.wheels[m.id],radius=this.radii.get(m.id)??s.wheelRadius;const rollingOmega=(u+q.yawRate*m.x)/radius;if(hand===0||m.steer){if(m.driven&&hand===0&&launchBlend>.01){const excess=Math.max(0,force/Math.max(1,driven.length)-this.suspension.loads[m.id]*grip);const target=rollingOmega+Math.max(Math.min(35,excess*.025),(this.movingKick&&this.kickActive?24*smooth(this.kickAge/.25):45)*clamp(this.launchTime/.65,0,1)*Math.max(.25,1-speed/top))*launchBlend*throttle*(1-brake);w.omega+=(target-w.omega)*(1-Math.exp(-dt*12));w.slip=(w.omega*radius-rollingOmega*radius)/Math.max(3,Math.abs(w.omega*radius),Math.abs(rollingOmega*radius));}else{w.omega=rollingOmega;w.slip=0;}}w.angle-=w.omega*dt;const delta=m.steer?this.steer:0,wu=u+q.yawRate*m.x,wv=v+q.yawRate*m.z;w.slipAngle=Math.atan2(wu*Math.sin(delta)+wv*Math.cos(delta),Math.max(1,Math.abs(wu*Math.cos(delta)-wv*Math.sin(delta))));w.load=this.suspension.loads[m.id];}
  if(this.kickActive&&this.launchTime<=0&&driven.every(m=>Math.abs(this.wheels[m.id].slip)<.10))this.kickActive=false;
  this.telemetry.speedKmh=Math.hypot(q.vx,q.vz)*3.6;this.telemetry.acceleration=this.ax;this.telemetry.dragN=drag;this.telemetry.rollingN=rolling;this.telemetry.downforceN=0;
 }

}
