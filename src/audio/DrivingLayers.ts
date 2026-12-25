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
type Voice={gain:GainNode;pan:StereoPannerNode;source?:AudioBufferSourceNode;id?:number;};
export class DrivingLayers{
 private ambience:GainNode;private skid:GainNode;private passing?:AudioBuffer;private voices:Voice[]=[];
 constructor(private ctx:AudioContext,private destination:AudioNode,base:string){
 this.ambience=ctx.createGain();this.skid=ctx.createGain();for(const g of [this.ambience,this.skid]){g.gain.value=0;g.connect(destination);}
 void this.loop(base+'audio/environment/nightstreet.mp3',this.ambience);
 void this.loop(base+'audio/tires/Screechingtires.wav',this.skid);
 void this.load(base+'audio/traffic/car-passing-by.wav').then(b=>{if(b)this.passing=this.prepareTrafficLoop(b);});
 for(let i=0;i<4;i++){const gain=ctx.createGain(),pan=ctx.createStereoPanner();gain.gain.value=0;gain.connect(pan).connect(destination);this.voices.push({gain,pan});}
 }
 private async load(url:string){try{const r=await fetch(url);if(!r.ok)throw Error(String(r.status));return await this.ctx.decodeAudioData(await r.arrayBuffer());}catch(e){console.warn('Audio recording unavailable',url,e);return undefined;}}
 private async loop(url:string,gain:GainNode){const b=await this.load(url);if(!b)return;const s=this.ctx.createBufferSource();s.buffer=b;s.loop=true;s.connect(gain);s.start();}
 update(p:VehiclePhysics,surface:SurfaceSample,active:boolean){const t=this.ctx.currentTime;this.ambience.gain.setTargetAtTime(active?worldMix.environment:0,t,.3);this.skid.gain.setTargetAtTime(worldMix.tires*drivingLayersTelemetry(p,surface,active).skid,t,.055);}
 private prepareTrafficLoop(b:AudioBuffer){
 // Provisional sustained segment around the strongest 100 ms RMS window.
 const rate=b.sampleRate,n=b.length,window=Math.max(1,Math.floor(rate*.1));let best=0,peak=-1;
 for(let i=0;i+window<=n;i+=window){let e=0;for(let ch=0;ch<b.numberOfChannels;ch++){const x=b.getChannelData(ch);for(let j=i;j<i+window;j++)e+=x[j]*x[j];}if(e>peak){peak=e;best=i+window/2;}}
 const len=Math.min(n,Math.floor(rate*.65)),start=Math.max(0,Math.min(n-len,Math.floor(best-len/2))),fade=Math.min(Math.floor(rate*.06),Math.floor(len/4)),out=this.ctx.createBuffer(1,len-fade,rate),y=out.getChannelData(0);
 for(let ch=0;ch<b.numberOfChannels;ch++){const x=b.getChannelData(ch);for(let j=0;j<y.length;j++){const a=j<fade?j/Math.max(1,fade):1;y[j]+=(x[start+j]*a+(j<fade?x[start+y.length+j]*(1-a):0))/b.numberOfChannels;}}
 return out;
 }
 traffic(visit:TrafficVisitor|undefined,listener:Vector3,right:Vector3){
 const t=this.ctx.currentTime,near:{id:number;d:number;pan:number}[]=[];
 visit?.((id,x,z)=>{const dx=x-listener.x,dz=z-listener.z,d=Math.hypot(dx,dz);if(d<45)near.push({id,d,pan:Math.max(-1,Math.min(1,(dx*right.x+dz*right.z)/Math.max(1,d)))});});
 near.sort((a,b)=>a.d-b.d);const selected=near.slice(0,this.voices.length);
 for(const v of this.voices){if(v.id!==undefined&&!selected.some(a=>a.id===v.id)){v.gain.gain.setTargetAtTime(0,t,.045);const old=v.source;v.source=undefined;v.id=undefined;if(old){old.stop(t+.18);old.onended=()=>old.disconnect();}}}
 if(!this.passing)return;
 for(const a of selected){let v=this.voices.find(v=>v.id===a.id);if(!v){v=this.voices.find(v=>v.id===undefined);if(!v)continue;const source=this.ctx.createBufferSource();source.buffer=this.passing;source.loop=true;source.connect(v.gain);v.id=a.id;v.source=source;source.start();}v.gain.gain.setTargetAtTime(trafficGain(a.d),t,.045);v.pan.pan.setTargetAtTime(a.pan,t,.045);}
 }
}
