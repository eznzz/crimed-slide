const unit=(x:number)=>Math.max(0,Math.min(1,x));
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
 tunnel:{rt60:4.2,wet:2.6,hz:6800}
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
 for(const [ms,g] of [[17,.42],[31,.31],[53,.23],[85,.18],[127,.12]]){
  const a=Math.round(rate*ms/1000),b=Math.round(rate*(ms+5)/1000);
  if(a<n)l[a]+=g;if(b<n)r[b]+=g*.85;
 }
 return [l,r] as const;
}

export function tunnelImpulse(rate:number,zone:AcousticZone='tunnel'){
 const {rt60}=acousticZones[zone],n=Math.ceil(rate*rt60);
 const diffuseScale=(zone==='tunnel'?.026:.018)*Math.sqrt(48000/rate);
 const l=new Float32Array(n),r=new Float32Array(n);
 if(zone==='open')return [l,r] as const;
 let seed=173;
 for(let i=0;i<n;i++){
  const t=i/rate,env=Math.exp(-Math.log(1000)*t/rt60)*Math.min(1,t/.025);
  seed=(Math.imul(seed,1664525)+1013904223)|0;l[i]=seed/2147483648*env*diffuseScale;
  seed=(Math.imul(seed,1664525)+1013904223)|0;r[i]=seed/2147483648*env*diffuseScale;
 }
 const taps:Record<Exclude<AcousticZone,'open'>,number[][]>={
 tunnel:[[8,.32],[19,.28],[34,.25],[57,.24],[91,.23],[142,.22],[215,.20],[330,.17],[470,.14],[650,.11],[880,.085],[1150,.06],[1500,.04],[1850,.025]],
 wall:[[11,.48],[28,.18],[61,.08]],
 overpass:[[7,.38],[16,.32],[38,.18],[76,.10]],
 urban:[[15,.35],[37,.29],[69,.21],[113,.14],[185,.08]]
 };
 const reflections=taps[zone];
 for(const [ms,g] of reflections){
  const a=Math.round(rate*ms/1000),b=Math.round(rate*(ms+5)/1000);
  if(a<n)l[a]+=g;if(b<n)r[b]+=g*.85;
 }
 // Fixed per-channel impulse energy prevents sample-rate-dependent wet loudness.
 for(const channel of [l,r]){let energy=0;for(const x of channel)energy+=x*x;const scale=.8/Math.sqrt(Math.max(energy,1e-12));for(let i=0;i<n;i++)channel[i]*=scale;}
 return [l,r] as const;
}


// Approximate SR20 front-engine layout; local +Z is rear. Distances in metres.
export function sourceLayout(length:number){return [{x:0,y:.25,z:-length*.30,direction:0},{x:-.30,y:.15,z:-length*.29,direction:0},{x:.32,y:-.12,z:-length*.22,direction:0},{x:-.45,y:-.25,z:length*.47,direction:1},{x:.23,y:.38,z:-length*.30,direction:0},{x:.42,y:.30,z:-length*.36,direction:-1},{x:0,y:-.12,z:0,direction:0}];}
export function sourceTransfer(right:number,distance:number,facing:number,directional:boolean){const d=Math.max(.35,distance),pan=Math.max(-.85,Math.min(.85,right/d)),directivity=directional?.65+.35*Math.max(0,Math.min(1,facing)):1;return {pan,gain:Math.min(1,3.5/d)*directivity,hz:Math.max(3000,12000/(1+.055*d))};}

// Image-source approximation over a locally flat road, relative to direct path.
export function groundReflection(direct:number,sourceHeight:number,listenerHeight:number){const d=Math.max(.35,direct),reflected=Math.sqrt(d*d+4*sourceHeight*listenerHeight);return {delay:Math.min(.045,(reflected-d)/343),gain:.10*d/reflected};}
