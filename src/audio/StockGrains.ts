// Dedicated stock bank: no repeating AudioBufferSource loops.
type Grain={offset:number;rpm:number;period:number;span:number;rms:number};
export class StockGrains {
 private next=0;private rpm=850;private load=0;private active=false;private history:number[]=[];private previous:Grain|undefined;
 private constructor(private ctx:AudioContext,private output:AudioNode,private buffer:AudioBuffer,private grains:Grain[]){
 window.setInterval(()=>this.schedule(),12);
 }
 static async load(ctx:AudioContext,base:string,output:AudioNode){
 // Use one continuous acceleration recording for a consistent running timbre.
 const response=await fetch(base+'087-1.wav',{cache:'no-cache'});if(!response.ok)throw Error('Stock recording missing');
 const buffer=await ctx.decodeAudioData(await response.arrayBuffer()),x=buffer.getChannelData(0),sr=buffer.sampleRate;
 const grains:Grain[]=[];
 for(let t=.12;t<3.32;t+=.012){
 const hz=119+67*Math.min(1,t/3.3),guess=sr/hz;
 const center=Math.round(t*sr);let best=0,score=-Infinity;
 for(let lag=Math.round(guess*.85);lag<=Math.round(guess*1.15);lag++){
 let a=0,b=0,c=0;for(let j=0;j<Math.round(guess*3);j+=2){const u=x[center+j],v=x[center+j+lag];a+=u*v;b+=u*u;c+=v*v;}
 const q=a/Math.sqrt(Math.max(1e-12,b*c));if(q>score){score=q;best=lag;}
 }
 if(!best||score<.45)continue;
 let offset=center;for(let j=center;j<center+best;j++)if(x[j]<=0&&x[j+1]>0){offset=j;break;}
 const cycles=Math.max(2,Math.round(.0175*sr/best)),length=cycles*best,span=length/sr;
 if(span<.015||span>.020||offset+length>x.length)continue;
 let e=0;for(let j=0;j<length;j++)e+=x[offset+j]**2;
 grains.push({offset:offset/sr,rpm:sr/best*30,period:best/sr,span,rms:Math.sqrt(e/length)});
 }
 if(!grains.length)throw Error('No usable stock grains');
 return new StockGrains(ctx,output,buffer,grains);
 }
 update(rpm:number,load:number,active:boolean){this.rpm+=(rpm-this.rpm)*.18;this.load+=(load-this.load)*.12;this.active=active;}
 private schedule(){
 const c=this.ctx;if(!this.active||c.state!=='running'){this.next=0;this.previous=undefined;return;}
 if(this.next<c.currentTime)this.next=c.currentTime+.015;
 while(this.next<c.currentTime+.065){
 const target=Math.max(850,this.rpm);const clock=30/target;
 const x=this.buffer.getChannelData(0),sr=this.buffer.sampleRate,prev=this.previous;
 const coherence=(g:Grain)=>{
 if(!prev)return 1;
 let a=0,b=0,d=0;
 for(let j=0;j<64;j++){
 const u=x[Math.round((prev.offset+prev.period*(1+j/64))*sr)]||0;
 const v=x[Math.round((g.offset+g.period*j/64)*sr)]||0;
 a+=u*v;b+=u*u;d+=v*v;
 }
 return a/Math.sqrt(Math.max(1e-12,b*d));
 };
 const ranked=this.grains.map((g,i)=>({g,i,score:Math.abs(Math.log(g.rpm/target))+ (this.history.some(k=>Math.abs(this.grains[k].offset-g.offset)<.045)?.55:0)+Math.random()*.015+2*(1-coherence(g))})).sort((a,b)=>a.score-b.score);
 const {g,i}=ranked[0];this.previous=g;this.history.push(i);if(this.history.length>24)this.history.shift();
 const rate=target/g.rpm,duration=g.span/rate;const hop=clock;
 const source=c.createBufferSource(),gain=c.createGain();source.buffer=this.buffer;source.playbackRate.value=rate;
 const amp=.22*(.65+.35*this.load)*Math.min(2,.18/Math.max(.03,g.rms));
 const curve=new Float32Array(33);for(let j=0;j<curve.length;j++){const t=j/32*duration/hop;const n=duration/hop;const w=t<1?.5*(1-Math.cos(Math.PI*t)):t>n-1?.5*(1-Math.cos(Math.PI*(n-t))):1;curve[j]=amp*w/Math.max(1,n-1);}
 gain.gain.setValueCurveAtTime(curve,this.next,duration);source.connect(gain).connect(this.output);
 source.onended=()=>{source.disconnect();gain.disconnect();};source.start(this.next,g.offset,g.span);this.next+=hop;
 }
 }
}
