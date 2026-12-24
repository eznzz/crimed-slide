// Independent harmonic-table engine and resonant exhaust synthesis.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const tau=t=>1-Math.exp(-1/(sampleRate*t));
const N=1024;
class Resonator {
 constructor(hz,decay){const a=2*Math.PI*hz/sampleRate,r=Math.exp(-1/(sampleRate*decay));this.a=2*r*Math.cos(a);this.b=r*r;this.y=0;this.z=0;}
 step(x){const v=x+this.a*this.y-this.b*this.z;this.z=this.y;this.y=v;return v;}
}
class Motor extends AudioWorkletProcessor {
 static get parameterDescriptors(){return [{name:'rpm',defaultValue:900,minValue:0,maxValue:10000},{name:'load',defaultValue:0,minValue:0,maxValue:1},{name:'cut',defaultValue:0,minValue:0,maxValue:1}];}
 constructor(options){super();const profile=options?.processorOptions||{};this.cylinders=profile.cylinders===4?4:profile.cylinders===8?8:6;this.rotary=profile.rotary===true;this.maxRpm=profile.maxRpm||7600;const tone=profile.tone||1,exhaust=profile.exhaust||1;this.phase=0;this.rpm=900;this.load=0;this.seed=173;this.air=0;this.dc=0;this.tail=0;this.lastPort=-1;this.portCount=0;this.delay=new Float32Array(Math.round(sampleRate*.013));this.pos=0;
 this.res=[new Resonator(78*exhaust,.018),new Resonator(126*exhaust,.012),new Resonator(174*exhaust,.009),new Resonator(290*exhaust,.006)];
 this.anchors=Array.from({length:18},(_,i)=>850+i*(this.maxRpm-850)/17);
 this.tables=this.anchors.map(rpm=>{const low=new Float32Array(N+1),high=new Float32Array(N+1),v=(rpm-850)/(this.maxRpm-850);for(let h=1;h<=18;h++){const order=h<=12?h:12+(h-12)*this.cylinders;const primary=order%this.cylinders===0;const amp=(primary?.21:.045)*(1+.45*v)/(1+order*.075/tone)*(primary?1: .6+v);const phase=order*.71+Math.sin(order*1.9)+(this.rotary?Math.sin(order*.8)*.6:0);for(let i=0;i<N;i++){const value=amp*Math.sin(2*Math.PI*order*i/N+phase);(order<=this.cylinders?low:high)[i]+=value;}}low[N]=low[0];high[N]=high[0];return {low,high};});}
 process(_,outputs,p){const l=outputs[0][0],r=outputs[0][1]||l;if(!l)return true;const rk=tau(.025),lk=tau(.045),ak=tau(.001),dk=tau(.015),tk=tau(.0007);const val=(a,i)=>a.length===1?a[0]:a[i];
 for(let i=0;i<l.length;i++){this.rpm+=rk*(val(p.rpm,i)-this.rpm);const cut=val(p.cut,i);this.load+=lk*(val(p.load,i)*(1-.85*cut)-this.load);this.phase=(this.phase+this.rpm/120/sampleRate)%1;const port=Math.floor(this.phase*this.cylinders);let hit=0;if(port!==this.lastPort){this.lastPort=port;this.portCount++;hit=(cut>.5&&this.portCount%3!==0?0:1)*(.35+.65*this.load);}
 const a=clamp((this.rpm-850)/(this.maxRpm-850)*17,0,17),j=Math.min(16,Math.floor(a)),w=a-j,x=this.phase*N,k=Math.floor(x),f=x-k;const read=t=>t[k]+f*(t[k+1]-t[k]);const A=this.tables[j],B=this.tables[j+1];const low=read(A.low)*(1-w)+read(B.low)*w,high=read(A.high)*(1-w)+read(B.high)*w;
 this.seed=(Math.imul(this.seed,1664525)+1013904223)|0;this.air+=ak*(this.seed/2147483648-this.air);const engine=(low+high*(.35+.65*this.load))*(.4+.6*this.load)+this.air*.035*this.load;
 const pipe=this.res.reduce((s,z,n)=>s+z.step(hit*(n%2===port%2?1:.4))*(.008+n*.002),0);this.tail+=tk*(pipe-this.tail);const raw=engine+this.tail*.65;this.dc+=dk*(raw-this.dc);const dry=raw-this.dc,echo=this.delay[this.pos];this.delay[this.pos]=dry;this.pos=(this.pos+1)%this.delay.length;const soft=x=>x/(1+.5*Math.abs(x));l[i]=soft(dry+.09*echo);r[i]=soft(dry-.06*echo);
 }return true;}
}
registerProcessor('crimed-motor',Motor);
