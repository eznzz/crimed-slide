import {defaults,type Setup} from '../vehicle/Setup';
import {vehicleSpec as s,wheelMounts,type WheelId} from '../vehicle/VehicleSpec';
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export const springRate=35200, damperRate=3570;
const mounts=wheelMounts();
const weight=s.mass*9.81;
const staticLoad=(front:boolean)=>weight*(front?s.frontWeightFraction:1-s.frontWeightFraction)/2;
export class Suspension {
 constructor(private setup:Setup=defaults()){}
 pitch=0;roll=0;
 private pitchRate=0;private rollRate=0;
 loads=Object.fromEntries(mounts.map(m=>[m.id,staticLoad(m.steer)])) as Record<WheelId,number>;
 reset(){this.pitch=this.roll=this.pitchRate=this.rollRate=0;for(const m of mounts)this.loads[m.id]=staticLoad(m.steer);}
 step(dt:number,forwardAcceleration:number,rightAcceleration:number){
  if(!(dt>0&&dt<=.02))return;
  // Flat-road sprung body: two angular degrees of freedom, no heave or unsprung masses.
  const springRate=this.setup.spring,damperRate=this.setup.damper;
  const pitchK=mounts.reduce((sum,m)=>sum+springRate*m.z*m.z,0);
  const rollK=mounts.reduce((sum,m)=>sum+springRate*m.x*m.x,0);
  const pitchC=pitchK*damperRate/springRate,rollC=rollK*damperRate/springRate;
  const pitchMoment=s.mass*forwardAcceleration*s.cgHeight;
  const rollMoment=s.mass*rightAcceleration*s.cgHeight;
  this.pitchRate+=(pitchMoment-pitchK*this.pitch-pitchC*this.pitchRate)/1800*dt;
  this.rollRate+=(rollMoment-rollK*this.roll-rollC*this.rollRate)/650*dt;
  this.pitch+=this.pitchRate*dt;this.roll+=this.rollRate*dt;
  // Positive pitch raises the nose; positive roll raises the right side.
  let sum=0;
  for(const m of mounts){
   const displacement=this.pitch*m.z-this.roll*m.x;
   const velocity=this.pitchRate*m.z-this.rollRate*m.x;
   const load=clamp(staticLoad(m.steer)+springRate*displacement+damperRate*velocity,0,weight);
   this.loads[m.id]=load;sum+=load;
  }
  // No vertical acceleration in the planar model.
  if(sum>0)for(const m of mounts)this.loads[m.id]*=weight/sum;
 }
}
