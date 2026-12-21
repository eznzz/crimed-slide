class Motor extends AudioWorkletProcessor {
 static get parameterDescriptors(){return [{name:'rpm',defaultValue:900,minValue:0,maxValue:8000},{name:'load',defaultValue:0,minValue:0,maxValue:1},{name:'cut',defaultValue:0,minValue:0,maxValue:1}];}
 constructor(){super();this.phase=0;this.pulse=0;this.count=0;this.body=0;this.pipe=0;this.prev=0;this.seed=12345;}
 process(inputs,outputs,p){const out=outputs[0][0];if(!out)return true;
 for(let i=0;i<out.length;i++){const rpm=p.rpm.length===1?p.rpm[0]:p.rpm[i],load=p.load.length===1?p.load[0]:p.load[i],cut=p.cut.length===1?p.cut[0]:p.cut[i];const hz=rpm/30;this.phase+=hz/sampleRate;if(this.phase>=1){this.phase-=1;this.count++;this.pulse=(cut>.5&&this.count%3!==0)?0:1;}
 this.seed=(Math.imul(this.seed,1664525)+1013904223)|0;const noise=this.seed/2147483648;
 const q=this.phase;const fire=this.pulse*(Math.exp(-q*13)-Math.exp(-q*95))*(.28+.72*load);
 const wave=fire+.10*this.pulse*Math.sin(q*2*Math.PI)+noise*fire*.15;
 this.body+=.065*(wave-this.body);this.pipe+=.18*(wave-this.pipe);
 const signal=(wave-this.body)*.65+(this.pipe-this.body)*.9+this.body*.25;
 out[i]=Math.tanh(signal*2.4)*.65;
 }return true;}
}
registerProcessor('crimed-motor',Motor);
