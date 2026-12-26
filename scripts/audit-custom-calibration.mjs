import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import * as T from 'three';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const catalog=await readFile('src/vehicle/CarCatalog.ts','utf8');
const entries=[...catalog.matchAll(/id:'([^']+)',name:'[^']+',file:'\.\.\/vehicles\/custom\/([^']+)',length:([\d.]+)/g)];
if(entries.length!==8)throw Error('Expected eight custom cars, found '+entries.length);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),report=[];
for(const [,id,file,lengthText] of entries){
 const length=Number(lengthText),doc=await io.read('public/vehicles/custom/'+file),root=doc.getRoot(),scene=root.getDefaultScene()??root.listScenes()[0],parts=[],bounds=new T.Box3();
 function visit(node){const matrix=new T.Matrix4().fromArray(node.getWorldMatrix());for(const p of node.getMesh()?.listPrimitives()??[]){const pos=p.getAttribute('POSITION');if(!pos)continue;const box=new T.Box3(),a=[],v=new T.Vector3();for(let i=0;i<pos.getCount();i++){pos.getElement(i,a);box.expandByPoint(v.fromArray(a).applyMatrix4(matrix));}bounds.union(box);parts.push({node:node.getName(),material:p.getMaterial()?.getName()??'',box,vertices:pos.getCount(),pos,matrix});}for(const child of node.listChildren())visit(child);}
 for(const n of scene.listChildren())visit(n);
 if(bounds.isEmpty())throw Error('Empty model '+id);
 const size=bounds.getSize(new T.Vector3()),yaw=(size.x>size.z?Math.PI/2:0)+(['ae86','rx7','r34','gt3rs'].includes(id)?Math.PI:0),rotation=new T.Matrix4().makeRotationY(yaw),aligned=bounds.clone().applyMatrix4(rotation),center=aligned.getCenter(new T.Vector3()),scale=length/aligned.getSize(new T.Vector3()).z;
 const round=v=>v.toArray().map(x=>Number(x.toFixed(4)));
 const candidates=parts.filter(p=>/light|lamp|tail|brake|exh|muffler/i.test(p.node+' '+p.material)).map(p=>{const box=p.box.clone().applyMatrix4(rotation),a=box.min.clone().sub(center),b=box.max.clone().sub(center);a.y+=center.y-aligned.min.y;b.y+=center.y-aligned.min.y;return {node:p.node,material:p.material,min:round(a.multiplyScalar(scale)),max:round(b.multiplyScalar(scale)),vertices:p.vertices};});
 const rearLow=parts.map(p=>{const box=p.box.clone().applyMatrix4(rotation);const min=box.min.clone().sub(center),max=box.max.clone().sub(center);min.y+=center.y-aligned.min.y;max.y+=center.y-aligned.min.y;return {node:p.node,material:p.material,min:round(min.multiplyScalar(scale)),max:round(max.multiplyScalar(scale)),vertices:p.vertices};}).filter(p=>p.max[2]>length*.32&&p.min[1]<.5&&p.max[1]<.85).sort((a,b)=>b.max[2]-a.max[2]);
 // Include terminal vertex distributions even for primitives spanning the whole underbody.
 const terminal=[];
 for(const p of parts){if(/wheel|tire|rim|caliper|brake|badge|plate/i.test(p.node+' '+p.material))continue;
 const cells=new Map(),a=[],v=new T.Vector3();
 for(let i=0;i<p.pos.getCount();i++){p.pos.getElement(i,a);v.fromArray(a).applyMatrix4(p.matrix).applyMatrix4(rotation).sub(center);v.y+=center.y-aligned.min.y;v.multiplyScalar(scale);if(v.z<length*.34||v.y<.08||v.y>.48)continue;const key=Math.floor(v.x/.10)+','+Math.floor(v.y/.10);const cell=cells.get(key)??{n:0,box:new T.Box3()};cell.n++;cell.box.expandByPoint(v);cells.set(key,cell);}
 const clusters=[...cells.values()].filter(c=>c.n>=6).map(c=>({n:c.n,min:round(c.box.min),max:round(c.box.max)})).sort((a,b)=>b.max[2]-a.max[2]).slice(0,12);
 if(clusters.length)terminal.push({node:p.node,material:p.material,clusters});
 }
 // Front terminal cells include unnamed/packed primitives, not just lamp names.
 const frontTerminal=[];
 for(const p of parts){if(/wheel|tire|rim|caliper|badge|plate/i.test(p.node+' '+p.material))continue;
 const cells=new Map(),a=[],v=new T.Vector3();
 for(let i=0;i<p.pos.getCount();i++){p.pos.getElement(i,a);v.fromArray(a).applyMatrix4(p.matrix).applyMatrix4(rotation).sub(center);v.y+=center.y-aligned.min.y;v.multiplyScalar(scale);if(v.z>-length*.32||v.y<.25||v.y>1.1||Math.abs(v.x)<.2)continue;const key=[Math.floor(v.x/.10),Math.floor(v.y/.10),Math.floor(v.z/.10)].join(',');const cell=cells.get(key)??{n:0,box:new T.Box3()};cell.n++;cell.box.expandByPoint(v);cells.set(key,cell);}
 const clusters=[...cells.values()].filter(c=>c.n>=3).map(c=>({n:c.n,min:round(c.box.min),max:round(c.box.max)})).sort((a,b)=>b.n-a.n).slice(0,24);
 if(clusters.length)frontTerminal.push({node:p.node,material:p.material,clusters});
 }
 const entry={id,file,rearLow,terminal,frontTerminal,coordinateSpace:'approximate aligned ground-relative; not rig CG coordinates',yaw,scale,candidates};report.push(entry);console.log('CUSTOM_CALIBRATION '+JSON.stringify(entry));
}
await mkdir('artifacts',{recursive:true});await writeFile('artifacts/custom-calibration.json',JSON.stringify(report,null,2));
