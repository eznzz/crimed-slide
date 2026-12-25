import {AudioProfiler} from './AudioProfiler';
import {targetAudio} from './AudioParamCache';
import {loadAudio,audioCacheStats} from './AudioCache';
import {CollisionAudio} from './CollisionAudio';
import {worldMix} from './WorldMix';
import {Vector3,type Camera,type Object3D} from 'three';
import {tunnelImpulse,acousticZones} from './SpatialAudio';
import type {VehiclePhysics} from '../physics/VehiclePhysics';
import type {SurfaceSample} from '../physics/SurfaceModel';
import type {CarProfile} from '../vehicle/CarCatalog';
import {DrivingLayers,clamp01,type TrafficVisitor} from './DrivingLayers';
export class DrivingAudio {
 constructor(_profile?:CarProfile){}
 muted=false; onBackfire?:()=>void;
 private ctx?:AudioContext;private master?:GainNode;private meter?:AnalyserNode;private compressor?:DynamicsCompressorNode;private stereoMeters:AnalyserNode[]=[];private tunnelGain?:GainNode;private tunnelSend?:GainNode;private dry?:GainNode;private layers?:DrivingLayers;private active=false;private collisions?:CollisionAudio;
 private exhaustBuffer?:AudioBuffer;private exhaustBus?:GainNode;private exhaustVoices=0;private exhaustPool:{gain:GainNode;busy:boolean}[]=[];
 private meterData=new Float32Array(4096);private leftData=new Float32Array(4096);private rightData=new Float32Array(4096);private listener=new Vector3();private right=new Vector3();
 private profiler=typeof location!=='undefined'&&new URLSearchParams(location.search).get('audioPerf')==='1'?new AudioProfiler():undefined;private prepareMs=0;
 private ready:Promise<void>=Promise.resolve();private nextTraffic=0;private trafficActive=false;
 unlock(){void this.prepare();void this.ctx?.resume().catch(()=>{});}
 prepare():Promise<void>{if(this.ctx)return this.ready;const started=this.profiler?performance.now():0;try{
 const c=this.ctx=new AudioContext(),master=this.master=c.createGain();master.gain.value=this.muted?0:worldMix.master;
 const compressor=this.compressor=c.createDynamicsCompressor();compressor.threshold.value=-8;compressor.knee.value=6;compressor.ratio.value=2;compressor.attack.value=.005;compressor.release.value=.15;const meter=this.meter=c.createAnalyser();meter.fftSize=4096;const limiter=c.createDynamicsCompressor();limiter.threshold.value=-1;limiter.knee.value=0;limiter.ratio.value=20;limiter.attack.value=.001;limiter.release.value=.08;master.connect(compressor).connect(limiter).connect(meter).connect(c.destination);const split=c.createChannelSplitter(2);limiter.connect(split);for(let i=0;i<2;i++){const a=c.createAnalyser();a.fftSize=4096;split.connect(a,i);this.stereoMeters.push(a);}

 const world=c.createGain(),dry=this.dry=c.createGain();world.connect(dry).connect(master);
 const conv=c.createConvolver(),wet=this.tunnelGain=c.createGain(),lp=c.createBiquadFilter(),imp=tunnelImpulse(c.sampleRate),buffer=c.createBuffer(2,imp[0].length,c.sampleRate);buffer.getChannelData(0).set(imp[0]);buffer.getChannelData(1).set(imp[1]);conv.normalize=false;conv.buffer=buffer;lp.type='lowpass';lp.frequency.value=acousticZones.tunnel.hz;wet.gain.value=0;const send=this.tunnelSend=c.createGain();send.gain.value=0;world.connect(send).connect(conv).connect(lp).connect(wet).connect(master);

 this.exhaustBus=c.createGain();this.exhaustBus.gain.value=.85;this.exhaustBus.connect(world);for(let i=0;i<6;i++){const gain=c.createGain();gain.connect(this.exhaustBus);this.exhaustPool.push({gain,busy:false});}
 const exhaust=loadAudio(c,import.meta.env.BASE_URL+'audio/exhaust/single_shot_low.mp3').then(b=>{this.exhaustBuffer=b;});
 this.collisions=new CollisionAudio(c,world,import.meta.env.BASE_URL);this.layers=new DrivingLayers(c,world,import.meta.env.BASE_URL);this.ready=Promise.all([exhaust,this.collisions.ready,this.layers.ready]).then(()=>{if(this.profiler)this.prepareMs=performance.now()-started;console.info('Audio cache ready',JSON.stringify(audioCacheStats(c)));});
 }catch(e){console.warn('World audio unavailable',e);this.muted=true;}return this.ready;}
 backfire(_row:number){const c=this.ctx,b=this.exhaustBuffer,out=this.exhaustBus;if(!c||!b||!out||!this.active||this.muted||c.state!=='running'||this.exhaustVoices>=6)return;const voice=this.exhaustPool.find(v=>!v.busy);if(!voice)return;const s=c.createBufferSource();s.buffer=b;s.playbackRate.value=1;voice.gain.gain.value=.75+Math.random()*.25;s.connect(voice.gain);voice.busy=true;this.exhaustVoices++;s.onended=()=>{s.disconnect();voice.busy=false;this.exhaustVoices--;};s.start();}
 readOutputLevel(){if(!this.meter||!this.ctx)return;const x=this.meterData;this.meter.getFloatTimeDomainData(x);let e=0,peak=0;for(const v of x){e+=v*v;peak=Math.max(peak,Math.abs(v));}let stereo:Record<string,number>={};if(this.stereoMeters.length===2){const l=this.leftData,r=this.rightData;this.stereoMeters[0].getFloatTimeDomainData(l);this.stereoMeters[1].getFloatTimeDomainData(r);let ll=0,rr=0,lr=0,mono=0;for(let i=0;i<l.length;i++){ll+=l[i]*l[i];rr+=r[i]*r[i];lr+=l[i]*r[i];mono+=((l[i]+r[i])*.5)**2;}stereo={leftRms:Math.sqrt(ll/l.length),rightRms:Math.sqrt(rr/l.length),correlation:lr/Math.sqrt(Math.max(1e-20,ll*rr)),monoRms:Math.sqrt(mono/l.length)};}return {...stereo,rms:Math.sqrt(e/x.length),peak,compression:this.compressor?.reduction??0,windowMs:1000*x.length/this.ctx.sampleRate};}

