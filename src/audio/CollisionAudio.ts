import {worldMix} from './WorldMix';
export class CollisionAudio{
 private gong?:AudioBuffer;private tomb?:AudioBuffer;private lastImpact=-10;private lastContact=-10;private scrape?:AudioBufferSourceNode;private gain:GainNode;private voices=0;
 constructor(private c:AudioContext,private out:AudioNode,base:string){this.gain=c.createGain();this.gain.gain.value=0;this.gain.connect(out);void this.load(base+'audio/collisions/metalgong.wav').then(b=>this.gong=b);void this.load(base+'audio/collisions/tomb.wav').then(b=>this.tomb=b);}
 private async load(url:string){try{const r=await fetch(url);if(!r.ok)throw Error(String(r.status));return await this.c.decodeAudioData(await r.arrayBuffer());}catch(e){console.warn('Collision audio unavailable',url,e);return undefined;}}
 impact(speed:number,_side=0){const t=this.c.currentTime;if(!this.gong||!Number.isFinite(speed)||speed<.5||t-this.lastImpact<.25||this.voices>=2)return;this.lastImpact=t;this.voices++;const b=this.c.createBufferSource(),g=this.c.createGain();b.buffer=this.gong;g.gain.value=worldMix.collision;b.connect(g).connect(this.out);b.onended=()=>{b.disconnect();g.disconnect();this.voices--;};b.start();}
 contact(speed:number,_side=0){if(speed>=.5)this.lastContact=this.c.currentTime;}
 update(active:boolean){const t=this.c.currentTime,on=active&&t-this.lastContact<.13;this.gain.gain.setTargetAtTime(on?worldMix.collision*.07:0,t,.055);if(on&&this.tomb&&!this.scrape){const b=this.c.createBufferSource();b.buffer=this.tomb;b.loop=true;b.connect(this.gain);b.start();this.scrape=b;}else if(!on&&this.scrape){const b=this.scrape;this.scrape=undefined;b.stop(t+.2);b.onended=()=>b.disconnect();}}
}
