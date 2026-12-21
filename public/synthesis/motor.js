class Motor extends AudioWorkletProcessor {
 static get parameterDescriptors(){return [{name:'rpm',defaultValue:900,minValue:0,maxValue:8000},{name:'load',defaultValue:0,minValue:0,maxValue:1},{name:'cut',defaultValue:0,minValue:0,maxValue:1}];}
 constructor(){super();this.phase=0;this.count=0;this.pulse=0;this.seed=12345;this.body=0;this.exhaust=0;this.intake=0;this.dc=0;this.noiseLow=0;this.layers=[];this.grains=[];this.until=0;this.port.onmessage=e=>{if(Array.isArray(e.data.layers))this.layers=e.data.layers.filter(l=>l.data.length>256).sort((a,b)=>a.rpm-b.rpm);};}
 random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)|0;return (this.seed>>>0)/4294967296;}
 grain(rpm){if(!this.layers.length)return;let a=this.layers[0],b=a;for(const l of this.layers){b=l;if(l.rpm>=rpm)break;a=l;}const mix=a===b?0:Math.max(0,Math.min(1,(rpm-a.rpm)/(b.rpm-a.rpm)));const l=this.random()<mix?b:a;const rate=Math.max(.65,Math.min(1.6,rpm/l.rpm));const len=Math.min(Math.floor(sampleRate*(.045+.035*this.random())),Math.floor((l.data.length-2)/rate));if(len<32)return;const max=Math.max(0,l.data.length-2-len*rate),initial=this.random()*max;let pos=initial;const ref=this.grains.reduce((best,g)=>!best||Math.sin(Math.PI*g.age/g.len)**2>Math.sin(Math.PI*best.age/best.len)**2?g:best,null);if(ref){const n=Math.min(128,ref.len-ref.age,len);if(n>=32){let best=-Infinity;const radius=Math.min(2048,Math.ceil(sampleRate*20/Math.max(850,rpm)));for(let d=-radius;d<=radius;d+=4){const candidate=Math.max(0,Math.min(max,initial+d));let xy=0,xx=0,yy=0;for(let j=0;j<n;j+=4){const x=l.data[Math.floor(candidate+j*rate)],y=ref.data[Math.floor(ref.pos+j*ref.rate)];xy+=x*y;xx+=x*x;yy+=y*y;}const score=xy/Math.sqrt(xx*yy+1e-12);if(score>best){best=score;pos=candidate;}}}}this.grains.push({data:l.data,pos,rate,len,age:0});}
 process(inputs,outputs,p){const out=outputs[0][0];if(!out)return true;
 const bodyK=1-Math.exp(-2*Math.PI*180/sampleRate),exK=1-Math.exp(-2*Math.PI*520/sampleRate),inK=1-Math.exp(-2*Math.PI*1150/sampleRate),dcK=1-Math.exp(-2*Math.PI*22/sampleRate);
 for(let i=0;i<out.length;i++){const rpm=Math.max(0,p.rpm.length===1?p.rpm[0]:p.rpm[i]),load=p.load.length===1?p.load[0]:p.load[i],cut=p.cut.length===1?p.cut[0]:p.cut[i];this.phase+=rpm/20/sampleRate;if(this.phase>=1){this.phase-=1;this.count++;this.pulse=(cut>.5&&this.count%3!==0)?0:(.88+.24*this.random());}
 const q=this.phase,noise=this.random()*2-1,fire=this.pulse*(Math.exp(-q*7)-Math.exp(-q*38))*(.4+.6*load);
 this.body+=bodyK*(fire-this.body);this.exhaust+=exK*(fire-this.exhaust);this.noiseLow+=inK*(noise-this.noiseLow);this.intake+=inK*(fire*this.noiseLow-this.intake);
 if(--this.until<=0){this.grain(rpm);this.until=Math.floor(sampleRate*(.018+.012*this.random()));}
 let texture=0,weight=0;for(let j=this.grains.length-1;j>=0;j--){const g=this.grains[j],k=Math.floor(g.pos),f=g.pos-k,w=Math.sin(Math.PI*g.age/g.len)**2;texture+=(g.data[k]*(1-f)+g.data[k+1]*f)*w;weight+=w;g.pos+=g.rate;if(++g.age>=g.len)this.grains.splice(j,1);}
 texture/=Math.max(.5,weight);
 const synth=this.body*.65+(this.exhaust-this.body)*(.75+.4*load)+this.intake*.32;const signal=this.layers.length?texture*(1.15+.65*load)*(cut>.5?.82:1):synth;
 this.dc+=dcK*(signal-this.dc);out[i]=Math.max(-1,Math.min(1,(signal-this.dc)*1.5));
 }return true;}
}
registerProcessor('crimed-motor',Motor);
