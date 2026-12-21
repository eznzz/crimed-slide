export type LayerSpec={file:string;rpm:number};
export function weights(rpm:number,centers:number[]):number[]{
 const w=centers.map(()=>0);if(!w.length)return w;
 if(rpm<=centers[0]){w[0]=1;return w;}
 for(let i=1;i<centers.length;i++)if(rpm<=centers[i]){const x=Math.log(rpm/centers[i-1])/Math.log(centers[i]/centers[i-1]);w[i-1]=Math.cos(x*Math.PI/2);w[i]=Math.sin(x*Math.PI/2);return w;}
 w[w.length-1]=1;return w;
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
 this.layers=specs.map((spec,i)=>{const source=this.ctx.createBufferSource(),gain=this.ctx.createGain();source.buffer=buffers[i];source.loop=true;source.playbackRate.value=900/spec.rpm;gain.gain.value=0;source.connect(gain).connect(this.filter);source.start(t);return {spec,source,gain};});
 }
 get ready(){return this.layers.length>0;}
 update(rpm:number,load:number,active:boolean,cut:boolean,mode:number){
 const t=this.ctx.currentTime,w=weights(rpm,this.layers.map(l=>l.spec.rpm));
 this.filter.frequency.setTargetAtTime((mode===0?1700:2600)+load*2800,t,.08);
 const gate=cut?.65+.35*Math.cos(t*2*Math.PI*12):1;
 for(let i=0;i<this.layers.length;i++){const l=this.layers[i];l.source.playbackRate.setTargetAtTime(Math.max(.45,Math.min(2.2,rpm/l.spec.rpm)),t,.045);l.gain.gain.setTargetAtTime(active?w[i]*(.23+.40*load)*gate:0,t,.055);}
 }
}
