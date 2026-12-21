export type LayerSpec={file:string;rpm:number};
export function weights(rpm:number,centers:number[]):number[]{
 const w=centers.map(()=>0);if(!w.length)return w;
 if(rpm<=centers[0]){w[0]=1;return w;}
 for(let i=1;i<centers.length;i++)if(rpm<=centers[i]){const x=Math.log(rpm/centers[i-1])/Math.log(centers[i]/centers[i-1]);w[i-1]=Math.cos(x*Math.PI/2);w[i]=Math.sin(x*Math.PI/2);return w;}
 w[w.length-1]=1;return w;
}
export const playbackRate=(rpm:number,anchor:number)=>Math.max(.55,Math.min(3.2,1.35*rpm/anchor));
export function smoothLoop(input:Float32Array,overlap:number):Float32Array{
 const n=Math.min(Math.floor(input.length/4),Math.max(0,Math.floor(overlap)));
 if(n<2)return input.slice();
 const out=input.slice(n);
 for(let i=0;i<n;i++){const x=i/(n-1),w=.5-.5*Math.cos(Math.PI*x);out[out.length-n+i]=input[input.length-n+i]*(1-w)+input[i]*w;}
 return out;
}
export class EngineBank{
 private layers:{spec:LayerSpec;source:AudioBufferSourceNode;gain:GainNode}[]=[];
 private filter:BiquadFilterNode;
 constructor(private ctx:AudioContext,private bus:GainNode){this.filter=ctx.createBiquadFilter();this.filter.type='lowpass';this.filter.frequency.value=4000;this.filter.connect(bus);}
 async load(base:string){
 const response=await fetch(base+'engine-audio.json');if(!response.ok)throw Error('Engine manifest unavailable');
 const manifest=await response.json() as {layers:LayerSpec[]};
 const specs=manifest.layers.slice().sort((a,b)=>a.rpm-b.rpm);
 if(specs.length<2||specs.some((s,i)=>!Number.isFinite(s.rpm)||s.rpm<=0||!/^[-\w]+\.wav$/.test(s.file)||(i>0&&s.rpm<=specs[i-1].rpm)))throw Error('Invalid engine layers');
 const buffers=await Promise.all(specs.map(async s=>{const r=await fetch(base+s.file);if(!r.ok)throw Error(s.file);return this.ctx.decodeAudioData(await r.arrayBuffer());}));
 const t=this.ctx.currentTime;
 this.layers=specs.map((spec,i)=>{const source=this.ctx.createBufferSource(),gain=this.ctx.createGain();const b=buffers[i],overlap=Math.min(Math.floor(b.length/4),Math.round(b.sampleRate*.045)),length=b.length-overlap;const loop=this.ctx.createBuffer(b.numberOfChannels,length,b.sampleRate);for(let ch=0;ch<b.numberOfChannels;ch++)loop.getChannelData(ch).set(smoothLoop(b.getChannelData(ch),overlap));source.buffer=loop;source.loop=true;source.playbackRate.value=playbackRate(900,spec.rpm);gain.gain.value=0;source.connect(gain).connect(this.filter);source.start(t);return {spec,source,gain};});
 }
 get ready(){return this.layers.length>0;}
 update(rpm:number,load:number,active:boolean,cut:boolean,mode:number){
 const t=this.ctx.currentTime,w=weights(rpm,this.layers.map(l=>l.spec.rpm));
 this.filter.frequency.setTargetAtTime((mode===0?1700:2600)+load*2800,t,.08);
 const gate=cut?.65+.35*Math.cos(t*2*Math.PI*12):1;
 for(let i=0;i<this.layers.length;i++){const l=this.layers[i];l.source.playbackRate.setTargetAtTime(playbackRate(rpm,l.spec.rpm),t,.025);l.gain.gain.setTargetAtTime(active?w[i]*(.23+.40*load)*gate:0,t,.055);}
 }
}
