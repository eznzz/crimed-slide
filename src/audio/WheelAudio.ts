import {worldMix} from './WorldMix';
import type {VehiclePhysics} from '../physics/VehiclePhysics';
import type {SurfaceSample} from '../physics/SurfaceModel';
const unit=(x:number)=>Number.isFinite(x)?Math.max(0,Math.min(1,x)):0;
export function contactAudio(speed:number,slip:number,angle:number,load:number,roughness:number,wetness:number,active:boolean){
 const v=Number.isFinite(speed)?Math.max(0,speed):0,l=unit(load/3500),r=unit(roughness),w=unit(wetness);
 const slipAmount=Math.max(Number.isFinite(slip)?Math.abs(slip):0,Number.isFinite(angle)?Math.abs(angle)*.65:0);
 return {road:active?Math.pow(unit(v/110),.75)*(.35+.65*r):0,skid:active?unit((slipAmount-.10)/.38)*unit(v/9)*Math.sqrt(l)*(1-.22*w):0,roadHz:180+unit(v/140)*1100+400*w,skidHz:850+900*unit(slipAmount/.7)+300*unit(v/100)};
}
type WheelVoice={road:GainNode;skid:GainNode;roadFilter:BiquadFilterNode;skidFilter:BiquadFilterNode;bands:BiquadFilterNode[]};
export class WheelAudio{
 private voices:WheelVoice[]=[];
 constructor(private ctx:AudioContext,destination:AudioNode,base:string){
 for(let i=0;i<4;i++){
 const c=ctx,road=c.createGain(),skid=c.createGain(),pan=c.createStereoPanner(),roadFilter=c.createBiquadFilter(),skidFilter=c.createBiquadFilter(),noise=c.createBufferSource();
 road.gain.value=skid.gain.value=0;pan.pan.value=i%2===0?-.35:.35;road.connect(destination);skid.connect(pan);pan.connect(destination);
 const b=c.createBuffer(1,c.sampleRate*5,c.sampleRate),x=b.getChannelData(0);let seed=98765+i*173;for(let j=0;j<x.length;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;x[j]=seed/2147483648-1;}
 noise.buffer=b;noise.loop=true;roadFilter.type='lowpass';roadFilter.Q.value=.5;skidFilter.type='bandpass';skidFilter.Q.value=.65;noise.connect(roadFilter).connect(road);const bands=[700,1100,1700,2600,3900,5600].map((hz,j)=>{const f=c.createBiquadFilter();f.type='peaking';f.frequency.value=hz;f.Q.value=1.2;f.gain.value=[-4,2,5,3,-2,-6][j];return f;});noise.connect(skidFilter);let tail:AudioNode=skidFilter;for(const f of bands){tail.connect(f);tail=f;}tail.connect(skid);
 noise.start();this.voices.push({road,skid,roadFilter,skidFilter,bands});
 }
 void this.calibrate(base+'audio/tires/Screechingtires.wav');
 }
 private async calibrate(url:string){try{const r=await fetch(url);if(!r.ok)throw Error(String(r.status));const b=await this.ctx.decodeAudioData(await r.arrayBuffer());const x=b.getChannelData(0),freqs=[700,1100,1700,2600,3900,5600],energies=freqs.map(hz=>{let e=0,lo=0,hi=0;const a=1-Math.exp(-2*Math.PI*hz*.7/b.sampleRate),z=1-Math.exp(-2*Math.PI*hz*1.4/b.sampleRate);for(let i=0;i<x.length;i++){lo+=a*(x[i]-lo);hi+=z*(x[i]-hi);e+=(hi-lo)**2;}return e/Math.max(1,x.length);});const peak=Math.max(1e-12,...energies);for(const v of this.voices)v.bands.forEach((f,i)=>f.gain.setTargetAtTime(Math.max(-12,10*Math.log10(Math.max(1e-12,energies[i])/peak))+4,this.ctx.currentTime,.3));}catch(e){console.warn('Tire spectral reference unavailable',e);}}
 update(p:VehiclePhysics,surface:SurfaceSample,active:boolean){
 const t=this.ctx.currentTime;
 const wheels=[p.wheels.FL,p.wheels.FR,p.wheels.RL,p.wheels.RR];
 for(let i=0;i<4;i++){const w=wheels[i],v=this.voices[i],a=contactAudio(p.telemetry.speedKmh,w.slip,w.slipAngle,w.load,surface.roughness,surface.wetness,active);
 v.road.gain.setTargetAtTime(worldMix.road*a.road/4,t,.12);v.skid.gain.setTargetAtTime(worldMix.tires*a.skid/4,t,.055);v.roadFilter.frequency.setTargetAtTime(a.roadHz,t,.12);v.skidFilter.frequency.setTargetAtTime(a.skidHz,t,.07);}
 }
}
