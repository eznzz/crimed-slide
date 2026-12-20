import * as T from 'three';
// Share only textures with identical decoded pixels and sampling state.
export class VehicleTexturePool{
 private entries=new Map<string,T.Texture>();
 private keys=new WeakMap<T.Texture,Promise<string|null>>();
 private async key(t:T.Texture):Promise<string|null>{
  const im=t.image;
  if(!im?.width||!im?.height||!globalThis.crypto?.subtle||t.isRenderTargetTexture||t instanceof T.CompressedTexture)return null;
  try{
   const c=document.createElement('canvas');c.width=im.width;c.height=im.height;
   const ctx=c.getContext('2d',{willReadFrequently:true});if(!ctx)return null;
   ctx.drawImage(im,0,0);
   const hash=await crypto.subtle.digest('SHA-256',ctx.getImageData(0,0,c.width,c.height).data);
   const digest=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
   return JSON.stringify([digest,im.width,im.height,t.colorSpace,t.mapping,t.channel,t.wrapS,t.wrapT,t.magFilter,t.minFilter,t.anisotropy,t.flipY,t.premultiplyAlpha,t.generateMipmaps,t.unpackAlignment,t.format,t.type,t.offset.toArray(),t.repeat.toArray(),t.center.toArray(),t.rotation,t.matrixAutoUpdate,t.matrix.elements]);
  }catch{return null;}
 }
 async share(root:T.Object3D){
  const materials=new Set<T.Material>();
  root.traverse(o=>{if(o instanceof T.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);});
  const retired=new Set<T.Texture>();
  for(const material of materials)for(const [slot,t] of Object.entries(material)){
   if(!(t instanceof T.Texture))continue;
   let pending=this.keys.get(t);if(!pending){pending=this.key(t);this.keys.set(t,pending);}
   const key=await pending;if(!key)continue;
   const existing=this.entries.get(key);
   if(!existing){this.entries.set(key,t);continue;}
   if(existing===t)continue;
   (material as unknown as Record<string,unknown>)[slot]=existing;material.needsUpdate=true;retired.add(t);
  }
  for(const t of retired)t.dispose();
  return retired.size;
 }
}
