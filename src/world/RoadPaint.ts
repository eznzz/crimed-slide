import * as T from 'three';
export const hqSurface=()=>new URLSearchParams(location.search).get('hqSurface')!=='0';
export function hqTexture(name:string,srgb=true){
 const t=new T.TextureLoader().load(import.meta.env.BASE_URL+'textures/wangan_hq/'+name+'.webp',undefined,undefined,e=>console.error('Wangan HQ texture failed',name,e));
 t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.minFilter=T.LinearMipmapLinearFilter;return t;
}
export function roadPaint(arrow=false){
 if(hqSurface()){const map=hqTexture(arrow?'arrow':'line');if(arrow){map.wrapS=map.wrapT=T.ClampToEdgeWrapping;}return new T.MeshStandardMaterial({color:0xffffff,map,alphaTest:.35,roughness:.96,metalness:0,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});}

 const n=256,data=new Uint8Array(n*n*4);let seed=17;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<n*n;i++){const r=rand(),v=Math.round(185+70*rand());data.set([v,v,v,r<.075?0:255],i*4);}
 const map=new T.DataTexture(data,n,n);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(8,8);map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;
 return new T.MeshStandardMaterial({color:0xc4c4bf,map,alphaTest:.35,roughness:.96,metalness:0,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
}
