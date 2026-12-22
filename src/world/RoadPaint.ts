import * as T from 'three';
export function roadPaint(){
 const n=256,data=new Uint8Array(n*n*4);let seed=17;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<n*n;i++){const r=rand(),v=Math.round(185+70*rand());data.set([v,v,v,r<.075?0:255],i*4);}
 const map=new T.DataTexture(data,n,n);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(8,8);map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;
 return new T.MeshStandardMaterial({color:0xc4c4bf,map,alphaTest:.35,roughness:.96,metalness:0,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
}
