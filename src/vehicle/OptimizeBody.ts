import * as T from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
// Only merge rigid, opaque, single-material meshes. Preserve transparent sorting and wheel pivots.
export function optimizeBody(body:T.Group){
 body.updateWorldMatrix(true,true);
 const inverse=body.matrixWorld.clone().invert();
 const buckets=new Map<T.Material,Map<number,T.Mesh[]>>();
 const visible=(o:T.Object3D)=>{for(let n:T.Object3D|null=o;n&&n!==body;n=n.parent)if(!n.visible)return false;return true;};
 body.traverse(o=>{
  if(!(o instanceof T.Mesh)||o instanceof T.SkinnedMesh||Array.isArray(o.material)||o.material.transparent||(o.material instanceof T.MeshPhysicalMaterial&&o.material.transmission>0)||o.geometry.morphAttributes.position?.length||!visible(o)||o.matrixWorld.determinant()<=0||o.children.length>0)return;
  for(let n:T.Object3D|null=o;n&&n!==body;n=n.parent)if(/AnimatedHeadLight|SK_Light_F_101|^misc_a$/i.test(n.name))return;
  if(/light|lamp|emissive|brake|tail|glow/i.test(o.name+' '+o.material.name))return;
  const layers=buckets.get(o.material)??new Map<number,T.Mesh[]>();const list=layers.get(o.layers.mask)??[];list.push(o);layers.set(o.layers.mask,list);buckets.set(o.material,layers);
 });
 const retired=new Set<T.BufferGeometry>();
 for(const [material,layers] of buckets)for(const [mask,meshes] of layers){
  if(meshes.length<2)continue;
  const parts=meshes.map(m=>{const g=m.geometry.clone();g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld));return g;});
  // Normalize indexed/nonindexed layouts only when needed.
  const mixed=parts.some(g=>!g.index)&&parts.some(g=>!!g.index);
  const normalized=mixed?parts.map(g=>g.index?g.toNonIndexed():g):parts;
  const merged=mergeGeometries(normalized,false);
  for(const g of new Set([...parts,...normalized]))g.dispose();
  if(!merged)continue;
  const compact=mergeVertices(merged,1e-6);merged.dispose();
  compact.computeBoundingBox();compact.computeBoundingSphere();
  const mesh=new T.Mesh(compact,material);mesh.name='Merged rigid body';mesh.layers.mask=mask;body.add(mesh);
  for(const m of meshes){retired.add(m.geometry);m.removeFromParent();}
 }
 const live=new Set<T.BufferGeometry>();body.parent?.traverse(o=>{if(o instanceof T.Mesh)live.add(o.geometry);});body.traverse(o=>{if(o instanceof T.Mesh)live.add(o.geometry);});for(const g of retired)if(!live.has(g))g.dispose();
}
const originals=new WeakMap<T.Mesh,T.Material|T.Material[]>();
const simplified=new WeakMap<T.Material,T.Material>();
function economyMaterial(m:T.Material):T.Material{
 if(!(m instanceof T.MeshPhysicalMaterial)||m.transparent||m.transmission>0)return m;
 const cached=simplified.get(m);if(cached)return cached;
 const n=new T.MeshStandardMaterial({color:m.color,map:m.map,normalMap:m.normalMap,normalScale:m.normalScale,roughness:m.roughness,roughnessMap:m.roughnessMap,metalness:m.metalness,metalnessMap:m.metalnessMap,aoMap:m.aoMap,emissive:m.emissive,emissiveMap:m.emissiveMap,emissiveIntensity:m.emissiveIntensity,side:m.side,alphaTest:m.alphaTest,vertexColors:m.vertexColors});
 n.name=m.name;
 simplified.set(m,n);return n;
}
export function setEconomyMaterials(root:T.Object3D,enabled:boolean){
 root.traverse(o=>{if(!(o instanceof T.Mesh))return;
 if(!originals.has(o))originals.set(o,o.material);
 const m=originals.get(o)!;o.material=enabled?(Array.isArray(m)?m.map(economyMaterial):economyMaterial(m)):m;
 });
}
