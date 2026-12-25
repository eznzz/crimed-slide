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
export type TrafficVisitor=(fn:(id:number,x:number,z:number,speed:number,model:string)=>void)=>void;
type Voice={gain:GainNode;pan:PannerNode;motor:OscillatorNode;harmonic:OscillatorNode;noise:AudioBufferSourceNode;filter:BiquadFilterNode;id?:number};
export class DrivingLayers{
 private ambience:GainNode;private skid:GainNode;private voices:Voice[]=[];
 constructor(private ctx:AudioContext,private destination:AudioNode,base:string){
 this.ambience=ctx.createGain();this.skid=ctx.createGain();for(const g of [this.ambience,this.skid]){g.gain.value=0;g.connect(destination);}
 void this.loop(base+'audio/environment/nightstreet.mp3',this.ambience);
 void this.loop(base+'audio/tires/Screechingtires.wav',this.skid);
 for(let i=0;i<4;i++)this.voices.push(this.makeVoice(i));
 }
 private async load(url:string){try{const r=await fetch(url);if(!r.ok)throw Error(String(r.status));return await this.ctx.decodeAudioData(await r.arrayBuffer());}catch(e){console.warn('Audio recording unavailable',url,e);return undefined;}}
 private async loop(url:string,gain:GainNode){const b=await this.load(url);if(!b)return;const s=this.ctx.createBufferSource();s.buffer=b;s.loop=true;s.connect(gain);s.start();}
 update(p:VehiclePhysics,surface:SurfaceSample,active:boolean){const t=this.ctx.currentTime;this.ambience.gain.setTargetAtTime(worldMix.environment,t,.3);this.skid.gain.setTargetAtTime(worldMix.tires*drivingLayersTelemetry(p,surface,active).skid,t,.055);}
 private makeVoice(i:number):Voice{
 const c=this.ctx,gain=c.createGain(),pan=c.createPanner(),motor=c.createOscillator(),harmonic=c.createOscillator(),noise=c.createBufferSource(),filter=c.createBiquadFilter();
 gain.gain.value=0;pan.panningModel='HRTF';pan.distanceModel='inverse';pan.refDistance=4;pan.rolloffFactor=1;pan.maxDistance=60;gain.connect(pan).connect(this.destination);
 motor.type='sine';harmonic.type='sine';motor.frequency.value=85+i*4;harmonic.frequency.value=170+i*8;
 const mg=c.createGain(),hg=c.createGain(),ng=c.createGain();mg.gain.value=.32;hg.gain.value=.08;ng.gain.value=.28;
 motor.connect(mg).connect(gain);harmonic.connect(hg).connect(gain);
 const b=c.createBuffer(1,c.sampleRate*4,c.sampleRate),x=b.getChannelData(0);let seed=12345+i*719;for(let j=0;j<x.length;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;x[j]=seed/2147483648-1;}
 noise.buffer=b;noise.loop=true;filter.type='lowpass';filter.frequency.value=1400;filter.Q.value=.5;noise.connect(filter).connect(ng).connect(gain);motor.start();harmonic.start();noise.start();return {gain,pan,motor,harmonic,noise,filter};
 }
 traffic(visit:TrafficVisitor|undefined,listener:Vector3,right:Vector3){
 const t=this.ctx.currentTime,near:{id:number;d:number;x:number;z:number;speed:number;model:string}[]=[];
 visit?.((id,x,z,speed,model)=>{const dx=x-listener.x,dz=z-listener.z,d=Math.hypot(dx,dz);if(d<60)near.push({id,d,x:dx*right.x+dz*right.z,z:dx*(-right.z)+dz*right.x,speed,model});});
 near.sort((a,b)=>a.d-b.d);const selected=near.slice(0,this.voices.length);
 for(const v of this.voices)if(v.id!==undefined&&!selected.some(a=>a.id===v.id)){v.gain.gain.setTargetAtTime(0,t,.08);v.id=undefined;}
 for(const a of selected){let v=this.voices.find(v=>v.id===a.id);if(!v){v=this.voices.find(v=>v.id===undefined);if(!v)continue;v.id=a.id;}
 const truck=a.model==='npr'||a.model==='townace',f=(truck?48:72)+Math.max(0,Math.min(45,a.speed))*(truck?1.1:1.6);
 v.motor.frequency.setTargetAtTime(f,t,.2);v.harmonic.frequency.setTargetAtTime(f*2,t,.2);v.filter.frequency.setTargetAtTime(500+Math.min(45,Math.max(0,a.speed))*25,t,.2);
 v.pan.positionX.setTargetAtTime(a.x,t,.04);v.pan.positionY.setTargetAtTime(0,t,.04);v.pan.positionZ.setTargetAtTime(a.z,t,.04);
 v.gain.gain.setTargetAtTime(worldMix.traffic*clamp01((60-a.d)/15),t,.08);}
 }
}
