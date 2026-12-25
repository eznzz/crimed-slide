import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import * as T from 'three';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const catalog=await readFile('src/vehicle/CarCatalog.ts','utf8');
const entries=[...catalog.matchAll(/id:"(stock-[^"]+)",name:"[^"]+",file:"\.\.\/vehicles\/stock\/([^"]+)",length:([\d.]+)/g)];
if(entries.length!==13)throw Error('Expected thirteen stock cars, found '+entries.length);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),report=[];
for(const [,id,file,lengthText] of entries){
 const length=Number(lengthText),doc=await io.read('public/vehicles/stock/'+file),root=doc.getRoot(),scene=root.getDefaultScene()??root.listScenes()[0],parts=[],bounds=new T.Box3();
 function visit(node){const matrix=new T.Matrix4().fromArray(node.getWorldMatrix());for(const p of node.getMesh()?.listPrimitives()??[]){const pos=p.getAttribute('POSITION');if(!pos)continue;const box=new T.Box3(),a=[],v=new T.Vector3();for(let i=0;i<pos.getCount();i++){pos.getElement(i,a);box.expandByPoint(v.fromArray(a).applyMatrix4(matrix));}bounds.union(box);parts.push({node:node.getName(),material:p.getMaterial()?.getName()??'',box,vertices:pos.getCount()});}for(const child of node.listChildren())visit(child);}
 for(const n of scene.listChildren())visit(n);
 if(bounds.isEmpty())throw Error('Empty model '+id);
 const size=bounds.getSize(new T.Vector3()),yaw=(size.x>size.z?Math.PI/2:0)+(['stock-brz','stock-abarth','stock-sti','stock-r34','stock-evo6','stock-fc3s','stock-z432','stock-fd'].includes(id)?Math.PI:0),rotation=new T.Matrix4().makeRotationY(yaw),aligned=bounds.clone().applyMatrix4(rotation),center=aligned.getCenter(new T.Vector3()),scale=length/aligned.getSize(new T.Vector3()).z;
 const round=v=>v.toArray().map(x=>Number(x.toFixed(4)));
 const candidates=parts.filter(p=>/light|lamp|tail|brake|exh|muffler|silencer|pipe|red_g|red_glass/i.test(p.node+' '+p.material)).map(p=>{const box=p.box.clone().applyMatrix4(rotation),a=box.min.clone().sub(center),b=box.max.clone().sub(center);a.y+=center.y-aligned.min.y;b.y+=center.y-aligned.min.y;return {node:p.node,material:p.material,min:round(a.multiplyScalar(scale)),max:round(b.multiplyScalar(scale)),vertices:p.vertices};});
 const rearLow=parts.map(p=>{const box=p.box.clone().applyMatrix4(rotation);const min=box.min.clone().sub(center),max=box.max.clone().sub(center);min.y+=center.y-aligned.min.y;max.y+=center.y-aligned.min.y;return {node:p.node,material:p.material,min:round(min.multiplyScalar(scale)),max:round(max.multiplyScalar(scale)),vertices:p.vertices};}).filter(p=>p.max[2]>length*.32&&p.min[1]<.5&&p.max[1]<.85).sort((a,b)=>b.max[2]-a.max[2]);
 const entry={id,file,rearLow,coordinateSpace:'approximate aligned ground-relative; not rig CG coordinates',yaw,scale,candidates};report.push(entry);console.log('STOCK_CALIBRATION '+JSON.stringify(entry));
}
await mkdir('artifacts',{recursive:true});await writeFile('artifacts/stock-calibration.json',JSON.stringify(report,null,2));
