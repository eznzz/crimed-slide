import * as T from 'three';
// Neutral procedural diffuser sprite; tint supplied by the fixture material.
export function fixtureDiffuser(){
 const n=128,data=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const edge=Math.min(x,y,n-1-x,n-1-y),rib=x%8===0||y%16===0;
  const v=Math.round((rib?220:255)*(.82+.18*Math.min(1,edge/5)));
  const i=(y*n+x)*4;data.set([v,v,v,255],i);
 }
 const t=new T.DataTexture(data,n,n);t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
