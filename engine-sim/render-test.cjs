const assert = require('node:assert/strict');
const path = require('node:path');
const createModule = require(path.resolve(process.argv[2]));
(async()=>{
 const m=await createModule();
 const n=128, ptr=m._malloc(n*4*4);
 try {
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
     console.log({rate,rpm,firingHz:rpm/30,periodCorrelation:cross/Math.sqrt(energy*delayed)});
    }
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
