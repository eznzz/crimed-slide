import {it,expect,vi} from 'vitest';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import * as T from 'three';
import {mkdir,writeFile} from 'node:fs/promises';
import {cars,importedYawCorrection} from './CarCatalog';
import {alignParkedVehicle} from './AlignParkedVehicle';
import {VehicleLights} from './VehicleLights';
import {prepareStockAE86Popup} from './StockAE86Popup';
import {prepareStockFC3SPopup} from './StockFC3SPopup';
it('reports shared front origins on all source player GLBs',async()=>{
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),report=[];
 for(const car of cars){
 const root=(await io.read('public/'+car.file.replace('../',''))).getRoot(),scene=root.getDefaultScene()??root.listScenes()[0],body=new T.Group(),model=new T.Group();
 function visit(node:any,parent:T.Object3D){const group=new T.Group();group.name=node.getName();group.matrix.fromArray(node.getMatrix());group.matrix.decompose(group.position,group.quaternion,group.scale);parent.add(group);
 for(const p of node.getMesh()?.listPrimitives()??[]){const pos=p.getAttribute('POSITION');if(!pos||p.getMode()!==4)continue;const g=new T.BufferGeometry();for(const [semantic,name] of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv']]){const a=p.getAttribute(semantic);if(!a)continue;const data=new Float32Array(a.getCount()*a.getElementSize()),v:number[]=[];for(let i=0;i<a.getCount();i++){a.getElement(i,v);data.set(v,i*a.getElementSize());}g.setAttribute(name,new T.BufferAttribute(data,a.getElementSize()));}const idx=p.getIndices();if(idx)g.setIndex(Array.from(idx.getArray() as ArrayLike<number>));const mat=new T.MeshStandardMaterial();const sourceMat=p.getMaterial();mat.name=sourceMat?.getName()??'';if(sourceMat?.getEmissiveTexture())mat.emissiveMap=new T.Texture();if(sourceMat?.getBaseColorTexture())mat.map=new T.Texture();if(sourceMat){mat.emissive.fromArray(sourceMat.getEmissiveFactor());mat.transparent=sourceMat.getAlphaMode()==='BLEND';}const mesh=new T.Mesh(g,mat);mesh.name=node.getName();if(car.id==='stock-fd'&&node.getMesh()?.listPrimitives().length===1&&node.listChildren().length===0){mesh.position.copy(group.position);mesh.quaternion.copy(group.quaternion);mesh.scale.copy(group.scale);parent.remove(group);parent.add(mesh);}else group.add(mesh);}
 for(const child of node.listChildren())visit(child,group);}
 for(const n of scene.listChildren())visit(n,model);
 const holder=alignParkedVehicle(model,car.length);holder.name='player-aligned-import';holder.rotation.y=importedYawCorrection(car.id);body.add(holder);body.updateWorldMatrix(true,true);
 const popupPrepared=car.id==='stock-ae86'?prepareStockAE86Popup(holder):car.id==='stock-fc3s'?prepareStockFC3SPopup(holder):null;
 const originalMaterials=new Set<T.Material>();body.traverse(o=>{if(o instanceof T.Mesh&&!Array.isArray(o.material))originalMaterials.add(o.material);});
 const lights=new VehicleLights(body,car.id);lights.bind();
 const beams=body.children.filter((o):o is T.SpotLight=>o instanceof T.SpotLight),glints=body.children.filter((o):o is T.Sprite=>o instanceof T.Sprite&&o.name==='player-front-glint');
 expect(beams.length,car.id).toBe(2);expect(glints.length,car.id).toBe(2);if(popupPrepared!==null)expect(popupPrepared,car.id).toBe(true);expect(glints[0].position.x*glints[1].position.x,car.id).toBeLessThan(0);for(const b of beams){expect(glints.filter(g=>b.position.distanceTo(g.position)<1e-8).length,car.id).toBe(1);expect(b.target.position.z,car.id).toBeLessThan(b.position.z);expect(b.target.position.y,car.id).toBeLessThan(b.position.y);}for(const g of glints){expect(beams.some(b=>b.position.distanceTo(g.position)<1e-8),car.id).toBe(true);expect(g.material.color.getHex()).toBe(0xffffff);}
 const popupExpected=['240sx','180sx','ae86','stock-ae86','stock-fc3s','stock-nsx','stock-fd'].includes(car.id);
 const clock=vi.spyOn(performance,'now').mockReturnValue(0);
 const emitters=new Set<T.MeshStandardMaterial>();body.traverse(o=>{if(o instanceof T.Mesh&&o.material instanceof T.MeshStandardMaterial&&!originalMaterials.has(o.material)&&[0xfff0d8,0xffffff].includes(o.material.emissive.getHex())&&o.material.emissiveIntensity>0)emitters.add(o.material);});
 const assertFront=(on:boolean)=>{for(const b of beams)expect(b.intensity>0,car.id).toBe(on);for(const g of glints)expect(g.material.opacity>0,car.id).toBe(on);for(const m of emitters)expect(m.emissiveIntensity>0,car.id+' front emission').toBe(on);};
 try{assertFront(true);lights.toggle();assertFront(false);clock.mockReturnValue(700);lights.update(false);assertFront(false);lights.toggle();assertFront(!popupExpected);clock.mockReturnValue(1050);lights.update(false);assertFront(!popupExpected);clock.mockReturnValue(1400);lights.update(false);assertFront(true);lights.toggle();assertFront(false);clock.mockReturnValue(1750);lights.update(false);lights.toggle();assertFront(!popupExpected);clock.mockReturnValue(2100);lights.update(false);assertFront(true);}finally{clock.mockRestore();}
 const frontCandidates:{node:string;material:string;map:boolean;emissiveMap:boolean;near:number[];vertices:number;bounds:number[][];uvBounds:number[][]}[]=[];
 if(!emitters.size){body.updateWorldMatrix(true,true);body.traverse(o=>{if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshStandardMaterial))return;const p=o.geometry.getAttribute('position');if(!p)return;const transform=new T.Matrix4().copy(body.matrixWorld).invert().multiply(o.matrixWorld),v=new T.Vector3(),near=[0,0];for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(transform);for(let j=0;j<beams.length;j++)if(v.distanceToSquared(beams[j].position)<.18*.18)near[j]++;}if(near.some(n=>n>=3)){const bounds=new T.Box3(),uvBounds=new T.Box2(),uv=o.geometry.getAttribute('uv');for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(transform);bounds.expandByPoint(v);if(uv)uvBounds.expandByPoint(new T.Vector2(uv.getX(i),uv.getY(i)));}frontCandidates.push({node:o.name,material:o.material.name,map:!!o.material.map,emissiveMap:!!o.material.emissiveMap,near,vertices:p.count,bounds:[bounds.min.toArray(),bounds.max.toArray()],uvBounds:uv?[uvBounds.min.toArray(),uvBounds.max.toArray()]:[]});}});console.info('FLEET_FRONT_CANDIDATES '+JSON.stringify({id:car.id,candidates:frontCandidates}));}
 const entry={id:car.id,frontCandidates,popupExpected,emitterCount:emitters.size,frontCyclePassed:true,popupPrepared,glintCount:glints.length,beams:beams.map(b=>b.position.toArray()),glints:glints.map(g=>g.position.toArray())};report.push(entry);console.info('FLEET_FRONT_SOURCE '+JSON.stringify(entry));body.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();if(!Array.isArray(o.material))o.material.dispose();}else if(o instanceof T.Sprite)o.material.dispose();});
 }
 expect(report.length).toBe(21);await mkdir('artifacts',{recursive:true});await writeFile('artifacts/fleet-front-source.json',JSON.stringify(report,null,2));
},180000);
