// Original layered combustion, intake, mechanical and exhaust synthesis.
const profiles={
 elf:[4,.55,1.4,1,1.6],alphard:[6,.75,.8,0,.65],march:[4,1.2,.65,0,.55],leaf:[4,1,1,0,.1],
 '240sx':[6,1,1,1,0.8], '180sx':[4,1.15,.85,1,.9],s15:[6,.9,1.15,1,.85],
 ae86:[4,1.35,.8,0,.65],rx7:[4,1.5,1.1,1,.4],r34:[6,.85,1.2,1,.8],
 'stock-z432':[6,.98,.89,0,.65],
 'stock-ae86':[4,1.40,.81,0,.53],
 'stock-fc3s':[4,1.53,1.16,1,.43],
 'stock-s13':[4,1.20,.94,1,.70],
 'stock-nsx':[6,1.10,.88,0,.95],
 'stock-evo6':[4,1.32,.91,1,.77],
 'stock-s15':[4,1.25,1.02,1,.81],
 'stock-r34':[6,.90,1.11,1,.87],
 'stock-sti':[4,1.17,1.21,1,.92],
 'stock-m3':[8,.79,1.27,0,.75],
 'stock-abarth':[4,1.44,.72,1,.60],
 'stock-brz':[4,1.06,1.13,0,.71],
 lc500:[8,.7,1.4,0,.7],'911':[6,1.15,.9,0,1.1],gt3rs:[6,1.5,.85,0,1.3]
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
class Mode{constructor(hz,decay){const r=Math.exp(-1/(sampleRate*decay));this.a=2*r*Math.cos(2*Math.PI*hz/sampleRate);this.b=r*r;this.y=0;this.z=0;}step(x){const v=x+this.a*this.y-this.b*this.z;this.z=this.y;this.y=v;return v;}}
class Runner{constructor(ms){this.data=new Float32Array(Math.max(2,Math.round(sampleRate*ms/1000)));this.i=0;}step(x){const y=this.data[this.i];this.data[this.i]=x;this.i=(this.i+1)%this.data.length;return y;}}
const banks8=[0,1,0,0,1,0,1,1];
class Motor8 extends AudioWorkletProcessor{
 static get parameterDescriptors(){return [{name:'rpm',defaultValue:900,minValue:0,maxValue:10000},{name:'load',defaultValue:0,minValue:0,maxValue:1},{name:'cut',defaultValue:0,minValue:0,maxValue:1}];}
 constructor(o){super();const id=o.processorOptions?.id||'240sx';this.p=profiles[id]||profiles['240sx'];this.rotary=id==='rx7'||id==='stock-fc3s';this.flat=id==='911'||id==='gt3rs'||id==='stock-sti'||id==='stock-brz';this.phase=0;this.crank=0;this.rpm=900;this.load=0;this.boost=0;this.seed=123456;this.air=0;this.slow=0;this.dc=0;this.turboPhase=0;this.port=0;this.bank=0;this.fire=1;this.attack=0;this.release=0;this.bankA=0;this.bankB=0;this.bass=new Mode(105/this.p[2],.018);this.pulse=0;this.intake=0;this.pipe=[new Mode(72/this.p[2],.025),new Mode(145/this.p[2],.014),new Mode(285/this.p[2],.008)];this.runners=Array.from({length:this.rotary?2:this.p[0]},(_,i)=>new Runner((1.1+.19*(i%3)+.11*i)*this.p[2]));this.collectorA=new Mode(190/this.p[2],.009);this.collectorB=new Mode(230/this.p[2],.008);this.inlet=new Mode(420*this.p[1],.004);this.delay=new Float32Array(Math.max(1,Math.round(sampleRate*.009*this.p[2])));this.pos=0;}
 process(_,out,p){const l=out[0][0],r=out[0][1]||l;if(!l)return true;const k=t=>1-Math.exp(-1/(sampleRate*t)),kr=k(.025),kl=k(.04),kb=k(.25),ka=k(.0005),ks=k(.005),kd=k(.025),kat=k(.00035),kre=k(.0028),kbank=k(.003);const val=(a,i)=>a.length===1?a[0]:a[i];
 for(let i=0;i<l.length;i++){this.rpm+=kr*(val(p.rpm,i)-this.rpm);const cut=val(p.cut,i);this.load+=kl*(val(p.load,i)-this.load);this.boost+=kb*(this.p[3]*this.load*clamp((this.rpm-1700)/3500,0,1)-this.boost);
 const hz=this.rpm*(this.rotary?2:this.p[0]/2)/60;this.phase+=hz/sampleRate;let hit=0;if(this.phase>=1){this.phase-=1;this.port++;this.fire=cut>.5&&this.port%3!==0?0:1;hit=this.fire*(.25+.75*this.load)*(1+.12*Math.sin(this.port*2.39));this.bank=this.p[0]===8?banks8[this.port%8]:this.port%2;}
 this.crank=(this.crank+this.rpm/60/sampleRate)%1;this.seed=(Math.imul(this.seed,1664525)+1013904223)|0;const noise=this.seed/2147483648;this.air+=ka*(noise-this.air);this.slow+=ks*(noise-this.slow);
 this.pulse=this.pulse*.92+hit;this.intake=this.intake*.85+hit;
 this.attack+=kat*(hit-this.attack);this.release+=kre*(this.attack-this.release);const pressure=(this.attack-this.release)*2.8;const combustion=(Math.sin(2*Math.PI*this.phase)+.48*Math.sin(4*Math.PI*this.phase+.5)+.26*Math.sin(6*Math.PI*this.phase)+.12*Math.sin(8*Math.PI*this.phase+.8))*(.08+.16*this.load)*this.fire+pressure*.45;
 let a=0,b=0;const cylinder=this.port%this.runners.length;for(let j=0;j<this.runners.length;j++){const v=this.runners[j].step(j===cylinder?hit:0);if(this.p[0]===8?banks8[j]===0:j%2===0)a+=v;else b+=v;}const collector=this.collectorA.step(a)*.008+this.collectorB.step(b)*.008;const exhaust=this.pipe[0].step(a+b)*.009+this.pipe[1].step(a+b)*.012+this.pipe[2].step(a+b)*.013+collector;
 const intake=this.inlet.step(hit)*.008+(this.air-this.slow)*(.04+.12*this.load);
 const mechanical=(Math.sin(2*Math.PI*this.crank*2)+.4*Math.sin(2*Math.PI*this.crank*4))*.025*this.p[4]+(noise-this.air)*.014*this.p[4];
 this.turboPhase=(this.turboPhase+(650+2600*this.boost)/sampleRate)%1;const turbo=Math.sin(2*Math.PI*this.turboPhase)*.045*this.boost+(this.air-this.slow)*.06*this.boost;
 this.bankA+=kbank*(hit*(this.bank===0?1:0)-this.bankA);this.bankB+=kbank*(hit*(this.bank===1?1:0)-this.bankB);const exhaustBus=exhaust*.7+this.bass.step(a+b)*.003+this.pulse*.045;const intakeBus=intake+turbo;const mechanicalBus=combustion+mechanical;const raw=mechanicalBus+exhaustBus+intakeBus;for(let j=1;j<out.length;j++){const v=j===1?exhaustBus:j===2?intakeBus:mechanicalBus;for(const channel of out[j])channel[i]=v/(1+Math.abs(v));}this.dc+=kd*(raw-this.dc);const dry=raw-this.dc,echo=this.delay[this.pos];this.delay[this.pos]=dry;this.pos=(this.pos+1)%this.delay.length;const soft=x=>x/(1+Math.abs(x));const stereo=(this.flat||this.p[0]===8)?(this.bankA-this.bankB)*.12:0;l[i]=soft(dry+.12*echo+stereo);r[i]=soft(dry+(this.flat?-.10:.07)*echo-stereo);
 }return true;}
}
registerProcessor('crimed-motor-v8',Motor8);
