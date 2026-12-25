import {it,expect} from 'vitest';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import * as T from 'three';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {partitionPopupGeometry} from './PopupGeometry';
import {popupTrialBounds} from './PopupTrialHinge';
it('audits real indexed stock popup candidate partitions',async()=>{
 const catalog=await readFile('src/vehicle/CarCatalog.ts','utf8'),entries=[...catalog.matchAll(/id:"(stock-[^"]+)",name:"[^"]+",file:"\.\.\/vehicles\/stock\/([^"]+)",length:([\d.]+)/g)].filter(m=>['stock-ae86','stock-fc3s'].includes(m[1]));
 expect(entries.length).toBe(2);
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),report=[];
 for(const [,id,file,length] of entries){
 const doc=await io.read('public/vehicles/stock/'+file),root=doc.getRoot(),scene=root.getDefaultScene()??root.listScenes()[0],holder=new T.Group();
 function visit(node:any){for(const p of node.getMesh()?.listPrimitives()??[]){const pos=p.getAttribute('POSITION');if(!pos||p.getMode()!==4)continue;const g=new T.BufferGeometry();for(const [semantic,name] of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv']]){const a=p.getAttribute(semantic);if(!a)continue;const data=new Float32Array(a.getCount()*a.getElementSize()),v:number[]=[];for(let i=0;i<a.getCount();i++){a.getElement(i,v);data.set(v,i*a.getElementSize());}g.setAttribute(name,new T.BufferAttribute(data,a.getElementSize()));}const idx=p.getIndices();if(idx)g.setIndex(Array.from(idx.getArray() as ArrayLike<number>));const mat=new T.MeshStandardMaterial();mat.name=p.getMaterial()?.getName()??'';const mesh=new T.Mesh(g,mat);mesh.name=node.getName();mesh.matrix.fromArray(node.getWorldMatrix());mesh.matrixAutoUpdate=false;holder.add(mesh);}for(const child of node.listChildren())visit(child);}
 for(const n of scene.listChildren())visit(n);
 const raw=new T.Box3().setFromObject(holder,true),size=raw.getSize(new T.Vector3());holder.rotation.y=(size.x>size.z?Math.PI/2:0)+(id==='stock-fc3s'?Math.PI:0);
 const aligned=new T.Box3().setFromObject(holder,true),scale=Number(length)/aligned.getSize(new T.Vector3()).z,center=aligned.getCenter(new T.Vector3());holder.scale.setScalar(scale);holder.position.set(-center.x*scale,-aligned.min.y*scale,-center.z*scale);holder.updateWorldMatrix(true,true);
 const results:unknown[]=[];holder.traverse(o=>{if(!(o instanceof T.Mesh))return;const mat=o.material.name;if(id==='stock-ae86'?!/^Object_(60|61|63|64)$/.test(o.name):!(/frontkit/i.test(o.name)&&/097|098|100/.test(o.name)))return;
 for(const side of [-1,1]){const x=id==='stock-ae86'?[.36,.63]:[.39,.71],z=id==='stock-ae86'?[-2.01,-1.76]:[-2.00,-1.68],region=new T.Box3(new T.Vector3(side<0?-x[1]:x[0],.45,z[0]),new T.Vector3(side<0?-x[0]:x[1],.74,z[1]));const r=partitionPopupGeometry(o.geometry,o.matrixWorld,region,id==='stock-fc3s');const count=o.geometry.index?.count??o.geometry.getAttribute('position').count;if(r){expect(r.moving.getAttribute('position').count+r.fixed.getAttribute('position').count).toBe(count);const pivot=new T.Vector3(side*(id==='stock-ae86'?.495:.55),id==='stock-ae86'?.64:.63,id==='stock-ae86'?-1.77:-1.70);const poses=[0,-15,-30,-45,15,30,45].map(deg=>{const b=popupTrialBounds(r.moving,o.matrixWorld,pivot,deg*Math.PI/180);expect(Number.isFinite(b.min.length()+b.max.length())).toBe(true);return {deg,min:b.min.toArray(),max:b.max.toArray()};});results.push({node:o.name,mat,side,moving:r.moving.getAttribute('position').count,fixed:r.fixed.getAttribute('position').count,poses});r.moving.dispose();r.fixed.dispose();}else results.push({node:o.name,mat,side,rejected:true});}
 });expect(results.length).toBeGreaterThan(0);report.push({id,results});console.info('STOCK_POPUP_PARTITION '+JSON.stringify({id,results}));holder.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose();}});
 }
 await mkdir('artifacts',{recursive:true});await writeFile('artifacts/stock-popup-partition.json',JSON.stringify(report,null,2));
},180000);
