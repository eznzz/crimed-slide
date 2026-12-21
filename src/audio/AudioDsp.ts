export const clamp01=(v:number)=>Math.max(0,Math.min(1,v));
export const RPM_CENTERS=[1200,3500,6200] as const;
export function rpmWeights(rpm:number):number[]{
 const x=Math.max(RPM_CENTERS[0],Math.min(RPM_CENTERS[2],rpm));
 const i=x<=RPM_CENTERS[1]?0:1;
 const t=(x-RPM_CENTERS[i])/(RPM_CENTERS[i+1]-RPM_CENTERS[i]);
 const w=[0,0,0];w[i]=Math.cos(t*Math.PI/2);w[i+1]=Math.sin(t*Math.PI/2);return w;
}
// Overlap the end with the beginning; the new wrap joins adjacent original samples.
export function seamlessLoop(input:Float32Array,overlap:number):Float32Array{
 const n=Math.min(Math.floor(overlap),Math.floor(input.length/3));
 if(n<2)return input.slice();
 const out=input.slice(n);const start=out.length-n;
 for(let i=0;i<n;i++){const t=i/(n-1),w=.5-.5*Math.cos(Math.PI*t);out[start+i]=input[input.length-n+i]*(1-w)+input[i]*w;}
 return out;
}
