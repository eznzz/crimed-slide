import {targetAudio} from './AudioParamCache';
import {loadAudio} from './AudioCache';
import {worldMix} from './WorldMix';
export const impactBank = ["fb_hard01.wav","fb_hard03.wav","fb_hard08.wav","fb_med01.wav","fb_med03.wav","fb_med04.wav","fb_soft01.wav","fb_soft03.wav","fb_soft04.wav","side_hard01.wav","side_hard02.wav","side_hard03.wav","side_med01.wav","side_med02.wav","side_med03.wav","side_soft01.wav","side_soft02.wav","side_soft03.wav"] as const;
export function impactGroup(speed:number,side:number){return (side===0?'fb':'side')+'_'+(speed<3?'soft':speed<8?'med':'hard');}
export class CollisionAudio{
 readonly ready:Promise<void>;
 private bank=new Map<string,AudioBuffer>();private gong?:AudioBuffer;private tomb?:AudioBuffer;private metal?:AudioBuffer;private lastImpact=-10;private lastContact=-10;private scrape?:AudioBufferSourceNode;private gain:GainNode;private voices=0;private impactGain:GainNode;private last=new Map<string,string>();
 constructor(private c:AudioContext,private out:AudioNode,base:string){this.gain=c.createGain();this.gain.gain.value=0;this.gain.connect(out);this.impactGain=c.createGain();this.impactGain.gain.value=worldMix.collision;this.impactGain.connect(out);const url=base+'audio/collisions/';this.ready=Promise.all([...impactBank.map(name=>loadAudio(c,url+name).then(b=>{if(b)this.bank.set(name,b);})),loadAudio(c,url+'metalgong.wav').then(b=>this.gong=b),loadAudio(c,url+'tomb.wav').then(b=>this.tomb=b),loadAudio(c,url+'sp_sidemetal.wav').then(b=>this.metal=b)]).then(()=>{});}

 diagnostics(){return {impactVoices:this.voices,scrapeActive:!!this.scrape};}
 impact(speed:number,side=0){const t=this.c.currentTime;if(!Number.isFinite(speed)||speed<.5||t-this.lastImpact<.25||this.voices>=4)return;const group=impactGroup(speed,side),all=impactBank.filter(n=>n.startsWith(group)&&this.bank.has(n)),fresh=all.filter(n=>n!==this.last.get(group)),choices=fresh.length?fresh:all,name=choices[Math.floor(Math.random()*choices.length)],buffer=name?this.bank.get(name):this.gong;if(!buffer)return;if(name)this.last.set(group,name);this.lastImpact=t;this.voices++;const b=this.c.createBufferSource();b.buffer=buffer;b.connect(this.impactGain);b.onended=()=>{b.disconnect();this.voices--;};b.start();}
 contact(speed:number,_side=0){if(Number.isFinite(speed)&&speed>=.5)this.lastContact=this.c.currentTime;}
 update(active:boolean){const t=this.c.currentTime,on=active&&t-this.lastContact<.13;targetAudio(this.gain.gain,on?worldMix.collision*.07:0,t,.055);const buffer=this.metal??this.tomb;if(on&&buffer&&!this.scrape){const b=this.c.createBufferSource();b.buffer=buffer;b.loop=true;b.connect(this.gain);b.start();this.scrape=b;}else if(!on&&this.scrape){const b=this.scrape;this.scrape=undefined;b.stop();b.disconnect();}}
}
