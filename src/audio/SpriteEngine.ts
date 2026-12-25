import {weights,smoothLoop} from './EngineBank';
type Layer={rpm:number;source:AudioBufferSourceNode;gain:GainNode};
export class SpriteEngine{
 private layers:Layer[]=[];
 constructor(private ctx:AudioContext,private bus:GainNode){}
 async load(base:string){
 const r=await fetch(base+'engine-audio.json');if(!r.ok)throw Error('sprite manifest');
 const m=await r.json() as {layers:{file:string;rpm:number}[]};
 const specs=m.layers.slice().sort((a,b)=>a.rpm-b.rpm);
 if(specs.length<2||specs.some((s,i)=>!Number.isFinite(s.rpm)||s.rpm<=0||!/^[-\w]+\.wav$/.test(s.file)||(i>0&&s.rpm<=specs[i-1].rpm)))throw Error('invalid sprite bank');
 const buffers=await Promise.all(specs.map(async s=>{const r=await fetch(base+s.file);if(!r.ok)throw Error(s.file);return this.ctx.decodeAudioData(await r.arrayBuffer());}));
 this.layers=specs.map((s,i)=>{const b=buffers[i],x=smoothLoop(b.getChannelData(0),Math.round(b.sampleRate*.018));let mean=0;for(const v of x)mean+=v/x.length;let peak=0;for(let j=0;j<x.length;j++){x[j]-=mean;peak=Math.max(peak,Math.abs(x[j]));}const loop=this.ctx.createBuffer(1,x.length,b.sampleRate);loop.getChannelData(0).set(Float32Array.from(x,v=>v*.32/Math.max(peak,1e-6)));const source=this.ctx.createBufferSource(),gain=this.ctx.createGain();source.buffer=loop;source.loop=true;gain.gain.value=0;source.connect(gain).connect(this.bus);source.start();return {rpm:s.rpm,source,gain};});
 }
 update(rpm:number,load:number,active:boolean){const t=this.ctx.currentTime,w=weights(rpm,this.layers.map(l=>l.rpm));this.layers.forEach((l,i)=>{l.source.playbackRate.setTargetAtTime(Math.max(.55,Math.min(1.85,rpm/l.rpm)),t,.035);l.gain.gain.setTargetAtTime(active?w[i]*(.28+.42*load):0,t,.065);});}
}
