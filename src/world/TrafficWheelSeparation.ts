import * as T from 'three';
// Conservative extraction: only disconnected, wheel-sized islands, never cut connected body triangles.
export function separateWheelIslands(root:T.Group,relaxed=false){
 root.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(root),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 const meshes:T.Mesh[]=[];root.traverse(o=>{if(o instanceof T.Mesh&&!(o instanceof T.SkinnedMesh)&&!o.children.length&&!Array.isArray(o.material)&&!Object.keys(o.geometry.morphAttributes).length)meshes.push(o);});
 for(const mesh of meshes){
 const g=mesh.geometry as T.BufferGeometry,p=g.getAttribute('position');if(!p||p.count<12||g.groups.length>1)continue;
 const full=new T.Box3().setFromObject(mesh),extent=full.getSize(new T.Vector3());if(extent.z<size.z*.30&&extent.x<size.x*.55)continue;
 if(/call?iper|brake.?cal/i.test(mesh.name+' '+(mesh.material as T.Material).name))continue;
 const parent=new Int32Array(p.count);for(let i=0;i<p.count;i++)parent[i]=i;
 const find=(i:number):number=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
 const union=(a:number,b:number)=>{parent[find(a)]=find(b);};
 const positions=new Map<string,number>();for(let i=0;i<p.count;i++){const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*100000)).join(':');const old=positions.get(key);if(old!==undefined)union(i,old);else positions.set(key,i);}
 const idx=g.index,count=idx?.count??p.count,at=(i:number)=>idx?idx.getX(i):i;
 if(count%3)continue;
 for(let i=0;i<count;i+=3){union(at(i),at(i+1));union(at(i),at(i+2));}
 const islands=new Map<number,number[]>();for(let i=0;i<count;i+=3){const k=find(at(i)),a=islands.get(k)??[];a.push(at(i),at(i+1),at(i+2));islands.set(k,a);}
 const rest:number[]=[],selected:number[][]=[];const v=new T.Vector3();
 for(const a of islands.values()){const b=new T.Box3();for(const i of a)b.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld));const s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());if(s.y>=.16&&s.y<=size.y*(relaxed?.78:.65)&&s.z>=.16&&s.z<=size.z*(relaxed?.34:.25)&&s.x<=s.y*(relaxed?1.15:.85)&&s.z/s.y>(relaxed?.5:.65)&&s.z/s.y<(relaxed?1.8:1.5)&&Math.abs(c.x-center.x)>size.x*(relaxed?.22:.28)&&c.y<bounds.min.y+size.y*(relaxed?.48:.38)&&Math.abs(c.z-center.z)>size.z*.13)selected.push(a);else for(const i of a)rest.push(i);}
 if(!selected.length)continue;
 // Share immutable vertex buffers; only index buffers are split. Original geometry stays intact.
 const make=(indices:number[])=>{const out=new T.BufferGeometry();for(const [name,attr] of Object.entries(g.attributes))out.setAttribute(name,attr);out.setIndex(indices);const box=new T.Box3(),point=new T.Vector3();for(const i of indices)box.expandByPoint(point.fromBufferAttribute(p,i));out.boundingBox=box;out.boundingSphere=box.getBoundingSphere(new T.Sphere());return out;};
 const container=mesh.parent;if(rest.length)mesh.geometry=make(rest);else mesh.removeFromParent();
 for(const a of selected){const part=new T.Mesh(make(a),mesh.material);part.name='npc-extracted-wheel';part.position.copy(mesh.position);part.quaternion.copy(mesh.quaternion);part.scale.copy(mesh.scale);part.castShadow=mesh.castShadow;part.receiveShadow=mesh.receiveShadow;container?.add(part);}
 }
 root.updateMatrixWorld(true);
}
