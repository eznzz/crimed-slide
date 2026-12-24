import {environmentImpulse,acousticZones} from './SpatialAudio';
import type {VehiclePhysics} from '../physics/VehiclePhysics';
import type {SurfaceSample} from '../physics/SurfaceModel';
import {selectCar,type CarProfile} from '../vehicle/CarCatalog';
type Layer={file:string;rpm:number;start?:number;end?:number;load?:'on'|'off'|'idle';channel?:'engine'|'exhaust'};
type Voice={spec:Layer;source:AudioBufferSourceNode;gain:GainNode};
const unit=(v:number)=>Math.max(0,Math.min(1,v));
export class DrivingAudio {
 constructor(private profile:CarProfile=selectCar(null)){}
 muted=false;onBackfire?:()=>void;
 private ctx?:AudioContext;private master?:GainNode;private bus?:GainNode;private meter?:AnalyserNode;private samples?:Float32Array<ArrayBuffer>;private voices:Voice[]=[];private sends:GainNode[]=[];
 unlock(){
 if(this.ctx){void this.ctx.resume().catch(console.warn);return;}
 const c=this.ctx=new AudioContext(),master=this.master=c.createGain(),bus=this.bus=c.createGain();
 master.gain.value=this.muted?0:.85;bus.gain.value=0;bus.connect(master);master.connect(c.destination);
 const meter=this.meter=c.createAnalyser();meter.fftSize=4096;this.samples=new Float32Array(meter.fftSize);master.connect(meter);
 for(const zone of ['tunnel','wall','overpass'] as const){const send=c.createGain(),conv=c.createConvolver(),lp=c.createBiquadFilter(),ir=environmentImpulse(c.sampleRate,zone),b=c.createBuffer(2,ir[0].length,c.sampleRate);b.getChannelData(0).set(ir[0]);b.getChannelData(1).set(ir[1]);conv.buffer=b;conv.normalize=false;lp.type='lowpass';lp.frequency.value=acousticZones[zone].hz;send.gain.value=0;bus.connect(send).connect(conv).connect(lp).connect(master);this.sends.push(send);}
 void c.resume().catch(console.warn);void this.load().catch(e=>console.warn('Recorded engine bank unavailable',this.profile.id,e));
 }
 private async load(){
 const c=this.ctx!,bus=this.bus!;
 const banks:Record<string,string>={'240sx':'str6sr20/player','stock-s13':'str6sr20/player','stock-s15':'str6sr20/player','180sx':'k20a/player','s15':'rb26dett/player','r34':'rb26dett/player','stock-r34':'rb26dett/player'};
 const bank=banks[this.profile.id];if(!bank)return;
 const base=import.meta.env.BASE_URL+'audio/engines/source/'+bank+'/';
 const response=await fetch(base+'engine-audio.json');if(!response.ok)throw Error('Missing bank manifest');
 const manifest=await response.json() as {layers:Layer[]};
 if(!Array.isArray(manifest.layers)||!manifest.layers.length)throw Error('Empty bank');
 const cache=new Map<string,Promise<AudioBuffer>>();
 const decoded=await Promise.all(manifest.layers.map(async spec=>{if(!/^[-\w]+\.wav$/.test(spec.file)||!Number.isFinite(spec.rpm)||spec.rpm<=0)throw Error('Invalid layer');let pending=cache.get(spec.file);if(!pending){pending=fetch(base+spec.file).then(r=>{if(!r.ok)throw Error(spec.file);return r.arrayBuffer();}).then(b=>c.decodeAudioData(b));cache.set(spec.file,pending);}return {spec,buffer:await pending};}));
 for(const {spec,buffer} of decoded){const start=spec.start??0,end=spec.end??buffer.duration;if(start<0||end>buffer.duration+.001||end-start<.05)throw Error('Invalid loop range');}
 this.voices=decoded.map(({spec,buffer})=>{const source=c.createBufferSource(),gain=c.createGain();source.buffer=buffer;source.loop=true;source.loopStart=spec.start??0;source.loopEnd=Math.min(buffer.duration,spec.end??buffer.duration);gain.gain.value=0;source.connect(gain).connect(bus);source.start(c.currentTime,source.loopStart);return {spec,source,gain};});
 }
 toggle(){this.muted=!this.muted;if(this.ctx&&this.master)this.master.gain.setTargetAtTime(this.muted?0:.85,this.ctx.currentTime,.035);}
 impact(_speed:number){}
 updateSpatial(_camera:unknown,_car:unknown){}
 readOutputLevel(){if(!this.meter||!this.samples)return null;this.meter.getFloatTimeDomainData(this.samples);let e=0,p=0;for(const x of this.samples){e+=x*x;p=Math.max(p,Math.abs(x));}const db=(x:number)=>20*Math.log10(Math.max(1e-8,x));return {rmsDbFS:db(Math.sqrt(e/this.samples.length)),peakDbFS:db(p),compressionDb:0,windowMs:1000*this.samples.length/this.ctx!.sampleRate};}
 update(p:VehiclePhysics,throttle:number,_surface:SurfaceSample,active:boolean,_mode=1,tunnel:boolean|number=false,wall=0,overpass=0){
 const c=this.ctx;if(!c)return;const t=c.currentTime,rpm=Math.max(1,p.drivetrain.rpm),load=unit(throttle);
 this.bus?.gain.setTargetAtTime(active?1:0,t,.05);
 const hasIdle=this.voices.some(v=>v.spec.load==='idle');const running=hasIdle?unit((rpm-950)/850):1;
 for(const channel of ['engine','exhaust','shared'] as const)for(const kind of ['on','off','idle','shared'] as const){const group=this.voices.filter(v=>(v.spec.channel??'shared')===channel&&(v.spec.load??'shared')===kind).sort((a,b)=>a.spec.rpm-b.spec.rpm);if(!group.length)continue;
 const hasBoth=this.voices.some(v=>v.spec.load==='on')&&this.voices.some(v=>v.spec.load==='off');
 const level=kind==='idle'?Math.sqrt(1-running):Math.sqrt(running)*(kind==='shared'?(.45+.55*load):hasBoth?(kind==='on'?Math.sin(load*Math.PI/2):Math.cos(load*Math.PI/2)):1);
 const channelGain=channel==='engine'?.42:channel==='exhaust'?.55:.65;
 let hi=group.findIndex(v=>v.spec.rpm>=rpm);if(hi<0)hi=group.length-1;const lo=rpm>=group[hi].spec.rpm?hi:Math.max(0,hi-1);const x=lo===hi?0:unit(Math.log(rpm/group[lo].spec.rpm)/Math.log(group[hi].spec.rpm/group[lo].spec.rpm));
 group.forEach((v,i)=>{const w=lo===hi?(i===lo?1:0):i===lo?Math.cos(x*Math.PI/2):i===hi?Math.sin(x*Math.PI/2):0;v.source.playbackRate.setTargetAtTime(Math.max(.4,Math.min(2.5,rpm/v.spec.rpm)),t,.025);v.gain.gain.setTargetAtTime(w*level*channelGain,t,.035);});
 }
 const z=unit(Number(tunnel));[z,unit(wall)*(1-z)*acousticZones.wall.wet,unit(overpass)*(1-z)*acousticZones.overpass.wet].forEach((v,i)=>this.sends[i]?.gain.setTargetAtTime(active?v:0,t,.12));
 }
}
