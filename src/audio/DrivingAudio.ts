import {RecordedGrains} from './RecordedGrains';
import {Vector3, type Object3D} from 'three';
import {environmentImpulse,acousticZones,directionalRadiation} from './SpatialAudio';
import type {VehiclePhysics} from '../physics/VehiclePhysics';
import type {SurfaceSample} from '../physics/SurfaceModel';
import {selectCar,type CarProfile} from '../vehicle/CarCatalog';
type Layer={file:string;rpm:number;start?:number;end?:number;load?:'on'|'off'|'idle';channel?:'engine'|'exhaust'};
type Voice={spec:Layer;source:AudioBufferSourceNode;gain:GainNode};
const unit=(v:number)=>Math.max(0,Math.min(1,v));
export class DrivingAudio {
 constructor(private profile:CarProfile=selectCar(null)){}
 private get stockSr20(){return this.profile.id==='stock-s13'||this.profile.id==='stock-s15';}
 muted=false;onBackfire?:()=>void;
 private grains?:RecordedGrains;private ctx?:AudioContext;private master?:GainNode;private bus?:GainNode;private dry?:GainNode;private limiter?:DynamicsCompressorNode;private meter?:AnalyserNode;private samples?:Float32Array<ArrayBuffer>;private voices:Voice[]=[];private sends:GainNode[]=[];private dumpBuffers:AudioBuffer[]=[];private previousLoad=0;private previousTime=0;private boost=0;private lastDump=-10;private channels=new Map<string,{gain:GainNode;filter:BiquadFilterNode;pan:StereoPannerNode}>();private sourcePosition=new Vector3();private cameraRight=new Vector3();private cameraForward=new Vector3();private cameraPosition=new Vector3();private carPosition=new Vector3();private rear=new Vector3();
 unlock(){
 if(this.ctx){void this.ctx.resume().catch(console.warn);return;}
 const c=this.ctx=new AudioContext(),master=this.master=c.createGain(),bus=this.bus=c.createGain();
 master.gain.value=this.muted?0:.85;bus.gain.value=0;const limiter=this.limiter=c.createDynamicsCompressor();limiter.threshold.value=-5;limiter.knee.value=3;limiter.ratio.value=12;limiter.attack.value=.003;limiter.release.value=.12;const dry=this.dry=c.createGain();bus.connect(dry).connect(master);master.connect(limiter).connect(c.destination);
 for(const name of ['engine','exhaust']){const gain=c.createGain(),filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=12000;const pan=c.createStereoPanner();gain.connect(filter);if(this.stockSr20){const eq=c.createBiquadFilter();eq.type='peaking';eq.frequency.value=name==='exhaust'?2400:3600;eq.Q.value=.85;eq.gain.value=name==='exhaust'?-7:-3.5;const shelf=c.createBiquadFilter();shelf.type='highshelf';shelf.frequency.value=name==='exhaust'?4200:6500;shelf.gain.value=name==='exhaust'?-9:-4;filter.connect(eq).connect(shelf).connect(pan);}else filter.connect(pan);pan.connect(bus);this.channels.set(name,{gain,filter,pan});}
 const meter=this.meter=c.createAnalyser();meter.fftSize=4096;this.samples=new Float32Array(meter.fftSize);limiter.connect(meter);
 for(const zone of ['tunnel','wall','overpass'] as const){const send=c.createGain(),conv=c.createConvolver(),lp=c.createBiquadFilter(),ir=environmentImpulse(c.sampleRate,zone),b=c.createBuffer(2,ir[0].length,c.sampleRate);b.getChannelData(0).set(ir[0]);b.getChannelData(1).set(ir[1]);conv.buffer=b;conv.normalize=false;lp.type='lowpass';lp.frequency.value=acousticZones[zone].hz;send.gain.value=0;bus.connect(send).connect(conv).connect(lp).connect(master);this.sends.push(send);}
 void this.loadAmbience(c,master).catch(e=>console.warn('Scene ambience unavailable',e));
 void c.resume().catch(console.warn);void this.load().catch(e=>console.warn('Recorded engine bank unavailable',this.profile.id,e));
 }
 private async loadAmbience(c:AudioContext,master:GainNode){
 const url=new URL('../../audio-import/ambience/nightstreet.mp3',import.meta.url);
 const response=await fetch(url);if(!response.ok)throw Error('Night street recording unavailable');
 const original=await c.decodeAudioData(await response.arrayBuffer());
 const overlap=Math.min(Math.round(c.sampleRate*3),Math.floor(original.length/4));
 if(overlap<2)return;
 const length=original.length-overlap,loop=c.createBuffer(original.numberOfChannels,length,original.sampleRate);
 for(let ch=0;ch<original.numberOfChannels;ch++){
 const input=original.getChannelData(ch),out=loop.getChannelData(ch);
 out.set(input.subarray(overlap,length),0);
 for(let i=0;i<overlap;i++){const w=.5-.5*Math.cos(Math.PI*i/(overlap-1));out[length-overlap+i]=input[length+i]*(1-w)+input[i]*w;}
 }
 const source=c.createBufferSource(),gain=c.createGain();source.buffer=loop;source.loop=true;gain.gain.value=0;source.connect(gain).connect(master);source.start();gain.gain.setTargetAtTime(.22,c.currentTime,.8);
 }
 private stockLoop(c:AudioContext,buffer:AudioBuffer,spec:Layer){
 const start=Math.max(0,Math.round((spec.start??0)*buffer.sampleRate)),end=Math.min(buffer.length,Math.round((spec.end??buffer.duration)*buffer.sampleRate));
 const span=end-start,period=buffer.sampleRate*120/spec.rpm;
 const overlap=Math.max(2,Math.min(Math.floor(span/4),Math.round(period)));
 const input=buffer.getChannelData(0);let length=span-overlap,best=-Infinity;
 // Find the most phase-compatible seam within one combustion cycle.
 for(let lag=Math.max(overlap+2,length-Math.round(period));lag<=span-overlap;lag++){
 let xy=0,xx=0,yy=0;for(let i=0;i<overlap;i+=2){const x=input[start+i],y=input[start+lag+i];xy+=x*y;xx+=x*x;yy+=y*y;}
 const score=xy/Math.sqrt(Math.max(1e-20,xx*yy))-.08*Math.abs(Math.log((xx+1e-20)/(yy+1e-20)));
 if(score>best){best=score;length=lag;}
 }
 const loop=c.createBuffer(buffer.numberOfChannels,length,buffer.sampleRate);
 for(let ch=0;ch<buffer.numberOfChannels;ch++){const input=buffer.getChannelData(ch),out=loop.getChannelData(ch);out.set(input.subarray(start+overlap,start+length));for(let i=0;i<overlap;i++){const w=.5-.5*Math.cos(Math.PI*i/(overlap-1));out[length-overlap+i]=input[start+length+i]*(1-w)+input[start+i]*w;}}
 // Assemble a longer non-repeating sequence of phase-aligned cycles from the same approved excerpt.
 if(spec.load==='idle'||spec.rpm<2500||spec.rpm>4300)return loop;
 const cycle=Math.max(2,Math.round(period)),hop=Math.max(2,Math.round(length/Math.max(1,Math.round(length/cycle))));
 if(length<hop*3)return loop;
 const count=Math.ceil(buffer.sampleRate*3/hop),long=c.createBuffer(buffer.numberOfChannels,count*hop,buffer.sampleRate);
 const candidates:number[]=[];const reference=loop.getChannelData(0);const fade=Math.max(2,Math.floor(hop*.2));
 for(let k=0;k+hop+fade<=length;k+=hop){let xy=0,xx=0,yy=0;for(let i=0;i<fade;i++){const x=reference[i],y=reference[k+i];xy+=x*y;xx+=x*x;yy+=y*y;}if(xy/Math.sqrt(Math.max(1e-20,xx*yy))>.8)candidates.push(k);}
 if(candidates.length<3)return loop;
 const order:number[]=[];for(let i=0;i<count;i++){const choices=candidates.filter(k=>k!==order[i-1]&&k!==order[i-2]);order.push(choices[Math.floor(Math.random()*choices.length)]);}
 for(let ch=0;ch<buffer.numberOfChannels;ch++){const src=loop.getChannelData(ch),dst=long.getChannelData(ch);for(let n=0;n<count;n++){const k=order[n],prev=order[(n+count-1)%count];for(let i=0;i<hop;i++){const w=i<fade?.5-.5*Math.cos(Math.PI*i/fade):1;dst[n*hop+i]=i<fade?src[k+i]*w+src[prev+hop+i]*(1-w):src[k+i];}}}
 return long;
 }
 private async load(){
 const c=this.ctx!,bus=this.bus!;
 const banks:Record<string,string>={'240sx':'str6sr20/player','stock-s13':'str6sr20/player','stock-s15':'str6sr20/player','180sx':'str6sr20/player','s15':'str6sr20/player','r34':'rb26dett/player','stock-r34':'rb26dett/player'};
 const bank=banks[this.profile.id];if(!bank)return;
 const base=import.meta.env.BASE_URL+'audio/engines/source/'+bank+'/';
 if(bank==='str6sr20/player'){void Promise.all(['7.wav','3.wav'].map(async file=>{const r=await fetch(base+file);if(!r.ok)throw Error(file);return c.decodeAudioData(await r.arrayBuffer());})).then(b=>{this.dumpBuffers=b;}).catch(console.warn);}
 if(bank==='str6sr20/player'&&!this.stockSr20){try{this.grains=await RecordedGrains.load(c,base,name=>this.channels.get(name)?.gain??bus,this.stockSr20);return;}catch(e){console.warn('Granular bank failed; using original recorded loops',e);}}
 const response=await fetch(base+'engine-audio.json');if(!response.ok)throw Error('Missing bank manifest');
 const manifest=await response.json() as {layers:Layer[]};
 if(!Array.isArray(manifest.layers)||!manifest.layers.length)throw Error('Empty bank');
 const cache=new Map<string,Promise<AudioBuffer>>();
 const decoded=await Promise.all(manifest.layers.map(async spec=>{if(!/^[-\w]+\.wav$/.test(spec.file)||!Number.isFinite(spec.rpm)||spec.rpm<=0)throw Error('Invalid layer');let pending=cache.get(spec.file);if(!pending){pending=fetch(base+spec.file).then(r=>{if(!r.ok)throw Error(spec.file);return r.arrayBuffer();}).then(b=>c.decodeAudioData(b));cache.set(spec.file,pending);}return {spec,buffer:await pending};}));
 for(const {spec,buffer} of decoded){const start=spec.start??0,end=spec.end??buffer.duration;if(start<0||end>buffer.duration+.001||end-start<.05)throw Error('Invalid loop range');}

 this.voices=decoded.map(({spec,buffer})=>{const source=c.createBufferSource(),gain=c.createGain();source.buffer=this.stockSr20?this.stockLoop(c,buffer,spec):buffer;source.loop=true;source.loopStart=this.stockSr20?0:spec.start??0;source.loopEnd=this.stockSr20?source.buffer.duration:Math.min(buffer.duration,spec.end??buffer.duration);gain.gain.value=0;source.connect(gain).connect(this.channels.get(spec.channel??'')?.gain??bus);source.start(c.currentTime,source.loopStart);return {spec,source,gain};});
 }
 toggle(){this.muted=!this.muted;if(this.ctx&&this.master)this.master.gain.setTargetAtTime(this.muted?0:.85,this.ctx.currentTime,.035);}
 impact(_speed:number){}
 updateSpatial(camera:Object3D,car:Object3D){const c=this.ctx;if(!c)return;camera.getWorldPosition(this.cameraPosition);car.getWorldPosition(this.carPosition);this.cameraPosition.sub(this.carPosition).normalize();this.rear.set(0,0,1).transformDirection(car.matrixWorld);const d=directionalRadiation(this.cameraPosition.dot(this.rear),this.cameraPosition.y);for(const [name,i] of [['exhaust',0],['engine',1]] as const){const ch=this.channels.get(name);ch?.gain.gain.setTargetAtTime(d.gain[i]*(this.stockSr20?(name==='exhaust'?.32:.58):1),c.currentTime,.08);ch?.filter.frequency.setTargetAtTime(d.hz[i]*(this.stockSr20?(name==='exhaust'?.32:.60):1),c.currentTime,.08);this.sourcePosition.copy(this.rear).multiplyScalar(this.profile.length*(name==='exhaust'?.44:-.32)).add(this.carPosition);camera.getWorldPosition(this.cameraRight);this.sourcePosition.sub(this.cameraRight);this.cameraRight.set(1,0,0).transformDirection(camera.matrixWorld);this.cameraForward.set(0,0,-1).transformDirection(camera.matrixWorld);const lateral=this.sourcePosition.dot(this.cameraRight),depth=Math.abs(this.sourcePosition.dot(this.cameraForward));ch?.pan.pan.setTargetAtTime(Math.max(-.75,Math.min(.75,lateral/Math.max(1.5,depth))),c.currentTime,.08);}}
 readOutputLevel(){if(!this.meter||!this.samples)return null;this.meter.getFloatTimeDomainData(this.samples);let e=0,p=0;for(const x of this.samples){e+=x*x;p=Math.max(p,Math.abs(x));}const db=(x:number)=>20*Math.log10(Math.max(1e-8,x));return {rmsDbFS:db(Math.sqrt(e/this.samples.length)),peakDbFS:db(p),compressionDb:-(this.limiter?.reduction??0),windowMs:1000*this.samples.length/this.ctx!.sampleRate};}
 update(p:VehiclePhysics,throttle:number,_surface:SurfaceSample,active:boolean,_mode=1,tunnel:boolean|number=false,wall=0,overpass=0){
 const c=this.ctx;if(!c)return;const t=c.currentTime,rpm=Math.max(1,p.drivetrain.rpm),load=unit(throttle);
 this.bus?.gain.setTargetAtTime(active?1:0,t,.05);this.grains?.update(rpm,load,active,p.drivetrain.rpmFraction);
 const dt=Math.max(0,Math.min(.1,t-this.previousTime));this.previousTime=t;
 this.boost+=(active?load*unit((rpm-2200)/3000)-this.boost:-this.boost)*(1-Math.exp(-dt*2.2));
 if(active&&this.previousLoad>.65&&load<.25&&this.boost>.25&&t-this.lastDump>.65&&this.dumpBuffers.length===2){this.lastDump=t;const strength=this.boost;this.dumpBuffers.forEach((buffer,i)=>{const source=c.createBufferSource(),gain=c.createGain(),at=t+i*.1;source.buffer=buffer;source.playbackRate.value=Math.pow(2,(100+(Math.random()-.5)*100)/1200);gain.gain.setValueAtTime((i===0?.09:.14)*strength*(this.stockSr20?.12:1),at);gain.gain.setTargetAtTime(0,at+Math.min(.8,buffer.duration*.6),.15);source.connect(gain).connect(this.channels.get('engine')?.gain??this.bus!);source.onended=()=>{source.disconnect();gain.disconnect();};source.start(at);});this.boost=0;}
 this.previousLoad=active?load:0;
 const hasIdle=this.voices.some(v=>v.spec.load==='idle');const running=hasIdle?unit((rpm-950)/850):1;
 for(const channel of ['engine','exhaust','shared'] as const)for(const kind of ['on','off','idle','shared'] as const){const group=this.voices.filter(v=>(v.spec.channel??'shared')===channel&&(v.spec.load??'shared')===kind).sort((a,b)=>a.spec.rpm-b.spec.rpm);if(!group.length)continue;
 const hasBoth=this.voices.some(v=>v.spec.load==='on')&&this.voices.some(v=>v.spec.load==='off');
 const level=kind==='idle'?Math.sqrt(1-running):Math.sqrt(running)*(kind==='shared'?(.45+.55*load):hasBoth?(kind==='on'?Math.sin(load*Math.PI/2):Math.cos(load*Math.PI/2)):1);
 const channelGain=channel==='engine'?.42:channel==='exhaust'?.55:.65;
 let hi=group.findIndex(v=>v.spec.rpm>=rpm);if(hi<0)hi=group.length-1;const lo=rpm>=group[hi].spec.rpm?hi:Math.max(0,hi-1);const x=lo===hi?0:unit(Math.log(rpm/group[lo].spec.rpm)/Math.log(group[hi].spec.rpm/group[lo].spec.rpm));
 group.forEach((v,i)=>{const w=lo===hi?(i===lo?1:0):i===lo?Math.cos(x*Math.PI/2):i===hi?Math.sin(x*Math.PI/2):0;const variation=1;v.source.playbackRate.setTargetAtTime(Math.max(.4,Math.min(2.5,rpm/v.spec.rpm*variation)),t,this.stockSr20?.08:.025);v.gain.gain.setTargetAtTime(w*level*channelGain,t,this.stockSr20?.12:.035);});
 }
 const z=unit(Number(tunnel));this.dry?.gain.setTargetAtTime(1-.48*z,t,.12);[z*acousticZones.tunnel.wet*(this.stockSr20?.22:1),unit(wall)*(1-z)*acousticZones.wall.wet,unit(overpass)*(1-z)*acousticZones.overpass.wet].forEach((v,i)=>this.sends[i]?.gain.setTargetAtTime(active?v:0,t,.12));
 }
}
