// Recorded PCM is used as a stochastic texture, not a repeating engine loop.
export async function loadMotorTexture(ctx:AudioContext,node:AudioWorkletNode,base:string){
 const response=await fetch(base+'engine-audio.json');if(!response.ok)throw Error('Missing engine manifest');
 const manifest=await response.json() as {layers:{file:string;rpm:number;start?:number;end?:number}[]};
 const layers=await Promise.all(manifest.layers.map(async spec=>{
 if(!/^[-\w]+\.wav$/.test(spec.file)||!Number.isFinite(spec.rpm)||spec.rpm<=0)throw Error('Invalid texture');
 const r=await fetch(base+spec.file);if(!r.ok)throw Error(spec.file);
 const b=await ctx.decodeAudioData(await r.arrayBuffer()),raw=b.getChannelData(0),x=raw.subarray(Math.max(0,Math.floor((spec.start??0)*b.sampleRate)),Math.min(raw.length,Math.floor((spec.end??b.duration)*b.sampleRate))),data=new Float32Array(x.length);
 if(x.length<256)throw Error('Texture segment too short');
 let mean=0;for(const v of x)mean+=v;mean/=x.length;let energy=0;for(let i=0;i<x.length;i++){data[i]=x[i]-mean;energy+=data[i]*data[i];}
 const gain=Math.min(1,.32/Math.sqrt(energy/Math.max(1,x.length)+1e-9));for(let i=0;i<data.length;i++)data[i]*=gain;
 return {rpm:spec.rpm,data};
 }));
 node.port.postMessage({layers},layers.map(l=>l.data.buffer));
}
