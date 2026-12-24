const assert = require('node:assert/strict');
const path = require('node:path');
const createModule = require(path.resolve(process.argv[2]));
// Hann-window FFT; report band energy without imposing uncalibrated tonal targets.
function spectrum(samples,rate,rpm){
 const N=16384,re=new Float64Array(N),im=new Float64Array(N);
 const mean=samples.slice(-N).reduce((a,b)=>a+b,0)/N;
 for(let i=0;i<N;i++)re[i]=(samples[samples.length-N+i]-mean)*(.5-.5*Math.cos(2*Math.PI*i/(N-1)));
 for(let i=1,j=0;i<N;i++){let bit=N>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j)[re[i],re[j]]=[re[j],re[i]];}
 for(let len=2;len<=N;len*=2)for(let i=0;i<N;i+=len)for(let j=0;j<len/2;j++){
  const a=i+j,b=a+len/2,t=-2*Math.PI*j/len,c=Math.cos(t),s=Math.sin(t),x=re[b]*c-im[b]*s,y=re[b]*s+im[b]*c;
  re[b]=re[a]-x;im[b]=im[a]-y;re[a]+=x;im[a]+=y;
 }
 const edges=[0,80,250,800,2500,8000,rate/2],bands=Array(6).fill(0);
 let total=0,dominant=1,harmonic=0;
 for(let k=1;k<N/2;k++){const hz=k*rate/N,p=re[k]**2+im[k]**2;total+=p;
  if(p>re[dominant]**2+im[dominant]**2)dominant=k;
  const b=edges.findIndex((v,i)=>i>0&&hz<v)-1;if(b>=0)bands[b]+=p;
  if(Math.abs(hz-Math.round(hz/(rpm/30))*(rpm/30))<=2*rate/N&&hz>=rpm/30-2*rate/N)harmonic+=p;
 }
 assert.ok(Number.isFinite(total)&&total>0);
 let sum=0,peak=0,saturated=0;for(const x of samples){sum+=x*x;peak=Math.max(peak,Math.abs(x));if(Math.abs(x)>.79)saturated++;}
 const rms=Math.sqrt(sum/samples.length);
 return {dominantHz:dominant*rate/N,bandFractions:bands.map(x=>x/total),harmonicFraction:harmonic/total,rms,peak,crestDb:20*Math.log10(peak/rms),nearSaturation:saturated/samples.length,dc:mean};
}
(async()=>{
 const m=await createModule();
 const n=128, ptr=m._malloc(n*4*4);
 try {
  // Measure render-only throughput after warmup; informational on shared CI runners.
  for(const rate of [44100,48000,96000]){
   const r=m._sr20_create(rate);assert.ok(r);
   try{
    for(let b=0;b<Math.ceil(rate/n);b++)assert.equal(m._sr20_render_stems(r,ptr,n,3500,.65,0),n);
    const blocks=Math.ceil(2*rate/n), times=[];
    for(let b=0;b<blocks;b++){
     const phase=b/blocks;
     const start=process.hrtime.bigint();
     const rendered=m._sr20_render_stems(r,ptr,n,850+6650*phase,.2+.8*phase,0);
     times.push(Number(process.hrtime.bigint()-start)/1e6);
     assert.equal(rendered,n);
    }
    const total=times.reduce((a,b)=>a+b,0),budget=1000*n/rate;
    times.sort((a,b)=>a-b);
    console.log(JSON.stringify({kind:'render-performance',rate,frames:blocks*n,meanMs:total/blocks,p95Ms:times[Math.floor(.95*(blocks-1))],maxMs:times[blocks-1],budgetMs:budget,realtimeFactor:blocks*budget/total,overBudget:times.filter(t=>t>budget).length}));
   }finally{m._sr20_destroy(r);}
  }
  // Independent, deterministic profile comparison at identical operating points.
  assert.equal(typeof m._sr20_set_exhaust_profile,'function');
  for(const [rpm,load] of [[850,0],[1500,.2],[3500,.65],[6500,1]]){
   const rate=48000, outputs=[];
   for(let profile=0;profile<3;profile++){
    const r=m._sr20_create(rate);assert.ok(r);
    try{
     assert.equal(m._sr20_set_exhaust_profile(r,-1),0);
     assert.equal(m._sr20_set_exhaust_profile(r,3),0);
     assert.equal(m._sr20_set_exhaust_profile(r,profile),1);
     const channels=[[],[],[],[]];
     for(let b=0;b<Math.ceil(rate*2/n);b++){
      assert.equal(m._sr20_render_stems(r,ptr,n,rpm,load,0),n);
      if(b*n>=rate)for(let j=0;j<4;j++)for(let i=0;i<n;i++){
       const x=m.HEAPF32[ptr/4+j*n+i];assert.ok(Number.isFinite(x)&&Math.abs(x)<=.80001);channels[j].push(x);
      }
     }
     const metrics=channels.map(x=>spectrum(x,rate,rpm));
     outputs.push(channels[1]);
     console.log(JSON.stringify({kind:'profile-calibration',profile,rate,rpm,load,metrics,mechanicalVsExhaustDb:20*Math.log10(metrics[3].rms/metrics[1].rms),presenceFraction:metrics[1].bandFractions.slice(2,4).reduce((a,b)=>a+b,0)}));
    }finally{m._sr20_destroy(r);}
   }
   for(let a=0;a<3;a++)for(let b=a+1;b<3;b++){
    let diff=0,energy=0;
    for(let i=0;i<outputs[a].length;i++){diff+=(outputs[a][i]-outputs[b][i])**2;energy+=outputs[a][i]**2;}
    assert.ok(energy>0&&diff/energy>1e-6,'exhaust profiles must produce distinct signals');
    console.log(JSON.stringify({kind:'profile-difference',rpm,load,a,b,relativeDifferenceDb:10*Math.log10(diff/energy)}));
   }
  }
  for(const rate of [44100,48000,96000]){
   const r=m._sr20_create(rate); assert.ok(r);
   try {
    for(const [rpm,load] of [[850,.2],[3000,.8],[7500,1],[850,0]]){
     let sum=0, peak=0, count=0;
     for(let b=0;b<Math.ceil(rate/n);b++){
      assert.equal(m._sr20_render(r,ptr,n,rpm,load),n);
      for(const x of m.HEAPF32.subarray(ptr/4,ptr/4+n)){
       assert.ok(Number.isFinite(x)&&Math.abs(x)<=.80001);
       if(b>Math.ceil(rate/n)/2){sum+=x*x;peak=Math.max(peak,Math.abs(x));count++;}
      }
     }
     const rms=Math.sqrt(sum/count); assert.ok(rms>1e-6);
     console.log({rate,rpm,load,rms,peak});
    }
    // Exhaust stem must retain the four-cylinder firing periodicity.
    for(const rpm of [1200,3000,6000]){
     const samples=[];
     for(let b=0;b<Math.ceil(rate*1.5/n);b++){
      assert.equal(m._sr20_render_stems(r,ptr,n,rpm,.65,0),n);
      if(b*n>rate*.75)for(let i=0;i<n;i++)samples.push(m.HEAPF32[ptr/4+n+i]);
     }
     const lag=Math.round(rate/(rpm/30));
     let energy=0,cross=0,delayed=0;
     for(let i=lag;i<samples.length;i++){const a=samples[i],b=samples[i-lag];energy+=a*a;delayed+=b*b;cross+=a*b;}
     assert.ok(energy>1e-8&&delayed>1e-8);
     console.log({rate,rpm,firingHz:rpm/30,periodCorrelation:cross/Math.sqrt(energy*delayed),exhaustSpectrum:spectrum(samples,rate,rpm)});
    }
    // Compare settled exhaust energy at identical RPM and different loads.
    for(const rpm of [1500,3500,5500]){
     const levels=[];
     for(const load of [.15,.5,1]){
      let sum=0,count=0;
      for(let b=0;b<Math.ceil(rate*1.5/n);b++){
       assert.equal(m._sr20_render_stems(r,ptr,n,rpm,load,0),n);
       if(b*n>rate)for(let i=0;i<n;i++){const x=m.HEAPF32[ptr/4+n+i];assert.ok(Number.isFinite(x));sum+=x*x;count++;}
      }
      levels.push(Math.sqrt(sum/count));
     }
     assert.ok(levels.every(x=>Number.isFinite(x)&&x>0));
     console.log({rate,rpm,loads:[.15,.5,1],exhaustRms:levels,fullVsLightDb:20*Math.log10(levels[2]/levels[0])});
    }
    // Measure each acoustic source and its relative level before browser gain staging.
    for(const [rpm,load] of [[850,0],[1500,.2],[3500,.65],[6500,1]]){
     const channels=[[],[],[],[]];
     for(let b=0;b<Math.ceil(rate*2/n);b++){
      assert.equal(m._sr20_render_stems(r,ptr,n,rpm,load,0),n);
      if(b*n>=rate)for(let j=0;j<4;j++)for(let i=0;i<n;i++)channels[j].push(m.HEAPF32[ptr/4+j*n+i]);
     }
     const metrics=channels.map(x=>spectrum(x,rate,rpm));
     console.log(JSON.stringify({kind:'stem-calibration',rate,rpm,load,channels:['mix','exhaust','intake','mechanical'],metrics,mechanicalVsExhaustDb:20*Math.log10(metrics[3].rms/metrics[1].rms),intakeVsExhaustDb:20*Math.log10(metrics[2].rms/metrics[1].rms)}));
    }
    // Paired deterministic render: isolate afterfire from ordinary combustion.
    const dry=m._sr20_create(rate),wet=m._sr20_create(rate);
    try{
     assert.ok(dry&&wet);
     let baseEnergy=0,basePeak=0,eventPeak=0,eventEnergy=0,count=0;
     for(let b=0;b<Math.ceil(rate*2.5/n);b++){
      const eventBlock=Math.ceil(rate*2/n);
      assert.equal(m._sr20_render_stems(dry,ptr,n,3500,.65,0),n);
      const baseline=Float32Array.from(m.HEAPF32.subarray(ptr/4+n,ptr/4+2*n));
      assert.equal(m._sr20_render_stems(wet,ptr,n,3500,.65,b===eventBlock?3:0),n);
      for(let i=0;i<n;i++){
       const x=m.HEAPF32[ptr/4+n+i],d=x-baseline[i];
       assert.ok(Number.isFinite(x)&&Math.abs(x)<=.80001);
       if(b<eventBlock)assert.equal(d,0);
       if(b>=eventBlock){baseEnergy+=baseline[i]**2;basePeak=Math.max(basePeak,Math.abs(baseline[i]));eventEnergy+=d*d;eventPeak=Math.max(eventPeak,Math.abs(d));count++;}
      }
     }
     assert.ok(eventEnergy>1e-8&&baseEnergy>1e-8);
     console.log(JSON.stringify({kind:'afterfire-calibration',rate,baseRms:Math.sqrt(baseEnergy/count),basePeak,eventPeak,eventRms:Math.sqrt(eventEnergy/count),eventVsEnginePeakDb:20*Math.log10(eventPeak/basePeak)}));
    }finally{if(dry)m._sr20_destroy(dry);if(wet)m._sr20_destroy(wet);}
    // Repeated throttle lifts, acceleration and deceleration without resetting state.
    for(let b=0;b<Math.ceil(rate*6/n);b++){
     const t=b*n/rate, cycle=t%2;
     const rpm=850+6650*(cycle<1?cycle:2-cycle);
     const load=cycle<1?1:0;
     assert.equal(m._sr20_render(r,ptr,n,rpm,load),n);
     for(const x of m.HEAPF32.subarray(ptr/4,ptr/4+n))
      assert.ok(Number.isFinite(x)&&Math.abs(x)<=.80001);
    }
    // Independent ignition cut while throttle remains open.
    for(let b=0;b<Math.ceil(rate*2/n);b++){
     const cut=(b%12)<5?1:0;
     assert.equal(m._sr20_render_control(r,ptr,n,7400,1,cut),n);
     for(const x of m.HEAPF32.subarray(ptr/4,ptr/4+n))
      assert.ok(Number.isFinite(x)&&Math.abs(x)<=.80001);
    }
    const energy=[0,0,0,0];
    for(let b=0;b<Math.ceil(rate/n);b++){
     assert.equal(m._sr20_render_stems(r,ptr,n,3500,.8,0),n);
     for(let j=0;j<4;j++)for(let i=0;i<n;i++){
      const x=m.HEAPF32[ptr/4+j*n+i];
      assert.ok(Number.isFinite(x)&&Math.abs(x)<=.80001);
      energy[j]+=x*x;
     }
    }
    for(const e of energy)assert.ok(e>1e-8);
    assert.equal(m._sr20_render_control(r,ptr,n,7400,1,NaN),0);
    assert.equal(m._sr20_render(r,ptr,128,NaN,.2),0);
    assert.equal(m._sr20_render(r,ptr,0,850,.2),0);
   } finally {m._sr20_destroy(r);}
  }
 } finally {m._free(ptr);}
})().catch(e=>{console.error(e);process.exitCode=1;});
