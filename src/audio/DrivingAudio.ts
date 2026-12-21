import {rpmWeights,RPM_CENTERS,seamlessLoop} from './AudioDsp';
import type {VehiclePhysics} from '../physics/VehiclePhysics';
import type {SurfaceSample} from '../physics/SurfaceModel';
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
export class DrivingAudio{
 muted=false;private ambience?:HTMLAudioElement;private ctx?:AudioContext;private master?:GainNode;private engine?:OscillatorNode;private engineGain?:GainNode;private exhaust?:BiquadFilterNode;private turbo?:OscillatorNode;private turboGain?:GainNode;private tireGain?:GainNode;private tireFilter?:BiquadFilterNode;private rollGain?:GainNode;private noise?:AudioBuffer;private gear=0;private lastImpact=-1;
 private motorLayers:{source:AudioBufferSourceNode,gain:GainNode,filter:BiquadFilterNode,reference:number}[]=[];private exhaustLayer?:GainNode;private exhaustOsc?:OscillatorNode;private recordings=new Map<string,AudioBuffer>();private loops=new Map<string,{source:AudioBufferSourceNode,gain:GainNode}>();
 private async loadRecording(key:string,path:string,loop:boolean){const c=this.ctx;if(!c||!this.master)return;try{const response=await fetch(import.meta.env.BASE_URL+'audio/'+path);if(!response.ok)return;const buffer=await c.decodeAudioData(await response.arrayBuffer());this.recordings.set(key,buffer);if(loop){
 const overlap=Math.min(Math.floor(buffer.sampleRate*.065),Math.floor(buffer.length/3));
 const clean=c.createBuffer(buffer.numberOfChannels,buffer.length-(overlap>=2?overlap:0),buffer.sampleRate);
 for(let i=0;i<buffer.numberOfChannels;i++)clean.getChannelData(i).set(seamlessLoop(buffer.getChannelData(i),overlap));
 if(key==='engine'){
 for(let i=0;i<3;i++){const source=c.createBufferSource(),gain=c.createGain(),filter=c.createBiquadFilter();source.buffer=clean;source.loop=true;gain.gain.value=0;filter.type='lowpass';filter.frequency.value=[700,1800,4200][i];source.connect(filter).connect(gain).connect(this.master);source.start(0,clean.duration*i/3);this.motorLayers.push({source,gain,filter,reference:RPM_CENTERS[i]});}
 }else{const source=c.createBufferSource(),gain=c.createGain();source.buffer=clean;source.loop=true;gain.gain.value=0;source.connect(gain).connect(this.master);source.start();this.loops.set(key,{source,gain});}
 }}catch{/* procedural fallback */}}
 private playRecording(key:string,volume:number,rate=1){const c=this.ctx,b=this.recordings.get(key);if(!c||!b||!this.master||c.state!=='running')return false;const source=c.createBufferSource(),gain=c.createGain();source.buffer=b;source.playbackRate.value=rate;const t=c.currentTime,end=t+b.duration/rate;gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(volume,t+Math.min(.008,(end-t)/4));gain.gain.setValueAtTime(volume,Math.max(t+.008,end-.025));gain.gain.linearRampToValueAtTime(0,end);source.connect(gain).connect(this.master);source.onended=()=>{source.disconnect();gain.disconnect();};source.start();return true;}
 unlock(){
 if(this.ctx){if(this.ambience?.paused)void this.ambience.play().catch(()=>{});if(this.ctx.state==='suspended')void this.ctx.resume().catch(()=>{});return;}
 try{
 const c=this.ctx=new AudioContext(),master=this.master=c.createGain();master.gain.value=this.muted?0:.32;
 const limiter=c.createDynamicsCompressor();limiter.threshold.value=-16;limiter.ratio.value=5;master.connect(limiter).connect(c.destination);
 const e=this.engine=c.createOscillator(),g=this.engineGain=c.createGain(),f=this.exhaust=c.createBiquadFilter();
 const real=new Float32Array(17),imag=new Float32Array(17);for(let i=1;i<17;i++)imag[i]=(i%2?.9:.45)/Math.pow(i,.85);
 e.setPeriodicWave(c.createPeriodicWave(real,imag));g.gain.value=0;f.type='lowpass';f.frequency.value=900;f.Q.value=.7;e.connect(f).connect(g).connect(master);e.start();const exhaustOsc=c.createOscillator(),exhaustFilter=c.createBiquadFilter(),exhaustGain=this.exhaustLayer=c.createGain();exhaustOsc.type='triangle';exhaustOsc.frequency.value=45;exhaustFilter.type='lowpass';exhaustFilter.frequency.value=220;exhaustGain.gain.value=0;exhaustOsc.connect(exhaustFilter).connect(exhaustGain).connect(master);exhaustOsc.frequency.setValueAtTime(45,c.currentTime);exhaustOsc.start();this.exhaustOsc=exhaustOsc;
 const turbo=this.turbo=c.createOscillator(),tg=this.turboGain=c.createGain();turbo.type='sine';tg.gain.value=0;turbo.connect(tg).connect(master);turbo.start();
 const b=this.noise=c.createBuffer(1,c.sampleRate*3,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const source=c.createBufferSource();source.buffer=b;source.loop=true;
 const band=(hz:number,q:number)=>{const f=c.createBiquadFilter(),g=c.createGain();f.type='bandpass';f.frequency.value=hz;f.Q.value=q;g.gain.value=0;source.connect(f).connect(g).connect(master);return {f,g};};
 const tire=band(1900,2.1);this.tireFilter=tire.f;this.tireGain=tire.g;this.rollGain=band(420,.65).g;source.start();const ambient=this.ambience=new Audio(import.meta.env.BASE_URL+'audio/world/night-street.mp3');ambient.loop=true;ambient.volume=.18;ambient.muted=this.muted;ambient.addEventListener('error',()=>{this.ambience=undefined;},{once:true});void ambient.play().catch(()=>{});void c.resume().catch(()=>{});void this.loadRecording('engine','vehicle/engine-loop.ogg',true);void this.loadRecording('tire','vehicle/tire-slip.ogg',true);void this.loadRecording('shift','vehicle/gear-shift.ogg',false);void this.loadRecording('impact','vehicle/impact.ogg',false);
 }catch{this.muted=true;}
 }
 toggle(){this.muted=!this.muted;if(this.ambience)this.ambience.muted=this.muted;if(this.ctx&&this.master)this.master.gain.setTargetAtTime(this.muted?0:.32,this.ctx.currentTime,.04);}
 private burst(duration:number,frequency:number,volume:number){const c=this.ctx;if(!c||!this.master||!this.noise||c.state!=='running')return;const t=c.currentTime,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.noise;f.type='bandpass';f.frequency.value=frequency;f.Q.value=.8;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(Math.max(.002,volume),t+.008);g.gain.exponentialRampToValueAtTime(.001,t+duration);s.connect(f).connect(g).connect(this.master);s.start(t,Math.random());s.stop(t+duration+.01);s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();};}
 impact(speed:number){if(!this.ctx||speed<1.5||this.ctx.currentTime-this.lastImpact<.12)return;this.lastImpact=this.ctx.currentTime;if(this.playRecording('impact',.85*clamp(speed/12),.85+Math.random()*.25))return;this.burst(.28,180,.7*clamp(speed/12));this.burst(.13,1400,.45*clamp(speed/12));}
 update(p:VehiclePhysics,throttle:number,surface:SurfaceSample,active:boolean,mode=1){
 const c=this.ctx;if(!c||!this.engine||!this.engineGain||!this.exhaust||!this.turbo||!this.turboGain||!this.tireGain||!this.tireFilter||!this.rollGain)return;
 const t=c.currentTime,rpm=p.drivetrain.rpm,speed=Math.hypot(p.state.vx,p.state.vz);
 let slip=0;for(const w of Object.values(p.wheels)){const intensity=clamp(Math.max(Math.abs(w.slip)/.65,Math.abs(w.slipAngle)/.5));slip+=intensity*clamp(w.load/3200)*clamp(Math.max(speed,Math.abs(w.omega)*.31)/5)/4;}
 const gain=(g:GainNode,v:number)=>g.gain.setTargetAtTime(active?v:0,t,.10);
 this.engine.frequency.setTargetAtTime(rpm/30,t,.035);this.exhaust.frequency.setTargetAtTime((mode===0?650:900)+rpm*.24+throttle*1400,t,.05);const weights=rpmWeights(rpm);for(let i=0;i<this.motorLayers.length;i++){const layer=this.motorLayers[i];layer.source.playbackRate.setTargetAtTime(Math.max(.7,Math.min(1.45,rpm/layer.reference)),t,.12);layer.filter.frequency.setTargetAtTime([700,1800,4200][i]*(.65+.55*throttle),t,.12);gain(layer.gain,weights[i]*(.14+.24*throttle));}gain(this.engineGain,this.motorLayers.length?.12+.18*throttle:.22+.48*throttle);if(this.exhaustOsc&&this.exhaustLayer){this.exhaustOsc.frequency.setTargetAtTime(rpm/60,t,.09);gain(this.exhaustLayer,.06+.12*throttle);}
 this.turbo.frequency.setTargetAtTime(600+rpm*.19,t,.07);gain(this.turboGain,throttle*clamp((rpm-2400)/4500)*.055);
 this.tireFilter.frequency.setTargetAtTime(1150+slip*1800,t,.07);const tire=this.loops.get('tire');if(tire){tire.source.playbackRate.setTargetAtTime(.8+slip*.4,t,.07);gain(tire.gain,slip*.48);}gain(this.tireGain,slip*(tire?.16:.65)*(1-surface.wetness*.35));gain(this.rollGain,clamp(speed/35)*.15);
 const gear=p.drivetrain.gear;if(active&&this.gear&&gear!==this.gear){if(!this.playRecording('shift',.65)){this.burst(.095,850,.3);this.burst(.16,230,.22);}}this.gear=gear;
 }
}
