export type LayerSpec={file:string;rpm:number};
export function weights(rpm:number,centers:number[]):number[]{
 const w=centers.map(()=>0);if(!w.length)return w;
 if(rpm<=centers[0]){w[0]=1;return w;}
 for(let i=1;i<centers.length;i++)if(rpm<=centers[i]){const x=Math.log(rpm/centers[i-1])/Math.log(centers[i]/centers[i-1]);w[i-1]=Math.cos(x*Math.PI/2);w[i]=Math.sin(x*Math.PI/2);return w;}
 w[w.length-1]=1;return w;
}
export const playbackRate=(rpm:number,anchor:number)=>Math.max(.55,Math.min(3.2,1.35*rpm/anchor));
export function smoothLoop(input:Float32Array,overlap:number):Float32Array{
 const n=Math.min(Math.floor(input.length/4),Math.max(0,Math.floor(overlap)));
 if(n<2)return input.slice();
 const out=input.slice(n);
 for(let i=0;i<n;i++){const x=i/(n-1),w=.5-.5*Math.cos(Math.PI*x);out[out.length-n+i]=input[input.length-n+i]*(1-w)+input[i]*w;}
 return out;
}
