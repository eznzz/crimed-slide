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
type Voice={gain:GainNode;pan:StereoPannerNode;source?:AudioBufferSourceNode;until:number};
export class DrivingLayers{
 private ambience:GainNode;private skid:GainNode;private passing?:AudioBuffer;private voices:Voice[]=[];private previous=new Map<number,number>();
 constructor(private ctx:AudioContext,private destination:AudioNode,base:string){
 this.ambience=ctx.createGain();this.skid=ctx.createGain();for(const g of [this.ambience,this.skid]){g.gain.value=0;g.connect(destination);}
 void this.loop(base+'audio/environment/nightstreet.mp3',this.ambience);
 void this.loop(base+'audio/tires/Screechingtires.wav',this.skid);
 void this.load(base+'audio/traffic/passing.ogg').then(b=>{this.passing=b;});
 for(let i=0;i<4;i++){const gain=ctx.createGain(),pan=ctx.createStereoPanner();gain.gain.value=0;gain.connect(pan).connect(destination);this.voices.push({gain,pan,until:0});}
 }
 private async load(url:string){try{const r=await fetch(url);if(!r.ok)throw Error(String(r.status));return await this.ctx.decodeAudioData(await r.arrayBuffer());}catch(e){console.warn('Audio recording unavailable',url,e);return undefined;}}
 private async loop(url:string,gain:GainNode){const b=await this.load(url);if(!b)return;const s=this.ctx.createBufferSource();s.buffer=b;s.loop=true;s.connect(gain);s.start();}
 update(p:VehiclePhysics,surface:SurfaceSample,active:boolean){const t=this.ctx.currentTime;this.ambience.gain.setTargetAtTime(active?worldMix.environment:0,t,.3);this.skid.gain.setTargetAtTime(worldMix.tires*drivingLayersTelemetry(p,surface,active).skid,t,.055);}
 traffic(visit:((fn:(x:number,z:number,yaw:number,width:number,length:number)=>void)=>void)|undefined,listener:Vector3,right:Vector3){
 const t=this.ctx.currentTime;const next=new Map<number,number>();let i=0;
 if(!visit){this.previous.clear();for(const v of this.voices)v.gain.gain.setTargetAtTime(0,t,.05);return;}
 visit((x,z)=>{const id=i++,dx=x-listener.x,dz=z-listener.z,d=Math.hypot(dx,dz),prev=this.previous.get(id);next.set(id,d);
 if(!this.passing||prev===undefined||prev<35||d>=35||prev-d>15)return;
 const v=this.voices.find(v=>v.until<=t);if(!v)return;const s=this.ctx.createBufferSource();s.buffer=this.passing;s.connect(v.gain);v.gain.gain.setTargetAtTime(worldMix.traffic,t,.08);v.pan.pan.setTargetAtTime(Math.max(-1,Math.min(1,(dx*right.x+dz*right.z)/Math.max(1,d))),t,.08);v.until=t+s.buffer.duration;v.source=s;s.onended=()=>{s.disconnect();if(v.source===s)v.source=undefined;};s.start();
 });this.previous=next;
 }
}
