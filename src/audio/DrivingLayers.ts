import {worldMix} from './WorldMix';
import type {VehiclePhysics} from '../physics/VehiclePhysics';
import type {SurfaceSample} from '../physics/SurfaceModel';
import type {Vector3} from 'three';
export const clamp01=(x:number)=>Number.isFinite(x)?Math.max(0,Math.min(1,x)):0;
export function drivingLayersTelemetry(p:VehiclePhysics,surface:SurfaceSample,active:boolean){
 if(!active)return {skid:0};
 const speed=Number.isFinite(p.telemetry.speedKmh)?Math.max(0,p.telemetry.speedKmh):0;
 const slip=Math.max(0,...Object.values(p.wheels).map(w=>Math.max(Number.isFinite(w.slip)?Math.abs(w.slip):0,Number.isFinite(w.slipAngle)?Math.abs(w.slipAngle)*.65:0)));
 return {skid:clamp01((slip-.10)/.38)*clamp01(speed/9)*(1-.22*clamp01(surface.wetness))};
}
export function trafficGain(distance:number){return worldMix.traffic*clamp01(1-distance/45)**2;}
export type TrafficVisitor=(fn:(id:number,x:number,z:number)=>void)=>void;
type Voice={gain:GainNode;pan:StereoPannerNode;motor:OscillatorNode;harmonic:OscillatorNode;noise:AudioBufferSourceNode;filter:BiquadFilterNode;id?:number};
export class DrivingLayers{
 private ambience:GainNode;private skid:GainNode;private voices:Voice[]=[];private tracks=new Map<number,{x:number;z:number;t:number}>();
 constructor(private ctx:AudioContext,private destination:AudioNode,base:string){
 this.ambience=ctx.createGain();this.skid=ctx.createGain();for(const g of [this.ambience,this.skid]){g.gain.value=0;g.connect(destination);}
 void this.loop(base+'audio/environment/nightstreet.mp3',this.ambience);
 void this.loop(base+'audio/tires/Screechingtires.wav',this.skid);
 for(let i=0;i<4;i++)this.voices.push(this.makeVoice(i));
 }
 private async load(url:string){try{const r=await fetch(url);if(!r.ok)throw Error(String(r.status));return await this.ctx.decodeAudioData(await r.arrayBuffer());}catch(e){console.warn('Audio recording unavailable',url,e);return undefined;}}
 private async loop(url:string,gain:GainNode){const b=await this.load(url);if(!b)return;const s=this.ctx.createBufferSource();s.buffer=b;s.loop=true;s.connect(gain);s.start();}
 update(p:VehiclePhysics,surface:SurfaceSample,active:boolean){const t=this.ctx.currentTime;this.ambience.gain.setTargetAtTime(active?worldMix.environment:0,t,.3);this.skid.gain.setTargetAtTime(worldMix.tires*drivingLayersTelemetry(p,surface,active).skid,t,.055);}
 private makeVoice(i:number):Voice{
 const c=this.ctx,gain=c.createGain(),pan=c.createStereoPanner(),motor=c.createOscillator(),harmonic=c.createOscillator(),noise=c.createBufferSource(),filter=c.createBiquadFilter();
 gain.gain.value=0;gain.connect(pan).connect(this.destination);
 motor.type='triangle';harmonic.type='sine';motor.frequency.value=85+i*4;harmonic.frequency.value=170+i*8;
 const mg=c.createGain(),hg=c.createGain(),ng=c.createGain();mg.gain.value=.18;hg.gain.value=.09;ng.gain.value=.55;
 motor.connect(mg).connect(gain);harmonic.connect(hg).connect(gain);
 const b=c.createBuffer(1,c.sampleRate*4,c.sampleRate),x=b.getChannelData(0);let seed=12345+i*719;for(let j=0;j<x.length;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;x[j]=seed/2147483648-1;}
 noise.buffer=b;noise.loop=true;filter.type='lowpass';filter.frequency.value=1400;filter.Q.value=.5;noise.connect(filter).connect(ng).connect(gain);motor.start();harmonic.start();noise.start();return {gain,pan,motor,harmonic,noise,filter};
 }
 traffic(visit:TrafficVisitor|undefined,listener:Vector3,right:Vector3){
 const t=this.ctx.currentTime,next=new Map<number,{x:number;z:number;t:number}>(),near:{id:number;d:number;pan:number;doppler:number}[]=[];
 visit?.((id,x,z)=>{const dx=x-listener.x,dz=z-listener.z,d=Math.hypot(dx,dz),prev=this.tracks.get(id),dt=prev?t-prev.t:0;next.set(id,{x:dx,z:dz,t});
 if(d>=45)return;let radial=0;if(prev&&dt>.001&&dt<.5&&Math.hypot(dx-prev.x,dz-prev.z)<Math.max(8,dt*120))radial=((dx-prev.x)*dx+(dz-prev.z)*dz)/(dt*Math.max(1,d));
 const doppler=343/(343+Math.max(-80,Math.min(80,radial)));near.push({id,d,pan:Math.max(-1,Math.min(1,(dx*right.x+dz*right.z)/Math.max(1,d))),doppler});});
 this.tracks=next;near.sort((a,b)=>a.d-b.d);const selected=near.slice(0,this.voices.length);
 for(const v of this.voices)if(v.id!==undefined&&!selected.some(a=>a.id===v.id)){v.gain.gain.setTargetAtTime(0,t,.045);v.id=undefined;}
 for(const a of selected){let v=this.voices.find(v=>v.id===a.id);if(!v){v=this.voices.find(v=>v.id===undefined);if(!v)continue;v.id=a.id;}
 const f=(85+(a.id%5)*5)*a.doppler;v.motor.frequency.setTargetAtTime(f,t,.06);v.harmonic.frequency.setTargetAtTime(f*2,t,.06);v.noise.playbackRate.setTargetAtTime(a.doppler,t,.06);v.filter.frequency.setTargetAtTime((650+1100*clamp01(1-a.d/45))*a.doppler,t,.08);v.pan.pan.setTargetAtTime(a.pan,t,.045);v.gain.gain.setTargetAtTime(trafficGain(a.d),t,.045);}
 }
}
