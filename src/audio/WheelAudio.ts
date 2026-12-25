import {targetAudio} from './AudioParamCache';
import {loadAudio} from './AudioCache';
import {worldMix} from './WorldMix';
import type {VehiclePhysics} from '../physics/VehiclePhysics';
import type {SurfaceSample} from '../physics/SurfaceModel';
const unit=(x:number)=>Number.isFinite(x)?Math.max(0,Math.min(1,x)):0;
export function contactAudio(speed:number,slip:number,angle:number,load:number,roughness:number,wetness:number,active:boolean){
 const v=Number.isFinite(speed)?Math.max(0,speed):0,l=unit(load/3500),r=unit(roughness),w=unit(wetness);
 const slipAmount=Math.max(Number.isFinite(slip)?Math.abs(slip):0,Number.isFinite(angle)?Math.abs(angle)*.65:0);
 return {road:active?Math.pow(unit(v/110),.75)*(.35+.65*r):0,skid:active?unit((slipAmount-.10)/.38)*unit(v/9)*Math.sqrt(l)*(1-.22*w):0,roadHz:180+unit(v/140)*1100+400*w,skidHz:850+900*unit(slipAmount/.7)+300*unit(v/100)};
}
type WheelVoice={gain:GainNode;next:number;index:number;rate:number;recent:number[]};
export class WheelAudio{
 readonly ready:Promise<void>;
 private voices:WheelVoice[]=[];private road:GainNode;private filter:BiquadFilterNode;private sample?:AudioBuffer;private offsets:number[]=[];private grain=.48;private activeGrains=0;
 constructor(private ctx:AudioContext,destination:AudioNode,base:string){
 const c=ctx;this.road=c.createGain();this.road.gain.value=0;this.filter=c.createBiquadFilter();this.filter.type='lowpass';this.filter.Q.value=.5;
 const b=c.createBuffer(1,c.sampleRate*5,c.sampleRate),x=b.getChannelData(0);let seed=98765;for(let j=0;j<x.length;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;x[j]=seed/2147483648-1;}
 const noise=c.createBufferSource();noise.buffer=b;noise.loop=true;noise.connect(this.filter).connect(this.road);
 const stereo=c.createChannelMerger(2);this.road.connect(stereo,0,0);this.road.connect(stereo,0,1);stereo.connect(destination);noise.start();
 for(let i=0;i<4;i++){const gain=c.createGain(),pan=c.createStereoPanner();gain.gain.value=0;pan.pan.value=i%2===0?-.25:.25;gain.connect(pan).connect(destination);this.voices.push({gain,next:0,index:i,rate:1,recent:[]});}
 this.ready=this.load(base+'audio/tires/Screechingtires.wav');
 }
 private async load(url:string){try{const b=await loadAudio(this.ctx,url);if(!b||b.duration<.04)return;this.grain=Math.min(.48,b.duration*.8);const mono=this.ctx.createBuffer(1,b.length,b.sampleRate),x=mono.getChannelData(0);for(let ch=0;ch<b.numberOfChannels;ch++){const y=b.getChannelData(ch);for(let j=0;j<x.length;j++)x[j]+=y[j]/b.numberOfChannels;}
 const n=Math.floor(this.grain*b.sampleRate),step=Math.max(1,Math.floor(n/3)),windows:{offset:number;rms:number}[]=[];for(let i=0;i+n<=x.length;i+=step){let e=0;for(let j=i;j<i+n;j++)e+=x[j]*x[j];windows.push({offset:i/b.sampleRate,rms:Math.sqrt(e/n)});}const peak=Math.max(0,...windows.map(w=>w.rms));this.offsets=windows.filter(w=>w.rms>=peak*.55).map(w=>w.offset);this.sample=mono;
 }catch(e){console.warn('Tire sprite unavailable',e);}}
 diagnostics(){return {activeGrains:this.activeGrains,preparedMonoBytes:(this.sample?.length??0)*4};}
 private schedule(v:WheelVoice,t:number){if(!this.sample||!this.offsets.length)return;if(v.next<t)v.next=t;while(v.next<t+.12){const rate=v.rate*(.97+Math.random()*.06),span=this.grain*(.45+Math.random()*.55),duration=span/rate,hop=duration*.5;const source=this.ctx.createBufferSource(),env=this.ctx.createGain(),start=v.next;source.buffer=this.sample;source.loop=false;source.playbackRate.value=rate;source.connect(env).connect(v.gain);env.gain.setValueAtTime(0,start);env.gain.linearRampToValueAtTime(1,start+hop);env.gain.linearRampToValueAtTime(0,start+duration);this.activeGrains++;source.onended=()=>{source.disconnect();env.disconnect();this.activeGrains--;};const count=this.offsets.length;let available=0;for(let i=0;i<count;i++)if(!v.recent.includes(i))available++;let index=(v.index+1)%count;if(available){let pick=Math.floor(Math.random()*available);for(let i=0;i<count;i++)if(!v.recent.includes(i)&&pick--===0){index=i;break;}}v.index=index;v.recent.push(index);if(v.recent.length>Math.min(4,count-1))v.recent.shift();const offset=this.offsets[index]+Math.random()*Math.max(0,this.grain-span);source.start(start,offset,span);v.next+=hop;}}
 update(p:VehiclePhysics,surface:SurfaceSample,active:boolean){
 const t=this.ctx.currentTime,speed=Math.hypot(p.state.vx,p.state.vz)*3.6,a=contactAudio(speed,0,0,3500,surface.roughness,surface.wetness,active);
 targetAudio(this.road.gain,worldMix.road*a.road,t,.12);targetAudio(this.filter.frequency,a.roadHz,t,.12);
 const wheels=[p.wheels.FL,p.wheels.FR,p.wheels.RL,p.wheels.RR];for(let i=0;i<4;i++){const w=wheels[i],v=this.voices[i],a=contactAudio(Math.max(speed,w.slip>.16?Math.abs(w.omega)*.30*3.6:0),w.slip,w.slipAngle,w.load,surface.roughness,surface.wetness,active);targetAudio(v.gain.gain,worldMix.tires*a.skid/4,t,.035);const slipSpeed=Math.max(Math.abs(w.omega)*.30*Math.abs(w.slip),speed/3.6*Math.abs(Math.sin(w.slipAngle)));const target=.78+.62*unit(slipSpeed/18);v.rate+=(target-v.rate)*.18;if(a.skid>.005)this.schedule(v,t);}
 }
}
