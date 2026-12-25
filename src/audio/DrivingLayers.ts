import {targetAudio} from './AudioParamCache';
import {loadAudio} from './AudioCache';
import {WheelAudio} from './WheelAudio';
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
type Candidate={id:number;d2:number;x:number;z:number;speed:number;model:string};
export function trafficUpdateInterval(distanceSquared:number){return distanceSquared<625?1/30:distanceSquared<2025?1/15:1/10;}
type Voice={nextUpdate:number;interval:number;gain:GainNode;pan:PannerNode;motor:OscillatorNode;harmonic:OscillatorNode;noise:AudioBufferSourceNode;filter:BiquadFilterNode;id?:number};
export class DrivingLayers{
 readonly ready:Promise<void>;
 private ambience:GainNode;private wheelAudio:WheelAudio;private voices:Voice[]=[];private nearest:Candidate[]=Array.from({length:4},()=>({id:0,d2:Infinity,x:0,z:0,speed:0,model:''}));private count=0;
 constructor(private ctx:AudioContext,private destination:AudioNode,base:string){
 this.ambience=ctx.createGain();this.ambience.gain.value=worldMix.environment;this.ambience.connect(destination);this.wheelAudio=new WheelAudio(ctx,destination,base);
 this.ready=Promise.all([this.loop(base+'audio/environment/nightstreet.mp3',this.ambience),this.wheelAudio.ready]).then(()=>{});
 for(let i=0;i<4;i++)this.voices.push(this.makeVoice(i));
 }

 diagnostics(){const lod=[0,0,0];for(let i=0;i<this.count;i++){const d=this.nearest[i].d2;lod[d<625?0:d<2025?1:2]++;}return {npcAssigned:this.count,lod,wheel:this.wheelAudio.diagnostics()};}
 private async loop(url:string,gain:GainNode){const b=await loadAudio(this.ctx,url);if(!b)return;const s=this.ctx.createBufferSource();s.buffer=b;s.loop=true;s.connect(gain);s.start();}
 update(p:VehiclePhysics,surface:SurfaceSample,active:boolean){this.wheelAudio.update(p,surface,active);}
 private makeVoice(i:number):Voice{
 const c=this.ctx,gain=c.createGain(),pan=c.createPanner(),motor=c.createOscillator(),harmonic=c.createOscillator(),noise=c.createBufferSource(),filter=c.createBiquadFilter();
 gain.gain.value=0;pan.panningModel='HRTF';pan.distanceModel='inverse';pan.refDistance=4;pan.rolloffFactor=1;pan.maxDistance=60;gain.connect(pan).connect(this.destination);
 motor.type='sine';harmonic.type='sine';motor.frequency.value=85+i*4;harmonic.frequency.value=170+i*8;
 const mg=c.createGain(),hg=c.createGain(),ng=c.createGain();mg.gain.value=.32;hg.gain.value=.08;ng.gain.value=.28;
 motor.connect(mg).connect(gain);harmonic.connect(hg).connect(gain);
 const b=c.createBuffer(1,c.sampleRate*4,c.sampleRate),x=b.getChannelData(0);let seed=12345+i*719;for(let j=0;j<x.length;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;x[j]=seed/2147483648-1;}
 noise.buffer=b;noise.loop=true;filter.type='lowpass';filter.frequency.value=1400;filter.Q.value=.5;noise.connect(filter).connect(ng).connect(gain);motor.start();harmonic.start();noise.start();return {gain,pan,motor,harmonic,noise,filter,nextUpdate:0,interval:0};
 }
 traffic(visit:TrafficVisitor|undefined,listener:Vector3,right:Vector3){
 const t=this.ctx.currentTime,near=this.nearest;this.count=0;
 visit?.((id,x,z,speed,model)=>{const dx=x-listener.x,dz=z-listener.z,d2=dx*dx+dz*dz;if(d2>=3600)return;let i=0;while(i<this.count&&near[i].d2<=d2)i++;if(i>=near.length)return;const slot=near[Math.min(this.count,near.length-1)];for(let j=Math.min(this.count,near.length-1);j>i;j--)near[j]=near[j-1];near[i]=slot;slot.id=id;slot.d2=d2;slot.x=dx*right.x+dz*right.z;slot.z=dx*(-right.z)+dz*right.x;slot.speed=speed;slot.model=model;this.count=Math.min(this.count+1,near.length);});
 for(const v of this.voices){let keep=false;for(let i=0;i<this.count;i++)if(near[i].id===v.id)keep=true;if(v.id!==undefined&&!keep){targetAudio(v.gain.gain,0,t,.08);v.id=undefined;v.nextUpdate=0;v.interval=0;}}
 for(let i=0;i<this.count;i++){const a=near[i];let v=this.voices.find(v=>v.id===a.id);if(!v){v=this.voices.find(v=>v.id===undefined);if(!v)continue;v.id=a.id;v.nextUpdate=0;v.interval=0;}
 const interval=trafficUpdateInterval(a.d2);if(t+1e-6<v.nextUpdate&&interval>=v.interval)continue;v.interval=interval;v.nextUpdate=t+interval;
 const truck=a.model==='npr'||a.model==='townace',f=(truck?48:72)+Math.max(0,Math.min(45,a.speed))*(truck?1.1:1.6);
 targetAudio(v.motor.frequency,f,t,.2);targetAudio(v.harmonic.frequency,f*2,t,.2);targetAudio(v.filter.frequency,500+Math.min(45,Math.max(0,a.speed))*25,t,.2);
 targetAudio(v.pan.positionX,a.x,t,.04);targetAudio(v.pan.positionY,0,t,.04);targetAudio(v.pan.positionZ,a.z,t,.04);
 targetAudio(v.gain.gain,worldMix.traffic*clamp01((60-Math.sqrt(a.d2))/15),t,.08);}
 }
}
