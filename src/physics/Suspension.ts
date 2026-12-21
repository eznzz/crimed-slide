import {defaults,type Setup} from '../vehicle/Setup';
import {vehicleSpec as s,wheelMounts,type WheelId,type WheelMount} from '../vehicle/VehicleSpec';
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export const springRate=85000, damperRate=11000;

export class Suspension {
 constructor(private setup:Setup=defaults()){}
 private mounts=wheelMounts();private mass:number=s.mass;private cgHeight:number=s.cgHeight;private fraction:number=s.frontWeightFraction;
 private staticLoad(front:boolean){return this.mass*9.81*(front?this.fraction:1-this.fraction)/2;}
 configure(mounts:WheelMount[],mass:number,cgHeight:number,fraction:number){this.mounts=mounts;this.mass=mass;this.cgHeight=cgHeight;this.fraction=fraction;this.reset();}
 pitch=0;roll=0;
 private pitchRate=0;private rollRate=0;
 loads=Object.fromEntries(this.mounts.map(m=>[m.id,this.staticLoad(m.steer)])) as Record<WheelId,number>;
 reset(){this.pitch=this.roll=this.pitchRate=this.rollRate=0;for(const m of this.mounts)this.loads[m.id]=this.staticLoad(m.steer);}
 step(dt:number,forwardAcceleration:number,rightAcceleration:number){
  if(!(dt>0&&dt<=.02))return;
  // Flat-road sprung body: two angular degrees of freedom, no heave or unsprung masses.
  const springRate=this.setup.spring,damperRate=this.setup.damper;
  const pitchK=this.mounts.reduce((sum,m)=>sum+springRate*m.z*m.z,0);
  const rollK=this.mounts.reduce((sum,m)=>sum+springRate*m.x*m.x,0);
  const pitchC=pitchK*damperRate/springRate,rollC=rollK*damperRate/springRate;
  const pitchMoment=this.mass*forwardAcceleration*this.cgHeight;
  const rollMoment=this.mass*rightAcceleration*this.cgHeight;
  this.pitchRate+=(pitchMoment-pitchK*this.pitch-pitchC*this.pitchRate)/1800*dt;
  this.rollRate+=(rollMoment-rollK*this.roll-rollC*this.rollRate)/650*dt;
  this.pitch+=this.pitchRate*dt;this.roll+=this.rollRate*dt;
  // Positive pitch raises the nose; positive roll raises the right side.
  const weight=this.mass*9.81;let sum=0;
  for(const m of this.mounts){
   const displacement=this.pitch*m.z-this.roll*m.x;
   const velocity=this.pitchRate*m.z-this.rollRate*m.x;
   const load=clamp(this.staticLoad(m.steer)+springRate*displacement+damperRate*velocity,0,weight);
   this.loads[m.id]=load;sum+=load;
  }
  // No vertical acceleration in the planar model.
  if(sum>0)for(const m of this.mounts)this.loads[m.id]*=weight/sum;
 }
}
