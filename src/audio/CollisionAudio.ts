import {worldMix} from './WorldMix';
const unit=(x:number)=>Number.isFinite(x)?Math.max(0,Math.min(1,x)):0;
export class CollisionAudio{
 private bank:AudioBuffer[][]=[[],[],[]];private lastVariant=[-1,-1,-1];private gong?:AudioBuffer;private tomb?:AudioBuffer;private lastImpact=-10;private duckUntil=-10;private gongOffset=0;private gongLevel=1;private lastContact=-10;private strength=0;private next=0;private gain:GainNode;private pan:StereoPannerNode;private voices=0;
 constructor(private c:AudioContext,private out:AudioNode,base:string){
 this.gain=c.createGain();this.gain.gain.value=0;this.pan=c.createStereoPanner();this.gain.connect(this.pan).connect(out);
 void this.load(base+'audio/collisions/metalgong.wav').then(b=>{this.gong=b;if(!b)return;const x=b.getChannelData(0);let peak=0;for(let i=0;i<x.length;i++)peak=Math.max(peak,Math.abs(x[i]));let onset=0;while(onset<x.length-1&&Math.abs(x[onset])<peak*.12)onset++;this.gongOffset=Math.max(0,onset/b.sampleRate-.008);this.gongLevel=Math.min(5,.85/Math.max(.01,peak));});
 void this.load(base+'audio/collisions/tomb.wav').then(b=>this.tomb=b);
 void this.loadBank(base);
 }
 private async load(url:string){try{const r=await fetch(url);if(!r.ok)throw Error(String(r.status));return await this.c.decodeAudioData(await r.arrayBuffer());}catch(e){console.warn('Collision audio unavailable',url,e);return undefined;}}
 private async loadBank(base:string){await Promise.all(this.bank.map(async (group,tier)=>{const label=['light','medium','heavy'][tier];const samples=await Promise.all([1,2,3,4].map(i=>this.load(base+'audio/collisions/impact_'+label+'_'+i+'.wav')));group.push(...samples.filter((b):b is AudioBuffer=>!!b));}));}
 impact(speed:number,side=0){const t=this.c.currentTime;if(!Number.isFinite(speed)||speed<.5||t-this.lastImpact<.12||this.voices>=4)return;
 const s=Math.sqrt(unit(speed/12)),tier=speed<3?0:speed<8?1:2,group=this.bank[tier];if(!group.length&&!this.gong)return;
 this.lastImpact=t;this.duckUntil=t+.55;this.voices++;const pan=this.c.createStereoPanner();pan.pan.value=Math.max(-1,Math.min(1,side*.65));pan.connect(this.out);let pending=0;
 const play=(buffer:AudioBuffer,level:number,rate:number,offset:number,span:number)=>{const b=this.c.createBufferSource(),g=this.c.createGain();b.buffer=buffer;b.playbackRate.value=rate;g.gain.value=level;b.connect(g).connect(pan);pending++;b.onended=()=>{b.disconnect();g.disconnect();if(--pending===0){pan.disconnect();this.voices--;}};b.start(t,offset,span);};
 if(group.length){let k=Math.floor(Math.random()*group.length);if(group.length>1&&k===this.lastVariant[tier])k=(k+1)%group.length;this.lastVariant[tier]=k;play(group[k],worldMix.collision*(.65+1.65*s),.95+Math.random()*.1,0,Math.min(1.2,group[k].duration));}
 if(this.gong)play(this.gong,worldMix.collision*(.35+.9*s)*this.gongLevel,1.08-.28*s,this.gongOffset,Math.min(.85,this.gong.duration-this.gongOffset));
 }
 contact(speed:number,side=0){if(speed<.5)return;this.lastContact=this.c.currentTime;this.strength=unit(speed/22);this.pan.pan.setTargetAtTime(side*.65,this.lastContact,.06);}
 update(active:boolean){const t=this.c.currentTime,on=active&&t-this.lastContact<.13;this.gain.gain.setTargetAtTime(on?worldMix.collision*Math.pow(this.strength,1.4)*.07*(t<this.duckUntil?.03:1)*(.75+.25*Math.sin(t*7.3+Math.sin(t*2.1))):0,t,.055);if(!on||!this.tomb)return;if(this.next<t)this.next=t;while(this.next<t+.10){const b=this.c.createBufferSource(),g=this.c.createGain(),rate=.8+.45*this.strength+Math.random()*.08,span=Math.min(this.tomb.duration,.20+Math.random()*.24),duration=span/rate,start=this.next;b.buffer=this.tomb;b.playbackRate.value=rate;b.connect(g).connect(this.gain);g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(1,start+duration*.5);g.gain.linearRampToValueAtTime(0,start+duration);b.start(start,Math.random()*Math.max(0,this.tomb.duration-span),span);b.onended=()=>{b.disconnect();g.disconnect();};this.next+=Math.max(.02,duration*.5);}}
}
