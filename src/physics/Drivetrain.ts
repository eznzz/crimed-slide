import {engineProfile,limitedPowerScale,output,type EngineProfile} from '../vehicle/EngineProfile';
import {defaults,type Setup} from '../vehicle/Setup';
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
export const ratios=[3.32,1.90,1.31,1,0.76] as const;
export const finalDrive=4.08;
const curve:EngineProfile['curve']=[[900,110],[2000,190],[3500,324],[4500,367],[6000,335],[7000,259],[7600,0]];
export function engineTorque(rpm:number,points:EngineProfile['curve']=curve){
 for(let i=1;i<points.length;i++){const [a,x]=points[i-1],[b,y]=points[i];if(rpm<=b)return x+(y-x)*clamp((rpm-a)/(b-a),0,1);}
 return 0;
}
export function splitLsd(total:number,leftOmega:number,rightOmega:number,coupling=18){
 const correction=clamp((leftOmega-rightOmega)*coupling,-Math.abs(total)*0.45-80,Math.abs(total)*0.45+80);
 return {left:total/2-correction,right:total/2+correction};
}
export class Drivetrain {
 constructor(private setup:Setup=defaults()){}
 private improvedClutch=false;private capacity=420;
 setImprovedClutch(enabled:boolean){this.improvedClutch=enabled;}
 private highwayTuning=false;setHighwayTuning(enabled:boolean){this.highwayTuning=enabled;}
 private highwayCar='240sx';private profile=engineProfile('240sx');private electric=false;
 configureEngine(id:string){this.highwayCar=id;this.profile=engineProfile(id);this.capacity=Math.max(420,...this.profile.curve.map(v=>v[1]*1.15));this.electric=id==='leaf';this.reset();}
 telemetry={engineNm:0,engineKw:0,shaftKw:0,slipRpm:0,clutchLossKw:0};
 get rpmFraction(){return clamp(this.rpm/this.profile.redline,0,1);}
 manual=false;private limiterHold=0;
 requestShift(direction:number){if(!direction||this.electric)return;this.manual=true;this.limiterHold=0;const next=clamp(this.gear+Math.sign(direction),1,this.profile.ratios.length);if(next!==this.gear){this.gear=next;this.shiftTime=.22;this.cooldown=.65;}}
 private updateManual(dt:number,throttle:number){if(!this.manual)return;this.limiterHold=throttle>.8&&this.rpmFraction>=.985?this.limiterHold+dt:0;if(this.limiterHold>=4){this.manual=false;this.limiterHold=0;}}
 rpm=900;gear=1;clutch=0;private shiftTime=0;private cooldown=0;
 reset(){this.telemetry={engineNm:0,engineKw:0,shaftKw:0,slipRpm:0,clutchLossKw:0};this.manual=false;this.limiterHold=0;this.rpm=this.electric?0:900;this.gear=1;this.clutch=0;this.shiftTime=0;this.cooldown=0;}
 prepareLaunch(stationary=true){if(this.electric)return;this.clutch=stationary?1:0;this.shiftTime=0;this.cooldown=.65;if(stationary&&!this.manual)this.gear=1;}
 freeRev(dt:number,throttle:number){
  this.clutch=0;this.shiftTime=0;this.cooldown=0;
  const target=this.electric?0:900+clamp(throttle,0,1)*(this.profile.redline-900);
  this.rpm=clamp(this.rpm+clamp(target-this.rpm,-4200*dt,6500*dt),this.electric?0:850,this.profile.redline);
  this.updateManual(dt,throttle);this.telemetry={engineNm:0,engineKw:0,shaftKw:0,slipRpm:this.rpm,clutchLossKw:0};
 }
 step(dt:number,throttle:number,leftOmega:number,rightOmega:number,handbrake=0){
  throttle=clamp(throttle,0,1);if(handbrake>.5&&throttle>.8&&!this.electric){this.freeRev(dt,throttle);return {left:0,right:0};}this.updateManual(dt,throttle);
  const shaft=Math.max(0,(leftOmega+rightOmega)/2);if(this.electric){const ratio=this.profile.ratios[0]*this.setup.finalDrive;this.rpm=shaft*ratio*60/(2*Math.PI);this.gear=1;this.clutch=1;return splitLsd(throttle*engineTorque(this.rpm,this.profile.curve)*limitedPowerScale(this.profile,this.setup.power)*ratio*.94,leftOmega,rightOmega,this.setup.lsd);}
  let ratio=this.profile.ratios[this.gear-1]*this.setup.finalDrive;
  const shaftRpm=shaft*ratio*60/(2*Math.PI);
  this.cooldown=Math.max(0,this.cooldown-dt);
  const upshift=clamp(this.setup.upshift,Math.min(3000,this.profile.redline-500),this.profile.redline-200);
  const downshift=clamp(this.setup.downshift,900,upshift*.65);
  if(!this.manual&&this.shiftTime<=0&&this.cooldown<=0&&handbrake<0.5){
   const next=this.profile.ratios[this.gear];
   const nextRpm=shaftRpm*(next??this.profile.ratios[this.gear-1])/this.profile.ratios[this.gear-1];
   const normalUpshift=shaftRpm>=upshift&&this.rpm>=upshift-450;
   const limiterUpshift=throttle>.45&&this.rpm>=upshift&&shaftRpm>=upshift*.68&&nextRpm>=downshift+250;
   if(next!==undefined&&(normalUpshift||limiterUpshift)){this.gear++;this.shiftTime=.22;this.cooldown=.65;}
   else if(this.gear>1&&shaftRpm<downshift){
    const lowerRpm=shaftRpm*this.profile.ratios[this.gear-2]/this.profile.ratios[this.gear-1];
    if(lowerRpm<upshift-350){this.gear--;this.shiftTime=.22;this.cooldown=.65;}
   }
  }
  this.shiftTime=Math.max(0,this.shiftTime-dt);
  ratio=this.profile.ratios[this.gear-1]*this.setup.finalDrive;
  const targetClutch=this.shiftTime>0||handbrake>0.5?0:clamp((this.rpm-950)/1200,0,1);
  this.clutch+=(targetClutch-this.clutch)*(1-Math.exp(-12*dt));
  let omega=this.rpm*2*Math.PI/60;
  const power=limitedPowerScale(this.profile,this.setup.power);
  const limiter=clamp((this.profile.redline-this.rpm)/180,0,1);
  const combustion=throttle*engineTorque(this.rpm,this.profile.curve)*power*limiter*(this.shiftTime>0?0.12:1);
  const idle=clamp((900-this.rpm)*0.4,0,90);
  const drag=12+0.018*omega;
  if(this.shiftTime>0){const target=clamp(shaft*ratio,900*2*Math.PI/60,(this.profile.redline-200)*2*Math.PI/60);omega+=(target-omega)*(1-Math.exp(-18*dt));}
  const capacity=this.capacity*Math.max(1,power);const stiffness=2.5*Math.sqrt(Math.max(1,power));const slip=omega-shaft*ratio;
  // Implicit viscous coupling: stable even when stiffness is high at 120 Hz.
  const k=capacity/8*this.clutch;const predictedSlip=slip+(combustion+idle-drag)*dt/this.profile.inertia;
  const clutchTorque=this.shiftTime>0?0:this.improvedClutch?clamp(k*predictedSlip/(1+k*dt/this.profile.inertia),-capacity*this.clutch,capacity*this.clutch):clamp(slip*stiffness,-capacity,capacity)*this.clutch;
  this.telemetry.engineNm=combustion;this.telemetry.engineKw=combustion*omega/1000;this.telemetry.shaftKw=clutchTorque*shaft*ratio*.9/1000;this.telemetry.slipRpm=(omega-shaft*ratio)*60/(2*Math.PI);this.telemetry.clutchLossKw=Math.max(0,clutchTorque*(omega-shaft*ratio)/1000);
  omega+=(combustion+idle-drag-clutchTorque)*dt/this.profile.inertia;
  this.rpm=clamp(omega*60/(2*Math.PI),850,this.profile.redline);
  return splitLsd(clutchTorque*ratio*0.9,leftOmega,rightOmega,this.setup.lsd);
 }
 // Highway-only virtual final drive, matched to the 310 km/h envelope.
 stepHighway(dt:number,throttle:number,speed:number,radius:number,roadLoad:number,mass:number,handbrake:number){
  if(handbrake>.5&&throttle>.8&&!this.electric){this.freeRev(dt,throttle);return 0;}
  const p=this.profile,top=310/3.6,shaft=Math.max(0,speed)/Math.max(.15,radius);
  const last=p.ratios[p.ratios.length-1],up=clamp(this.setup.upshift,p.redline*.72,p.redline*.94);
  const final=(p.redline*.94)*2*Math.PI/60/(top/Math.max(.15,radius)*last);
  const ratioAt=(g:number)=>p.ratios[g-1]*final;
  this.cooldown=Math.max(0,this.cooldown-dt);
  const linked=shaft*ratioAt(this.gear)*60/(2*Math.PI);
  this.updateManual(dt,throttle);
  if(!this.manual&&!this.electric&&this.shiftTime<=0&&this.cooldown<=0){
   if(this.gear<p.ratios.length&&linked>up){this.gear++;this.shiftTime=.24;this.cooldown=.65;}
   else if(this.gear>1&&linked<Math.min(up*.58,this.setup.downshift)&&shaft*ratioAt(this.gear-1)*60/(2*Math.PI)<up*.92){this.gear--;this.shiftTime=.24;this.cooldown=.65;}
  }
  this.shiftTime=Math.max(0,this.shiftTime-dt);
  const ratio=ratioAt(this.gear),shaftRpm=shaft*ratio*60/(2*Math.PI);
  const launch=this.electric?0:900+throttle*1700+throttle*clamp(1-speed/12,0,1)*Math.max(0,this.rpm-2600)*.85;
  const targetRpm=clamp(Math.max(launch,shaftRpm),this.electric?0:850,p.redline);
  this.rpm+=(targetRpm-this.rpm)*(1-Math.exp(-dt*(this.shiftTime>0?16:9)));
  const targetClutch=this.shiftTime>0||handbrake>.5?0:this.electric?1:clamp((this.rpm-850)/1100,0,1);
  this.clutch+=(targetClutch-this.clutch)*(1-Math.exp(-dt*(targetClutch<this.clutch?24:8)));
  const peakW=output(p).ps*735.5;
  // Arcade homologation: enough power to overcome road load near maximum speed.
  // Preserve the approved GT3 RS envelope exactly; other cars use nominal factory power.
  const nominalPS:Record<string,number>={'240sx':360,'180sx':385,s15:370,'911':300,ae86:130,rx7:395,r34:460,'stock-z432':160,'stock-ae86':130,'stock-fc3s':215,'stock-s13':205,'stock-nsx':280,'stock-evo6':280,'stock-s15':250,'stock-r34':280,'stock-sti':280,'stock-m3':420,'stock-abarth':135,'stock-brz':235};
  const scale=this.highwayCar==='gt3rs'?Math.max(limitedPowerScale(p,this.setup.power),(roadLoad*top+mass*top*.55)/Math.max(1,peakW*.72)):(nominalPS[this.highwayCar]??output(p).ps)/Math.max(1,output(p).ps);
  const engineNm=engineTorque(this.rpm,p.curve)*scale*throttle*(this.highwayTuning&&this.highwayCar!=='gt3rs'?this.setup.power:1);
  const clutchNm=engineNm*this.clutch*(this.shiftTime>0?0:1);
  const wheelNm=clutchNm*ratio*.92;
  this.telemetry.engineNm=engineNm;this.telemetry.engineKw=engineNm*this.rpm*2*Math.PI/60000;
  this.telemetry.shaftKw=wheelNm*shaft/1000;this.telemetry.slipRpm=this.rpm-shaftRpm;
  this.telemetry.clutchLossKw=Math.max(0,clutchNm*(this.rpm-shaftRpm)*2*Math.PI/60000);
  return wheelNm/Math.max(.15,radius);
 }

}
