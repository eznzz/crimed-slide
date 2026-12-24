type Grain=[number,number,number];
type Track={name:string;file:string;grains:Grain[]};
type Ready=Track&{buffer:AudioBuffer;output:GainNode};
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
// Complementary raised-cosine windows: adjacent half-overlaps sum to unity.
const grainWindow=Float32Array.from({length:65},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/64));
const cutWindow=Float32Array.from(grainWindow,x=>x*.4);
const stockCutWindow=Float32Array.from(grainWindow,x=>x*.75);
const microWindow=Float32Array.from(grainWindow,x=>x*.5);
const microCutWindow=Float32Array.from(microWindow,x=>x*.75);
export class RecordedGrains{
 private next=0;private nextIdle=0;private tick=0;private limiting=false;private cursor=new Map<string,number>();private recent=new Map<string,number[]>();private tracks:Ready[]=[];private rpm=900;private load=0;private targetLoad=0;private lastMixTime=0;private active=false;private timer:number;
 private constructor(private ctx:AudioContext,private stock=false){this.timer=window.setInterval(()=>this.schedule(),15);}
 static async load(ctx:AudioContext,base:string,output:(name:string)=>AudioNode,stock=false){
 const r=await fetch(base+'grains.json');if(!r.ok)throw Error('Missing grain metadata');
 const data=await r.json() as {tracks:Track[]};
 const names=['engine_accel','engine_decel','engine_idle','exhaust_accel','exhaust_decel','exhaust_idle'];
 if(!Array.isArray(data.tracks)||data.tracks.length!==names.length||!names.every(name=>data.tracks.some(t=>t.name===name)))throw Error('Incomplete granular bank');
 const tracks=await Promise.all(data.tracks.map(async t=>{const r=await fetch(base+t.file);if(!r.ok)throw Error(t.file);const buffer=await ctx.decodeAudioData(await r.arrayBuffer());if(!t.grains.length||t.grains.some(g=>!g.every(Number.isFinite)||g[0]<0||g[1]<=0||g[2]<=0||g[0]+g[2]>buffer.duration+.001))throw Error('Invalid grains '+t.name);const gain=ctx.createGain();gain.gain.value=0;gain.connect(output(t.name.split('_')[0]));return {...t,buffer,output:gain};}));
 const player=new RecordedGrains(ctx,stock);player.tracks=tracks;return player;
 }
 update(rpm:number,load:number,active:boolean,rpmFraction:number){this.rpm=this.stock&&this.active?this.rpm+(rpm-this.rpm)*.18:rpm;this.targetLoad=clamp(load);this.active=active;this.limiting=load>.8&&rpmFraction>=.985;}
 dispose(){window.clearInterval(this.timer);for(const t of this.tracks)t.output.disconnect();}
 private schedule(){
 const c=this.ctx,now=c.currentTime;if(c.state!=='running'||!this.active){this.next=0;this.nextIdle=0;this.tick=0;this.load=0;this.lastMixTime=now;this.cursor.clear();this.recent.clear();for(const t of this.tracks)t.output.gain.setTargetAtTime(0,now,.025);return;}
 const dt=Math.max(0,Math.min(.1,now-this.lastMixTime));this.lastMixTime=now;this.load+=(this.targetLoad-this.load)*(1-Math.exp(-dt/(this.stock?.12:.045)));
 const run=clamp((this.rpm-950)/850);
 for(const t of this.tracks){const idle=t.name.endsWith('idle'),accel=t.name.endsWith('accel');const level=idle?Math.sqrt(1-run):Math.sqrt(run)*(accel?Math.sin(this.load*Math.PI/2):Math.cos(this.load*Math.PI/2));const engine=t.name.startsWith('engine');const trim=this.stock?(idle?(engine?.42:.55):(engine?.42:.55)):(idle?(engine?.68:.78):(engine?.65:.86+.16*this.load));t.output.gain.setTargetAtTime(level*trim,now,this.stock?.09:.035);}
 for(const idleClock of [false,true]){
 const hz=idleClock?Math.max(7.38,Math.min(7.41,this.rpm/120)):Math.max(16.92,Math.min(56.44,this.rpm/120)),period=1/hz;
 let next=idleClock?this.nextIdle:this.next;
 if(next<now)next=now+.015;
 while(next<now+.075){const cut=!idleClock&&this.limiting&&this.tick%7>=4;for(const t of this.tracks){const idle=t.name.endsWith('idle');if(idle!==idleClock||idle&&run>.999||!idle&&run<.001)continue;
 if(!idle&&(t.name.endsWith('accel')?this.load<.005:this.load>.995))continue;
 let index=0;for(let i=1;i<t.grains.length;i++)if(Math.abs(t.grains[i][1]-hz)<Math.abs(t.grains[index][1]-hz))index=i;
 const previous=this.cursor.get(t.name);if(previous!==undefined){const tolerance=Math.max(.35,hz*.025);for(let step=1;step<=t.grains.length;step++){const candidate=(previous+step)%t.grains.length;if(Math.abs(t.grains[candidate][1]-hz)<=Math.abs(t.grains[index][1]-hz)+tolerance){index=candidate;break;}}}
 if(!idle&&!this.stock){const history=this.recent.get(t.name)??[];const mid=clamp((this.rpm-1700)/300)*clamp((4700-this.rpm)/300);const focus=t.name.endsWith('accel')?clamp((this.rpm-2500)/300)*clamp((3800-this.rpm)/300):0;const tolerance=Math.max(.65,hz*(.055+.065*mid+.06*focus));const ranked=t.grains.map((g,i)=>({i,error:Math.abs(g[1]-hz)})).sort((a,b)=>a.error-b.error);const pool=ranked.filter(g=>g.error<=ranked[0].error+tolerance);const fresh=pool.filter(g=>!history.includes(g.i));const candidates=fresh.length?fresh:pool.filter(g=>history.lastIndexOf(g.i)<Math.max(1,history.length-Math.max(2,Math.floor(pool.length/2))));const eligible=candidates.length?candidates:pool;const distinct=eligible.filter(g=>g.i!==previous);const choices=distinct.length?distinct:eligible;const separated=choices.filter(g=>previous===undefined||Math.abs(g.i-previous)>2);const finalPool=focus>.5&&separated.length?separated:choices;const target= t.name.endsWith('accel')&&this.rpm>=2850&&this.rpm<=3700;if(target){const scored=pool.map(g=>{const start=t.grains[g.i][0];let penalty=0;for(let j=0;j<Math.min(24,history.length);j++){const old=history[history.length-1-j];const distance=Math.abs(start-t.grains[old][0]);penalty+=Math.max(0,1-distance/.18)*Math.exp(-j/9);}return {i:g.i,score:penalty+g.error/tolerance*.22+Math.random()*.18};}).sort((a,b)=>a.score-b.score);index=scored[0].i;}else index=finalPool[Math.floor(Math.random()*finalPool.length)].i;history.push(index);if(history.length>48)history.shift();this.recent.set(t.name,history);}
 if(this.stock&&!idle){const history=this.recent.get(t.name)??[];const nearest=Math.abs(t.grains[index][1]-hz);const pool=t.grains.map((g,i)=>({i,error:Math.abs(g[1]-hz)})).filter(g=>g.error<=nearest+Math.max(.5,hz*.075));let bestScore=Infinity;for(const g of pool){let score=g.error/Math.max(.5,hz*.075)*.35+Math.random()*.22;for(let j=0;j<history.length;j++){const distance=Math.abs(t.grains[g.i][0]-t.grains[history[history.length-1-j]][0]);score+=Math.max(0,1-distance/.12)*Math.exp(-j/16);}if(score<bestScore){bestScore=score;index=g.i;}}history.push(index);if(history.length>64)history.shift();this.recent.set(t.name,history);}
 this.cursor.set(t.name,index);const best=t.grains[index];
 // Match the actual two-grain sample span to two clock periods.
 const micro=this.stock&&!idle;const rate=best[2]/(2*period),duration=micro?period*.75:2*period;
 if(duration<.008)continue;
 const source=c.createBufferSource(),windowGain=c.createGain();source.buffer=t.buffer;source.playbackRate.value=rate;source.connect(windowGain).connect(t.output);
 const at=next;if(idle){windowGain.gain.setValueAtTime(0,at);windowGain.gain.linearRampToValueAtTime(1,at+duration*.5);windowGain.gain.linearRampToValueAtTime(0,at+duration);}else{windowGain.gain.setValueCurveAtTime(micro?(cut?microCutWindow:microWindow):(cut?(this.stock?stockCutWindow:cutWindow):grainWindow),at,duration);}source.onended=()=>{source.disconnect();windowGain.disconnect();};const offset=micro?best[0]+Math.random()*Math.max(0,best[2]-duration*rate):best[0];source.start(at,offset,duration*rate);
 }if(!idleClock)this.tick=this.limiting?this.tick+(this.stock?.1875:1):0;next+=this.stock&&!idleClock?period*.1875:period;}
 if(idleClock)this.nextIdle=next;else this.next=next;
 }
 }
}
