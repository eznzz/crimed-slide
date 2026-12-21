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
// Extract a phase-aligned periodic waveform from the middle of the recording.
export function periodicWave(input:Float32Array,sr:number,rpm:number):Float32Array{
 const expected=sr*30/rpm, n=Math.max(16,Math.round(expected)), center=Math.floor(input.length/2);
 let lag=n,best=-Infinity;
 for(let k=Math.max(8,Math.floor(expected*.78));k<=Math.ceil(expected*1.22);k++){
 let ab=0,aa=0,bb=0;const start=Math.max(0,center-3*n),end=Math.min(input.length-k,center+3*n);
 for(let i=start;i<end;i++){const a=input[i],b=input[i+k];ab+=a*b;aa+=a*a;bb+=b*b;}
 const score=ab/Math.sqrt(aa*bb+1e-20);if(score>best){best=score;lag=k;}
 }
 const start=Math.max(0,Math.min(input.length-lag-1,center-lag*2)),out=new Float32Array(n);
 for(let i=0;i<n;i++){const pos=start+i*lag/n,j=Math.floor(pos),f=pos-j;out[i]=input[j]*(1-f)+input[j+1]*f;}
 // Remove endpoint discontinuity and DC, preserving the recorded cycle shape.
 const delta=out[n-1]-out[0];let mean=0;for(let i=0;i<n;i++){out[i]-=delta*i/(n-1);mean+=out[i]/n;}
 for(let i=0;i<n;i++)out[i]-=mean;
 // Align the fundamental phase so adjacent layers do not beat or cancel.
 let re=0,im=0;for(let i=0;i<n;i++){re+=out[i]*Math.cos(2*Math.PI*i/n);im+=out[i]*Math.sin(2*Math.PI*i/n);}
 const shift=Math.round(Math.atan2(im,re)*n/(2*Math.PI));return Float32Array.from(out,(_,i)=>out[(i+shift+n)%n]);
}
export const SUPRA_VOICES=4;
export const supraRate=(rpm:number,anchor:number)=>Math.max(.5,Math.min(2,1.08*rpm/anchor));
export function seamWeights(positions:number[]):number[]{
 const w=positions.map(p=>Math.sin(Math.PI*p)**2);const sum=w.reduce((a,b)=>a+b,0);return sum>0?w.map(x=>x/sum):w.map(()=>1/Math.max(1,w.length));
}
export class EngineBank{
 private layers:{spec:LayerSpec;source:AudioBufferSourceNode;gain:GainNode}[]=[];
 private natural=false;private voices:{source:AudioBufferSourceNode;gain:GainNode;phase:number;position:number;duration:number;rate:number;time:number}[][]=[];private filter:BiquadFilterNode;private body:BiquadFilterNode;private harsh:BiquadFilterNode;
 constructor(private ctx:AudioContext,private bus:GainNode){this.filter=ctx.createBiquadFilter();this.filter.type='lowpass';this.filter.frequency.value=1800;this.filter.Q.value=.55;this.body=ctx.createBiquadFilter();this.body.type='lowshelf';this.body.frequency.value=240;this.body.gain.value=5;this.harsh=ctx.createBiquadFilter();this.harsh.type='peaking';this.harsh.frequency.value=2200;this.harsh.Q.value=.8;this.harsh.gain.value=-5;this.filter.connect(this.body).connect(this.harsh).connect(bus);}
 async load(base:string){
 const response=await fetch(base+'engine-audio.json');if(!response.ok)throw Error('Engine manifest unavailable');
 const manifest=await response.json() as {layers:LayerSpec[]};
 this.natural=base.includes('/supra-bank/');
 const specs=manifest.layers.slice().sort((a,b)=>a.rpm-b.rpm);
 if(specs.length<2||specs.some((s,i)=>!Number.isFinite(s.rpm)||s.rpm<=0||!/^[-\w]+\.wav$/.test(s.file)||(i>0&&s.rpm<=specs[i-1].rpm)))throw Error('Invalid engine layers');
 const buffers=await Promise.all(specs.map(async s=>{const r=await fetch(base+s.file);if(!r.ok)throw Error(s.file);return this.ctx.decodeAudioData(await r.arrayBuffer());}));
 const t=this.ctx.currentTime;
 this.layers=specs.map((spec,i)=>{const source=this.ctx.createBufferSource(),gain=this.ctx.createGain();const b=buffers[i],wave=this.natural?b.getChannelData(0):periodicWave(b.getChannelData(0),b.sampleRate,spec.rpm),loop=this.ctx.createBuffer(1,wave.length,b.sampleRate);loop.getChannelData(0).set(wave);source.buffer=loop;source.loop=true;source.playbackRate.value=this.natural?supraRate(900,spec.rpm):1.35*900/30*loop.length/loop.sampleRate;gain.gain.value=0;source.connect(gain).connect(this.filter);source.start(t);if(this.natural){const voices=[{source,gain,phase:0,position:0,duration:loop.duration,rate:supraRate(900,spec.rpm),time:t}];for(let j=1;j<SUPRA_VOICES;j++){const v=this.ctx.createBufferSource(),g=this.ctx.createGain();v.buffer=loop;v.loop=true;v.playbackRate.value=supraRate(900,spec.rpm);g.gain.value=0;v.connect(g).connect(this.filter);v.start(t,loop.duration*j/SUPRA_VOICES);voices.push({source:v,gain:g,phase:j/SUPRA_VOICES,position:j/SUPRA_VOICES,duration:loop.duration,rate:supraRate(900,spec.rpm),time:t});}this.voices[i]=voices;}return {spec,source,gain};});
 }
 get ready(){return this.layers.length>0;}
 update(rpm:number,load:number,active:boolean,cut:boolean,mode:number){
 const t=this.ctx.currentTime,w=weights(rpm,this.layers.map(l=>l.spec.rpm));
 if(this.natural){this.filter.frequency.setTargetAtTime(12000,t,.08);this.body.gain.setTargetAtTime(0,t,.08);this.harsh.gain.setTargetAtTime(0,t,.08);}else{
 this.filter.frequency.setTargetAtTime((mode===0?850:1250)+load*1100+Math.min(rpm/7600,1)*450,t,.08);
 this.body.gain.setTargetAtTime(4+load*2,t,.08);}
 const gate=cut?.82:1;
 for(let i=0;i<this.layers.length;i++){const l=this.layers[i];if(this.natural){const rate=supraRate(rpm,l.spec.rpm),voices=this.voices[i];const positions=voices.map(v=>{v.position=(v.position+(t-v.time)*v.rate/v.duration)%1;v.time=t;v.rate=rate;return v.position;});const envelopes=seamWeights(positions);voices.forEach((v,j)=>{v.source.playbackRate.setValueAtTime(rate,t);v.gain.gain.setTargetAtTime(active?w[i]*(.19+.34*load)*gate*envelopes[j]:0,t,.008);});continue;}l.source.playbackRate.setTargetAtTime(this.natural?supraRate(rpm,l.spec.rpm):1.35*rpm/30*l.source.buffer!.length/l.source.buffer!.sampleRate,t,.025);l.gain.gain.setTargetAtTime(active?w[i]*(.19+.34*load)*gate:0,t,.055);}
 }
}
