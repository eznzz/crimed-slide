import * as T from 'three';
/** Independent concrete microstructure; existing albedo and lighting stay intact. */
export function concreteMicrostructure(){
 const n=128,normal=new Uint8Array(n*n*4),rough=new Uint8Array(n*n*4),h=new Float32Array(n*n);
 let seed=81237;
 for(let i=0;i<h.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;h[i]=(seed>>>24)/255;}
 const at=(x:number,y:number)=>h[((y+n)%n)*n+(x+n)%n];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4,v=at(x,y),q=new T.Vector3((at(x-1,y)-at(x+1,y))*.12,(at(x,y-1)-at(x,y+1))*.12,1).normalize();
  normal.set([Math.round(127.5*(q.x+1)),Math.round(127.5*(q.y+1)),Math.round(127.5*(q.z+1)),255],i);
  const r=Math.round(255*(.78+.2*v));rough.set([r,r,r,255],i);
 }
 const texture=(data:Uint8Array)=>{const t=new T.DataTexture(data,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,2);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;};
 return {normalMap:texture(normal),roughnessMap:texture(rough)};
}
