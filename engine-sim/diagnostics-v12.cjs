const fs=require('fs'),{performance}=require('perf_hooks');
const w=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('dist/synthesis/sr20det.wasm')),{}).exports;
w._initialize();const rate=48000,n=128,p=w.malloc(n*8*4),dir='engine-audio-diagnostics';fs.mkdirSync(dir,{recursive:true});
const names=['mix','combustion','block','manifold','tailpipe','mechanical','intake','body'];
for(const [rpm,load] of [[813,.2],[850,0],[850,.2],[1500,.3],[3000,.8],[4500,.8],[6000,1],[7500,1],[3000,0],[4500,0],[6000,0],[3600,.8],[5550,.8]]){
 const h=w.sr20_create(rate),out=names.map(()=>Buffer.alloc(44+rate*2*4));let maxError=0,ms=0;
 for(const f of out){f.write('RIFF');f.writeUInt32LE(f.length-8,4);f.write('WAVEfmt ',8);f.writeUInt32LE(16,16);f.writeUInt16LE(3,20);f.writeUInt16LE(1,22);f.writeUInt32LE(rate,24);f.writeUInt32LE(rate*4,28);f.writeUInt16LE(4,32);f.writeUInt16LE(32,34);f.write('data',36);f.writeUInt32LE(f.length-44,40);}
 for(let b=0;b<1125;b++){const t=performance.now();if(w.sr20_render_sources(h,p,n,rpm,load,0)!==n)throw Error('source render failed');ms+=performance.now()-t;const x=new Float32Array(w.memory.buffer,p,n*8);for(let i=0;i<n;i++){let sum=0;for(let j=0;j<8;j++){const v=x[j*n+i];if(!Number.isFinite(v))throw Error('nonfinite');if(j)sum+=v;if(b>=375)out[j].writeFloatLE(v,44+((b-375)*n+i)*4);}maxError=Math.max(maxError,Math.abs(sum-x[i]));}}
 for(let j=0;j<8;j++)fs.writeFileSync(dir+'/'+rpm+'-'+load+'-'+names[j]+'.wav',out[j]);console.log(JSON.stringify({rpm,load,meanBlockMs:ms/1125,maxError}));w.sr20_destroy(h);
}w.free(p);
