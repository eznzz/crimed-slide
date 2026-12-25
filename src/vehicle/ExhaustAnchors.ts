import * as T from 'three';
// Measure terminal geometry in body-local coordinates, not world AABB.
export function exhaustAnchors(body:T.Object3D,car:string){
 body.updateWorldMatrix(true,true);const inverse=body.matrixWorld.clone().invert(),bounds=new T.Box3(),candidates:T.Vector3[]=[];
 body.traverse(o=>{if(!(o instanceof T.Mesh))return;const p=o.geometry.getAttribute('position');if(!p)return;const m=new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld),v=new T.Vector3();const materials=Array.isArray(o.material)?o.material:[o.material];const named=materials.some(mat=>/^(exh1|exh2|exhw|exhaust|ext_exhaust|ae86mi_exhaust1|exh_hks)$/.test(mat.name.toLowerCase()))||/exhaust|muffler|tailpipe/.test(o.name.toLowerCase());const tip=named&&(car!=='ae86'||/exhaust/.test(o.name.toLowerCase()));for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m);bounds.expandByPoint(v);if(tip)candidates.push(v.clone());}});
 if(bounds.isEmpty())return [];
 const length=bounds.max.z-bounds.min.z,low=candidates.filter(v=>v.z>bounds.max.z-Math.min(.65,length*.16)&&v.y<bounds.min.y+.65);
 if(!low.length)return [];
 const end=Math.max(...low.map(v=>v.z)),rim=low.filter(v=>v.z>=end-.045).sort((a,b)=>a.x-b.x);
 const groups:T.Vector3[][]=[];for(const v of rim){const g=groups[groups.length-1];if(!g||v.x-g[g.length-1].x>.12)groups.push([v]);else g.push(v);}
 return groups.map(g=>{const b=new T.Box3().setFromPoints(g),p=b.getCenter(new T.Vector3());p.z=b.max.z+.008;return p;});
}
