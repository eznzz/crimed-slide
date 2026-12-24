type Grain=[number,number,number];
type Track={name:string;file:string;grains:Grain[]};
type Ready=Track&{buffer:AudioBuffer;output:GainNode};
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export class RecordedGrains{
 private next=0;private tracks:Ready[]=[];private rpm=900;private load=0;private active=false;private timer:number;
 private constructor(private ctx:AudioContext){this.timer=window.setInterval(()=>this.schedule(),15);}
 static async load(ctx:AudioContext,base:string,output:(name:string)=>AudioNode){
 const r=await fetch(base+'grains.json');if(!r.ok)throw Error('Missing grain metadata');
 const data=await r.json() as {tracks:Track[]};
 const tracks=await Promise.all(data.tracks.map(async t=>{const r=await fetch(base+t.file);if(!r.ok)throw Error(t.file);const buffer=await ctx.decodeAudioData(await r.arrayBuffer());if(!t.grains.length||t.grains.some(g=>g[0]<0||g[1]<=0||g[2]<=0||g[0]+g[2]>buffer.duration+.001))throw Error('Invalid grains '+t.name);const gain=ctx.createGain();gain.gain.value=0;gain.connect(output(t.name.split('_')[0]));return {...t,buffer,output:gain};}));
 const player=new RecordedGrains(ctx);player.tracks=tracks;return player;
 }
 update(rpm:number,load:number,active:boolean){this.rpm=rpm;this.load=load;this.active=active;}
 dispose(){window.clearInterval(this.timer);for(const t of this.tracks)t.output.disconnect();}
 private schedule(){
 const c=this.ctx,now=c.currentTime;if(c.state!=='running'||!this.active){this.next=0;for(const t of this.tracks)t.output.gain.setTargetAtTime(0,now,.025);return;}
 const hz=Math.max(6,Math.min(75,this.rpm/120)),period=1/hz,run=clamp((this.rpm-950)/850);
 for(const t of this.tracks){const idle=t.name.endsWith('idle'),accel=t.name.endsWith('accel');const level=idle?Math.sqrt(1-run):Math.sqrt(run)*(accel?Math.sin(this.load*Math.PI/2):Math.cos(this.load*Math.PI/2));t.output.gain.setTargetAtTime(level*(t.name.startsWith('engine')?.42:.55),now,.035);}
 if(this.next<now+.005)this.next=now+.015;
 while(this.next<now+.075){for(const t of this.tracks){const idle=t.name.endsWith('idle');if(idle&&run>.999||!idle&&run<.001)continue;
 let best=t.grains[0];for(const g of t.grains)if(Math.abs(g[1]-hz)<Math.abs(best[1]-hz))best=g;
 const rate=Math.max(.4,Math.min(2.5,hz/best[1])),duration=Math.min(period*2,best[2]/rate);
 if(duration<.008)continue;
 const source=c.createBufferSource(),windowGain=c.createGain();source.buffer=t.buffer;source.playbackRate.value=rate;source.connect(windowGain).connect(t.output);
 const at=this.next;windowGain.gain.setValueAtTime(0,at);windowGain.gain.linearRampToValueAtTime(1,at+duration*.5);windowGain.gain.linearRampToValueAtTime(0,at+duration);source.onended=()=>{source.disconnect();windowGain.disconnect();};source.start(at,best[0],duration*rate);
 }this.next+=period;}
 }
}
