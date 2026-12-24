import {unit} from './Synthesis';
export function perspective(mode:number){return mode===4?{weights:[.55,.8,1],hz:[1600,3100,4200],pan:.25}:mode===0?{weights:[.45,1,.8],hz:[4500,10000,8500],pan:.65}:{weights:[1,.65,.7],hz:[6500,8500,7500],pan:1};}
export function tireAudio(slip:number,angle:number,load:number,speed:number,wetness:number){const energy=unit(Math.hypot(slip/.25,angle/.35)*.45)*unit(load/3500)*unit(speed/7);return {gain:energy*(1-.45*unit(wetness))*.075,hz:900+1600*unit(Math.abs(angle)/.5)+400*unit(speed/40)};}
export function reflectionImpulse(rate:number){const n=Math.round(rate*.85),l=new Float32Array(n),r=new Float32Array(n);let seed=173;for(let i=0;i<n;i++){const t=i/rate;seed=(Math.imul(seed,1664525)+1013904223)|0;l[i]=seed/2147483648*Math.exp(-t*8)*.018;seed=(Math.imul(seed,1664525)+1013904223)|0;r[i]=seed/2147483648*Math.exp(-t*8)*.018;}for(const [ms,g] of [[17,.42],[31,.31],[53,.23],[85,.18],[127,.12]]){l[Math.round(rate*ms/1000)]+=g;r[Math.round(rate*(ms+5)/1000)]+=g*.85;}return [l,r] as const;}

 // External environment only. RT60 and reflection gains are provisional.
export type AcousticZone='open'|'wall'|'overpass'|'urban'|'tunnel';
export const acousticZones={
 open:{rt60:.15,wet:0,hz:9000},
 wall:{rt60:.45,wet:.12,hz:6500},
 overpass:{rt60:.7,wet:.19,hz:5500},
 urban:{rt60:1.1,wet:.25,hz:4800},
 tunnel:{rt60:2.8,wet:.75,hz:5200}
} as const;
export function environmentImpulse(rate:number,zone:AcousticZone){
 const {rt60}=acousticZones[zone],n=Math.ceil(rate*rt60);
 const l=new Float32Array(n),r=new Float32Array(n);
 let seed=173;
 for(let i=0;i<n;i++){
  const t=i/rate,env=Math.exp(-Math.log(1000)*t/rt60)*Math.min(1,t/.025);
  seed=(Math.imul(seed,1664525)+1013904223)|0;l[i]=seed/2147483648*env*.018;
  seed=(Math.imul(seed,1664525)+1013904223)|0;r[i]=seed/2147483648*env*.018;
 }
 const taps=zone==='tunnel'?[[12,.48],[26,.36],[47,.31],[76,.26],[112,.22],[165,.19],[235,.15],[330,.11],[470,.07]]:[[17,.42],[31,.31],[53,.23],[85,.18],[127,.12]];
 for(const [ms,g] of taps){
  const a=Math.round(rate*ms/1000),b=Math.round(rate*(ms+5)/1000);
  if(a<n)l[a]+=g;if(b<n)r[b]+=g*.85;
 }
 return [l,r] as const;
}