 toggle(){this.muted=!this.muted;this.master?.gain.setTargetAtTime(this.muted?0:worldMix.master,this.ctx!.currentTime,.035);}
 impact(speed:number,side=0):void{if(this.active)this.collisions?.impact(speed,side);}
 scrape(speed:number,side=0):void{if(this.active)this.collisions?.contact(speed,side);}
 update(p:VehiclePhysics,_throttle:number,surface:SurfaceSample,active:boolean,_mode=1,tunnel:boolean|number=false,_wall=0,_overpass=0){
 const started=this.profiler?performance.now():0;this.active=active&&!document.hidden;this.collisions?.update(this.active);this.layers?.update(p,surface,this.active);const c=this.ctx;if(!c)return;const z=clamp01(Number(tunnel));if(this.dry)targetAudio(this.dry.gain,1-(1-worldMix.tunnelDry)*z,c.currentTime,.12);if(this.tunnelSend)targetAudio(this.tunnelSend.gain,this.active?z*worldMix.tunnelWet:0,c.currentTime,.12);if(this.tunnelGain)targetAudio(this.tunnelGain.gain,1,c.currentTime,.12);if(this.profiler){const now=performance.now();this.profiler.record('update',now-started);if(this.profiler.due(now))console.info('Audio performance',JSON.stringify({prepareMs:this.prepareMs,context:c.state,sampleRate:c.sampleRate,cache:audioCacheStats(c),exhaustVoices:this.exhaustVoices,collision:this.collisions?.diagnostics(),layers:this.layers?.diagnostics(),...this.profiler.snapshot()}));}}
 updateSpatial(camera:Camera,_car:Object3D){_car.getWorldPosition(this.listener);this.right.setFromMatrixColumn(camera.matrixWorld,0).normalize();}
 updateTraffic(visit?: TrafficVisitor){const active=this.active&&!!visit,t=this.ctx?.currentTime??0;if(active===this.trafficActive&&t<this.nextTraffic)return;this.trafficActive=active;this.nextTraffic=t+1/30;const started=this.profiler?performance.now():0;this.layers?.traffic(active?visit:undefined,this.listener,this.right);if(this.profiler)this.profiler.record('traffic',performance.now()-started);}
}
