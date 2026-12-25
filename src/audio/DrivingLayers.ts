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
type Voice={gain:GainNode;pan:StereoPannerNode;source?:AudioBufferSourceNode;id?:number;cursor?:number;rate?:number;last?:number;passed?:boolean;};
export class DrivingLayers{
 private ambience:GainNode;private skid:GainNode;private passing?:AudioBuffer;private voices:Voice[]=[];private tracks=new Map<number,{x:number;z:number;t:number;played:boolean}>();private peakTime=0;
 constructor(private ctx:AudioContext,private destination:AudioNode,base:string){
 this.ambience=ctx.createGain();this.skid=ctx.createGain();for(const g of [this.ambience,this.skid]){g.gain.value=0;g.connect(destination);}
 void this.loop(base+'audio/environment/nightstreet.mp3',this.ambience);
 void this.loop(base+'audio/tires/Screechingtires.wav',this.skid);
 void this.load(base+'audio/traffic/car-passing-by.wav').then(b=>{if(b){this.passing=b;this.peakTime=this.findPeak(b);}});
 for(let i=0;i<4;i++){const gain=ctx.createGain(),pan=ctx.createStereoPanner();gain.gain.value=0;gain.connect(pan).connect(destination);this.voices.push({gain,pan});}
 }
 private async load(url:string){try{const r=await fetch(url);if(!r.ok)throw Error(String(r.status));return await this.ctx.decodeAudioData(await r.arrayBuffer());}catch(e){console.warn('Audio recording unavailable',url,e);return undefined;}}
 private async loop(url:string,gain:GainNode){const b=await this.load(url);if(!b)return;const s=this.ctx.createBufferSource();s.buffer=b;s.loop=true;s.connect(gain);s.start();}
 update(p:VehiclePhysics,surface:SurfaceSample,active:boolean){const t=this.ctx.currentTime;this.ambience.gain.setTargetAtTime(active?worldMix.environment:0,t,.3);this.skid.gain.setTargetAtTime(worldMix.tires*drivingLayersTelemetry(p,surface,active).skid,t,.055);}
 private findPeak(b:AudioBuffer){
 const w=Math.max(1,Math.floor(b.sampleRate*.1));let peak=-1,at=b.duration/2;
 for(let i=0;i+w<=b.length;i+=w){let e=0;for(let ch=0;ch<b.numberOfChannels;ch++){const x=b.getChannelData(ch);for(let j=i;j<i+w;j++)e+=x[j]*x[j];}if(e>peak){peak=e;at=(i+w/2)/b.sampleRate;}}
 return Math.max(b.duration*.15,Math.min(b.duration*.85,at));
 }
 traffic(visit:TrafficVisitor|undefined,listener:Vector3,right:Vector3){
 const t=this.ctx.currentTime,next=new Map<number,{x:number;z:number;t:number;played:boolean}>(),near:{id:number;d:number;pan:number;eta:number;exit:number;played:boolean}[]=[];
 visit?.((id,x,z)=>{const dx=x-listener.x,dz=z-listener.z,d=Math.hypot(dx,dz),prev=this.tracks.get(id),dt=prev?t-prev.t:0;
 const valid=!!prev&&dt>.001&&dt<.5&&Math.hypot(dx-prev.x,dz-prev.z)<Math.max(8,dt*120);
 const played=valid&&d<45?prev!.played:false;next.set(id,{x:dx,z:dz,t,played});
 if(d>=45||!valid)return;const vx=(dx-prev!.x)/dt,vz=(dz-prev!.z)/dt,v2=vx*vx+vz*vz;if(v2<1)return;
 const eta=-(dx*vx+dz*vz)/v2,closest2=Math.max(0,d*d-eta*eta*v2),exit=eta+Math.sqrt(Math.max(0,45*45-closest2)/v2);
 near.push({id,d,pan:Math.max(-1,Math.min(1,(dx*right.x+dz*right.z)/Math.max(1,d))),eta,exit,played});});
 this.tracks=next;
 for(const v of this.voices){if(v.id===undefined)continue;const a=near.find(a=>a.id===v.id);if(!a){v.gain.gain.setTargetAtTime(0,t,.045);if(v.source){const old=v.source;old.stop(t+.18);}v.id=undefined;continue;}
 v.gain.gain.setTargetAtTime(trafficGain(a.d),t,.045);v.pan.pan.setTargetAtTime(a.pan,t,.045);
 if(v.source&&this.passing){v.cursor=Math.min(this.passing.duration,(v.cursor??0)+Math.max(0,t-(v.last??t))*(v.rate??1));v.last=t;if(a.eta<=0)v.passed=true;
 const target=v.passed?this.passing.duration:this.peakTime,remaining=v.passed?a.exit:a.eta;
 const rate=Math.max(.15,Math.min(4,(target-v.cursor)/Math.max(.05,remaining)));v.rate=rate;v.source.playbackRate.setValueAtTime(rate,t);}
 }
 if(!this.passing)return;
 for(const a of near.sort((a,b)=>a.d-b.d)){if(a.played||a.eta<=0||this.voices.some(v=>v.id===a.id))continue;const v=this.voices.find(v=>v.id===undefined&&!v.source);if(!v)break;
 const source=this.ctx.createBufferSource();source.buffer=this.passing;source.loop=false;source.connect(v.gain);const rate=Math.max(.15,Math.min(4,this.peakTime/Math.max(.05,a.eta)));source.playbackRate.value=rate;v.id=a.id;v.source=source;v.cursor=0;v.rate=rate;v.last=t;v.passed=false;next.get(a.id)!.played=true;
 v.gain.gain.setTargetAtTime(trafficGain(a.d),t,.045);v.pan.pan.setTargetAtTime(a.pan,t,.045);source.onended=()=>{source.disconnect();if(v.source===source){v.source=undefined;v.id=undefined;v.gain.gain.setTargetAtTime(0,this.ctx.currentTime,.045);}};source.start();}
 }
}
