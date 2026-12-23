import * as T from 'three';
export const trafficPaintSource=new WeakMap<T.Material,T.MeshStandardMaterial>();
// Exact allowlist: preserve texture maps, trim, glass and shared source materials.
export function paintTrafficBody(root:T.Object3D,names:readonly string[],color:string,meshFilter?:(mesh:T.Mesh)=>boolean){
 const allowed=new Set(names.map(n=>n.toLowerCase())),copies=new Map<T.Material,T.Material>();
 root.traverse(o=>{if(!(o instanceof T.Mesh)||(meshFilter&&!meshFilter(o)))return;const paint=(m:T.Material)=>{if(!(m instanceof T.MeshStandardMaterial)||!(allowed.has(m.name.toLowerCase().replace(/_\d+$/,''))||allowed.has(m.name.toLowerCase())||(!allowed.size&&/body|carpaint|car_paint|exterior.paint|bonnet|hood.paint/i.test(m.name)&&!/glass|window|light|lamp|trim|rubber|chrome|interior|wheel|tire|tyre/i.test(m.name)))||m.transparent||m.alphaTest>0)return m;let copy=copies.get(m);if(!copy){const v=m.clone();v.color.set(color);trafficPaintSource.set(v,m);copy=v;copies.set(m,copy);}return copy;};o.material=Array.isArray(o.material)?o.material.map(paint):paint(o.material);});
 return copies.size;
}
