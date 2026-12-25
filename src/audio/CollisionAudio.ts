import {worldMix} from './WorldMix';
const unit=(x:number)=>Number.isFinite(x)?Math.max(0,Math.min(1,x)):0;
export class CollisionAudio{
 private gong?:AudioBuffer;private tomb?:AudioBuffer;private lastImpact=-10;private lastContact=-10;private strength=0;private next=0;private gain:GainNode;private pan:StereoPannerNode;private voices=0;
 constructor(private c:AudioContext,private out:AudioNode,base:string){
 this.gain=c.createGain();this.gain.gain.value=0;this.pan=c.createStereoPanner();this.gain.connect(this.pan).connect(out);
 void this.load(base+'audio/collisions/metalgong.wav').then(b=>this.gong=b);
 void this.load(base+'audio/collisions/tomb.wav').then(b=>this.tomb=b);
 }
 private async load(url:string){try{const r=await fetch(url);if(!r.ok)throw Error(String(r.status));return await this.c.decodeAudioData(await r.arrayBuffer());}catch(e){console.warn('Collision audio unavailable',url,e);return undefined;}}
 impact(speed:number,side=0){const t=this.c.currentTime;if(speed<.5||t-this.lastImpact<.12||this.voices>=6)return;this.lastImpact=t;this.voices++;
 const s=unit(speed/15),pan=this.c.createStereoPanner(),g=this.c.createGain(),o=this.c.createOscillator();pan.pan.value=side*.65;pan.connect(this.out);g.connect(pan);o.type='sine';o.frequency.setValueAtTime(95-35*s,t);o.frequency.exponentialRampToValueAtTime(35,t+.18);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(worldMix.collision*(.12+.55*s),t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+.22+.18*s);o.connect(g);o.start(t);o.stop(t+.42);
 let pending=1;const done=()=>{if(--pending===0){pan.disconnect();this.voices--;}};
 o.onended=()=>{o.disconnect();g.disconnect();done();};
 if(this.gong){pending++;const b=this.c.createBufferSource(),v=this.c.createGain();b.buffer=this.gong;b.playbackRate.value=1.15-.35*s;v.gain.value=worldMix.collision*(.10+.48*s);b.connect(v).connect(pan);b.start(t);b.onended=()=>{b.disconnect();v.disconnect();done();};}
 }
 contact(speed:number,side=0){if(speed<.5)return;this.lastContact=this.c.currentTime;this.strength=unit(speed/22);this.pan.pan.setTargetAtTime(side*.65,this.lastContact,.06);}
 update(active:boolean){const t=this.c.currentTime,on=active&&t-this.lastContact<.13;this.gain.gain.setTargetAtTime(on?worldMix.collision*this.strength:0,t,.055);if(!on||!this.tomb)return;if(this.next<t)this.next=t;while(this.next<t+.10){const b=this.c.createBufferSource(),g=this.c.createGain(),rate=.8+.45*this.strength+Math.random()*.08,span=Math.min(this.tomb.duration,.20+Math.random()*.24),duration=span/rate,start=this.next;b.buffer=this.tomb;b.playbackRate.value=rate;b.connect(g).connect(this.gain);g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(1,start+duration*.5);g.gain.linearRampToValueAtTime(0,start+duration);b.start(start,Math.random()*Math.max(0,this.tomb.duration-span),span);b.onended=()=>{b.disconnect();g.disconnect();};this.next+=Math.max(.02,duration*.5);}}
}
