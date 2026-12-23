/** Identical Float32 intermediate and rounding; optimized path separates gutters. */
export function filterShadowTile(tile:Float32Array,blur:Float32Array,atlas:Uint8Array,n:number,ox:number,oy:number,optimized:boolean){
 for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){const i=y*128+x;blur[i]=(tile[i-1]+2*tile[i]+tile[i+1])*.25;}
 if(!optimized){for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*128+x,j=((oy+y)*512+ox+x)*4;atlas[j+3]=y===0||y===n-1||x===0||x===n-1?0:Math.round(255*(blur[i-128]+2*blur[i]+blur[i+128])*.25);}return;}
 for(let x=0;x<n;x++){atlas[(oy*512+ox+x)*4+3]=0;atlas[((oy+n-1)*512+ox+x)*4+3]=0;}
 for(let y=1;y<n-1;y++){let j=((oy+y)*512+ox)*4+3;atlas[j]=0;let i=y*128+1;for(let x=1;x<n-1;x++,i++){j+=4;atlas[j]=Math.round(255*(blur[i-128]+2*blur[i]+blur[i+128])*.25);}atlas[j+4]=0;}
}
