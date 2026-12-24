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

export function fixtureHousing(){
 const n=512,data=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const edge=Math.min(x,y,n-1-x,n-1-y),seam=edge<4,bevel=edge<12;
  const screw=[24,n-25].some(a=>[24,n-25].some(b=>(x-a)**2+(y-b)**2<36));
  const grain=((Math.imul(x+17,73856093)^Math.imul(y+31,19349663))>>>24)/255;
  const v=Math.round(screw?75:seam?68:bevel?160:135+12*grain+5*Math.sin(y*.35));
  data.set([v,v,v,255],(y*n+x)*4);
 }
 const t=new T.DataTexture(data,n,n);t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
export function fixtureHalo(color:number){
 const n=128,data=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=(x+.5)/n*2-1,v=(y+.5)/n*2-1,a=Math.max(0,1-u*u-v*v);data.set([255,255,255,Math.round(255*a*a*a*a)],(y*n+x)*4);}
 const map=new T.DataTexture(data,n,n);map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
 return new T.MeshBasicMaterial({map,color,transparent:true,opacity:.12,depthWrite:false,blending:T.AdditiveBlending});
}
