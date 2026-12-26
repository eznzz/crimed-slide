import {it,expect} from 'vitest';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import * as T from 'three';
import {mkdir,writeFile} from 'node:fs/promises';
import {cars,importedYawCorrection} from './CarCatalog';
import {VehicleLights} from './VehicleLights';
import {prepareStockAE86Popup} from './StockAE86Popup';
import {prepareStockFC3SPopup} from './StockFC3SPopup';
it('reports shared front origins on all source player GLBs',async()=>{
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),report=[];
 for(const car of cars){
 const root=(await io.read('public/'+car.file.replace('../',''))).getRoot(),scene=root.getDefaultScene()??root.listScenes()[0],body=new T.Group(),holder=new T.Group();holder.name='player-aligned-import';body.add(holder);
 function visit(node:any,parent:T.Object3D){const group=new T.Group();group.name=node.getName();group.matrix.fromArray(node.getMatrix());group.matrix.decompose(group.position,group.quaternion,group.scale);parent.add(group);
 for(const p of node.getMesh()?.listPrimitives()??[]){const pos=p.getAttribute('POSITION');if(!pos||p.getMode()!==4)continue;const g=new T.BufferGeometry();for(const [semantic,name] of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv']]){const a=p.getAttribute(semantic);if(!a)continue;const data=new Float32Array(a.getCount()*a.getElementSize()),v:number[]=[];for(let i=0;i<a.getCount();i++){a.getElement(i,v);data.set(v,i*a.getElementSize());}g.setAttribute(name,new T.BufferAttribute(data,a.getElementSize()));}const idx=p.getIndices();if(idx)g.setIndex(Array.from(idx.getArray() as ArrayLike<number>));const mat=new T.MeshStandardMaterial();mat.name=p.getMaterial()?.getName()??'';const mesh=new T.Mesh(g,mat);mesh.name=node.getName();group.add(mesh);}
 for(const child of node.listChildren())visit(child,group);}
 for(const n of scene.listChildren())visit(n,holder);
 const raw=new T.Box3().setFromObject(holder,true),size=raw.getSize(new T.Vector3());holder.rotation.y=(size.x>size.z?Math.PI/2:0)+importedYawCorrection(car.id);
 const aligned=new T.Box3().setFromObject(holder,true),scale=car.length/aligned.getSize(new T.Vector3()).z,center=aligned.getCenter(new T.Vector3());holder.scale.setScalar(scale);holder.position.set(-center.x*scale,-aligned.min.y*scale,-center.z*scale);body.updateWorldMatrix(true,true);
 const popupPrepared=car.id==='stock-ae86'?prepareStockAE86Popup(holder):car.id==='stock-fc3s'?prepareStockFC3SPopup(holder):null;
 new VehicleLights(body,car.id).bind();
 const beams=body.children.filter((o):o is T.SpotLight=>o instanceof T.SpotLight),glints=body.children.filter((o):o is T.Sprite=>o instanceof T.Sprite&&o.name==='player-front-glint');
 expect(beams.length,car.id).toBe(2);for(const g of glints){expect(beams.some(b=>b.position.distanceTo(g.position)<1e-8),car.id).toBe(true);expect(g.material.color.getHex()).toBe(0xffffff);}
 const entry={id:car.id,popupPrepared,glintCount:glints.length,beams:beams.map(b=>b.position.toArray()),glints:glints.map(g=>g.position.toArray())};report.push(entry);console.info('FLEET_FRONT_SOURCE '+JSON.stringify(entry));body.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();if(!Array.isArray(o.material))o.material.dispose();}else if(o instanceof T.Sprite)o.material.dispose();});
 }
 expect(report.length).toBe(21);await mkdir('artifacts',{recursive:true});await writeFile('artifacts/fleet-front-source.json',JSON.stringify(report,null,2));
},180000);
