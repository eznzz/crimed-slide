import {it,expect} from 'vitest';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import * as T from 'three';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {exhaustOutlets} from './ExhaustAnchors';
it('reports actual stock outlet extraction on aligned source GLBs',async()=>{
 const catalog=await readFile('src/vehicle/CarCatalog.ts','utf8');
 const entries=[...catalog.matchAll(/id:"(stock-[^"]+)",name:"[^"]+",file:"\.\.\/vehicles\/stock\/([^"]+)",length:([\d.]+)/g)];
 expect(entries.length).toBe(13);
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),report=[];
 for(const [,id,file,lengthText] of entries){
 const doc=await io.read('public/vehicles/stock/'+file),root=doc.getRoot(),scene=root.getDefaultScene()??root.listScenes()[0],body=new T.Group(),holder=new T.Group();body.add(holder);
 function visit(node:any){for(const p of node.getMesh()?.listPrimitives()??[]){const pos=p.getAttribute('POSITION');if(!pos)continue;const data=new Float32Array(pos.getCount()*3),v:number[]=[];for(let i=0;i<pos.getCount();i++){pos.getElement(i,v);data.set(v,i*3);}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(data,3));const mat=new T.MeshStandardMaterial();mat.name=p.getMaterial()?.getName()??'';const mesh=new T.Mesh(geo,mat);mesh.name=node.getName();mesh.matrix.fromArray(node.getWorldMatrix());mesh.matrixAutoUpdate=false;holder.add(mesh);}for(const child of node.listChildren())visit(child);}
 for(const n of scene.listChildren())visit(n);
 const raw=new T.Box3().setFromObject(holder,true),size=raw.getSize(new T.Vector3());holder.rotation.y=(size.x>size.z?Math.PI/2:0)+(['stock-brz','stock-abarth','stock-sti','stock-r34','stock-evo6','stock-fc3s','stock-z432','stock-fd'].includes(id)?Math.PI:0);
 const aligned=new T.Box3().setFromObject(holder,true),scale=Number(lengthText)/aligned.getSize(new T.Vector3()).z,center=aligned.getCenter(new T.Vector3());holder.scale.setScalar(scale);holder.position.set(-center.x*scale,-aligned.min.y*scale,-center.z*scale);
 const outlets=exhaustOutlets(body,id);for(const o of outlets){expect(Number.isFinite(o.position.length()+o.diameter)).toBe(true);expect(o.direction.length()).toBeCloseTo(1);expect(o.diameter).toBeGreaterThanOrEqual(.04);}
 const expected:Record<string,number>={'stock-ae86':1,'stock-abarth':2,'stock-z432':1,'stock-fc3s':2,'stock-s13':1,'stock-nsx':2,'stock-evo6':1,'stock-s15':1,'stock-fd':1,'stock-r34':1,'stock-sti':1,'stock-m3':4,'stock-brz':2};if(id in expected)expect(outlets.length,id).toBe(expected[id]);
 if(id==='stock-ae86'||id==='stock-abarth'){const bounds=new T.Box3().setFromObject(body,true),terminal:unknown[]=[];holder.traverse(o=>{if(!(o instanceof T.Mesh))return;const p=o.geometry.getAttribute('position'),v=new T.Vector3(),cells=new Map<string,T.Vector3[]>();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(v.z<bounds.max.z-.30||v.y<.10||v.y>.45)continue;const key=Math.floor(v.x/.08)+','+Math.floor(v.y/.08);const cell=cells.get(key)??[];cell.push(v.clone());cells.set(key,cell);}for(const points of cells.values()){if(points.length<5)continue;const end=Math.max(...points.map(p=>p.z)),rim=points.filter(p=>p.z>=end-.025),box=new T.Box3().setFromPoints(rim),size=box.getSize(new T.Vector3());if(rim.length>=4&&size.x>.015&&size.y>.015)terminal.push({node:o.name,material:o.material.name,n:rim.length,center:box.getCenter(new T.Vector3()).toArray(),size:size.toArray()});}});console.info('STOCK_UNRESOLVED '+JSON.stringify({id,terminal}));}
 const entry={id,count:outlets.length,outlets:outlets.map(o=>({position:o.position.toArray(),direction:o.direction.toArray(),diameter:o.diameter}))};report.push(entry);console.info('STOCK_OUTLETS '+JSON.stringify(entry));holder.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose();}});
 }
 await mkdir('artifacts',{recursive:true});await writeFile('artifacts/stock-outlets.json',JSON.stringify(report,null,2));
},180000);
