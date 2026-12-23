import * as T from 'three';
export const trafficPaintSource=new WeakMap<T.Material,T.MeshStandardMaterial>();
const neutralMaps=new WeakMap<T.Texture,T.Texture>();
function neutralizeBodyPaint(map:T.Texture){
 const cached=neutralMaps.get(map);if(cached)return cached;
 const image=map.image;if(typeof document==='undefined'||!image?.width||!image?.height)return map;
 try{const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const ctx=canvas.getContext('2d');if(!ctx)return map;ctx.drawImage(image,0,0);const data=ctx.getImageData(0,0,canvas.width,canvas.height);
 for(let i=0;i<data.data.length;i+=4){const r=data.data[i],g=data.data[i+1],b=data.data[i+2];const hi=Math.max(r,g,b),lo=Math.min(r,g,b);if(hi-lo>12&&hi>lo*1.15){const y=Math.min(255,Math.round(hi*.85+lo*.15));data.data[i]=data.data[i+1]=data.data[i+2]=y;}}
 ctx.putImageData(data,0,0);const copy=map.clone();copy.image=canvas;copy.needsUpdate=true;neutralMaps.set(map,copy);return copy;}catch{return map;}
}
// Exact allowlist: preserve texture maps, trim, glass and shared source materials.
export function paintTrafficBody(root:T.Object3D,names:readonly string[],color:string){
 const allowed=new Set(names.map(n=>n.toLowerCase())),copies=new Map<T.Material,T.Material>();
 root.traverse(o=>{if(!(o instanceof T.Mesh))return;const paint=(m:T.Material)=>{if(!(m instanceof T.MeshStandardMaterial)||!(allowed.has(m.name.toLowerCase().replace(/_\d+$/,''))||allowed.has(m.name.toLowerCase())||(!allowed.size&&/body|carpaint|car_paint|exterior.paint|bonnet|hood.paint/i.test(m.name)&&!/glass|window|light|lamp|trim|rubber|chrome|interior|wheel|tire|tyre/i.test(m.name)))||m.transparent||m.alphaTest>0)return m;let copy=copies.get(m);if(!copy){const v=m.clone();v.color.set(color);if(/^(Untitled0011Mtl|Jzs1610011_diff)(?:_\d+)?$/i.test(m.name)){if(v.map){const neutral=neutralizeBodyPaint(v.map);v.map=neutral===v.map?null:neutral;}v.vertexColors=false;}trafficPaintSource.set(v,m);copy=v;copies.set(m,copy);}return copy;};o.material=Array.isArray(o.material)?o.material.map(paint):paint(o.material);});
 return copies.size;
}
