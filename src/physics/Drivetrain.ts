import {defaults,type Setup} from '../vehicle/Setup';
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
export const ratios=[3.32,1.90,1.31,1,0.76] as const;
export const finalDrive=4.08;
const curve=[[900,110],[2000,190],[3500,324],[4500,367],[6000,335],[7000,259],[7600,0]];
export function engineTorque(rpm:number){
 for(let i=1;i<curve.length;i++){const [a,x]=curve[i-1],[b,y]=curve[i];if(rpm<=b)return x+(y-x)*clamp((rpm-a)/(b-a),0,1);}
 return 0;
}
export function splitLsd(total:number,leftOmega:number,rightOmega:number,coupling=18){
 const correction=clamp((leftOmega-rightOmega)*coupling,-Math.abs(total)*0.45-80,Math.abs(total)*0.45+80);
 return {left:total/2-correction,right:total/2+correction};
}
export class Drivetrain {
 constructor(private setup:Setup=defaults()){}
 rpm=900;gear=1;clutch=0;private shiftTime=0;private cooldown=0;
 reset(){this.rpm=900;this.gear=1;this.clutch=0;this.shiftTime=0;this.cooldown=0;}
 step(dt:number,throttle:number,leftOmega:number,rightOmega:number,handbrake=0){
  throttle=clamp(throttle,0,1);
  const shaft=Math.max(0,(leftOmega+rightOmega)/2);
  let ratio=ratios[this.gear-1]*this.setup.finalDrive;
  const shaftRpm=shaft*ratio*60/(2*Math.PI);
  this.cooldown=Math.max(0,this.cooldown-dt);
  if(this.shiftTime<=0&&this.cooldown<=0&&handbrake<0.5){
   if(shaftRpm>this.setup.upshift&&this.rpm>this.setup.upshift-300&&this.gear<ratios.length){this.gear++;this.shiftTime=0.22;this.cooldown=0.65;}
   else if(shaftRpm<this.setup.downshift&&this.gear>1){this.gear--;this.shiftTime=0.22;this.cooldown=0.65;}
  }
  this.shiftTime=Math.max(0,this.shiftTime-dt);
  ratio=ratios[this.gear-1]*this.setup.finalDrive;
  const targetClutch=this.shiftTime>0||handbrake>0.5?0:clamp((this.rpm-950)/1200,0,1);
  this.clutch+=(targetClutch-this.clutch)*(1-Math.exp(-12*dt));
  let omega=this.rpm*2*Math.PI/60;
  const combustion=throttle*engineTorque(this.rpm)*this.setup.power*(this.shiftTime>0?0.12:1);
  const idle=clamp((900-this.rpm)*0.4,0,90);
  const drag=12+0.018*omega;
  if(this.shiftTime>0){const target=clamp(shaft*ratio,900*2*Math.PI/60,7400*2*Math.PI/60);omega+=(target-omega)*(1-Math.exp(-18*dt));}
  const clutchTorque=this.shiftTime>0?0:clamp((omega-shaft*ratio)*2.5,-420*Math.max(1,this.setup.power),420*Math.max(1,this.setup.power))*this.clutch;
  omega+=(combustion+idle-drag-clutchTorque)*dt/0.32;
  this.rpm=clamp(omega*60/(2*Math.PI),850,7600);
  return splitLsd(clutchTorque*ratio*0.9,leftOmega,rightOmega,this.setup.lsd);
 }
}
