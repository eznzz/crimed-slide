import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import * as T from 'three';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const catalog=await readFile('src/vehicle/CarCatalog.ts','utf8');
const entries=[...catalog.matchAll(/id:"(stock-[^"]+)",name:"[^"]+",file:"\.\.\/vehicles\/stock\/([^"]+)",length:([\d.]+)/g)];
if(entries.length!==13)throw Error('Expected thirteen stock cars, found '+entries.length);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),report=[];
for(const [,id,file,lengthText] of entries){
 const length=Number(lengthText),doc=await io.read('public/vehicles/stock/'+file),root=doc.getRoot(),scene=root.getDefaultScene()??root.listScenes()[0],parts=[],nodes=[],bounds=new T.Box3();
 function visit(node,parent=null){nodes.push({node,parent});const matrix=new T.Matrix4().fromArray(node.getWorldMatrix());for(const p of node.getMesh()?.listPrimitives()??[]){const pos=p.getAttribute('POSITION');if(!pos)continue;const box=new T.Box3(),a=[],v=new T.Vector3();for(let i=0;i<pos.getCount();i++){pos.getElement(i,a);box.expandByPoint(v.fromArray(a).applyMatrix4(matrix));}bounds.union(box);parts.push({node:node.getName(),material:p.getMaterial()?.getName()??'',box,vertices:pos.getCount(),pos,matrix});}for(const child of node.listChildren())visit(child,node);}
 for(const n of scene.listChildren())visit(n);
 if(bounds.isEmpty())throw Error('Empty model '+id);
 const size=bounds.getSize(new T.Vector3()),yaw=(size.x>size.z?Math.PI/2:0)+(['stock-brz','stock-abarth','stock-sti','stock-r34','stock-evo6','stock-fc3s','stock-z432','stock-fd'].includes(id)?Math.PI:0),rotation=new T.Matrix4().makeRotationY(yaw),aligned=bounds.clone().applyMatrix4(rotation),center=aligned.getCenter(new T.Vector3()),scale=length/aligned.getSize(new T.Vector3()).z;
 const round=v=>v.toArray().map(x=>Number(x.toFixed(4)));
 const candidates=parts.filter(p=>/light|lamp|tail|brake|exh|muffler|silencer|pipe|red_g|red_glass/i.test(p.node+' '+p.material)).map(p=>{const box=p.box.clone().applyMatrix4(rotation),a=box.min.clone().sub(center),b=box.max.clone().sub(center);a.y+=center.y-aligned.min.y;b.y+=center.y-aligned.min.y;return {node:p.node,material:p.material,min:round(a.multiplyScalar(scale)),max:round(b.multiplyScalar(scale)),vertices:p.vertices};});
 const rearLow=parts.map(p=>{const box=p.box.clone().applyMatrix4(rotation);const min=box.min.clone().sub(center),max=box.max.clone().sub(center);min.y+=center.y-aligned.min.y;max.y+=center.y-aligned.min.y;return {node:p.node,material:p.material,min:round(min.multiplyScalar(scale)),max:round(max.multiplyScalar(scale)),vertices:p.vertices};}).filter(p=>p.max[2]>length*.32&&p.min[1]<.5&&p.max[1]<.85).sort((a,b)=>b.max[2]-a.max[2]);
 // Include terminal vertex distributions even for primitives spanning the whole underbody.
 const terminal=[];
 for(const p of parts){if(/wheel|tire|rim|caliper|brake|badge|plate/i.test(p.node+' '+p.material))continue;
 const cells=new Map(),a=[],v=new T.Vector3();
 for(let i=0;i<p.pos.getCount();i++){p.pos.getElement(i,a);v.fromArray(a).applyMatrix4(p.matrix).applyMatrix4(rotation).sub(center);v.y+=center.y-aligned.min.y;v.multiplyScalar(scale);if(v.z<length*.34||v.y<.08||v.y>.48)continue;const key=Math.floor(v.x/.10)+','+Math.floor(v.y/.10);const cell=cells.get(key)??{n:0,box:new T.Box3()};cell.n++;cell.box.expandByPoint(v);cells.set(key,cell);}
 const clusters=[...cells.values()].filter(c=>c.n>=6).map(c=>({n:c.n,min:round(c.box.min),max:round(c.box.max)})).sort((a,b)=>b.max[2]-a.max[2]).slice(0,12);
 if(clusters.length)terminal.push({node:p.node,material:p.material,clusters});
 }
 const popup=[];
 if(['stock-ae86','stock-fc3s','stock-nsx','stock-fd'].includes(id)){
 for(const {node,parent} of nodes){const matrix=new T.Matrix4().fromArray(node.getWorldMatrix()),origin=new T.Vector3().setFromMatrixPosition(matrix).applyMatrix4(rotation).sub(center);origin.y+=center.y-aligned.min.y;origin.multiplyScalar(scale);
 const own=parts.filter(p=>p.node===node.getName()),front=own.some(p=>p.box.clone().applyMatrix4(rotation).min.z<center.z-length/scale*.28);
 if(!/light|lamp|popup|head|bonnet|hood/i.test(node.getName())&&!front)continue;
 popup.push({node:node.getName(),parent:parent?.getName()??null,children:node.listChildren().map(n=>n.getName()),translation:node.getTranslation(),rotation:node.getRotation(),scale:node.getScale(),origin:round(origin),materials:own.map(p=>p.material),bounds:own.map(p=>{const b=p.box.clone().applyMatrix4(rotation);const min=b.min.clone().sub(center),max=b.max.clone().sub(center);min.y+=center.y-aligned.min.y;max.y+=center.y-aligned.min.y;return {min:round(min.multiplyScalar(scale)),max:round(max.multiplyScalar(scale))};})});
 }
 console.log('STOCK_POPUP '+JSON.stringify({id,nodes:popup}));
 }
 const popupComponents=[];if(id==='stock-ae86'){const paint=parts.filter(p=>/carpaint/i.test(p.material)&&p.box.clone().applyMatrix4(rotation).min.z<aligned.min.z+length/scale*.25).map(p=>{const points=[],v=new T.Vector3(),arr=[];for(let i=0;i<p.pos.getCount();i++){p.pos.getElement(i,arr);v.fromArray(arr).applyMatrix4(p.matrix).applyMatrix4(rotation).sub(center).multiplyScalar(scale);v.y+=(center.y-aligned.min.y)*scale;if(Math.abs(v.x)>.30&&Math.abs(v.x)<.72&&v.z< -1.65&&v.y>.55)points.push(round(v));}return {node:p.node,material:p.material,points};});console.log('AE86_LID_VERTICES '+JSON.stringify(paint));}
 if(['stock-ae86','stock-fc3s'].includes(id)){
 for(const p of parts){
 if(!/hood|frontkit|light|lamp/i.test(p.node+' '+p.material)&&!(id==='stock-ae86'&&/^Object_(4[5-9]|5[0-9]|6[0-5])$/.test(p.node)))continue;
 const prim=nodes.find(n=>n.node.getName()===p.node)?.node.getMesh()?.listPrimitives().find(q=>q.getAttribute('POSITION')===p.pos);if(!prim||prim.getMode()!==4)continue;
 const count=p.pos.getCount(),parent=Array.from({length:count},(_,i)=>i),points=[],keys=new Map();
 const find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};const join=(a,b)=>{parent[find(a)]=find(b);};
 for(let i=0;i<count;i++){const v=new T.Vector3().fromArray((()=>{const v=[];p.pos.getElement(i,v);return v;})()).applyMatrix4(p.matrix).applyMatrix4(rotation).sub(center);v.y+=center.y-aligned.min.y;v.multiplyScalar(scale);points.push(v);const key=v.toArray().map(x=>Math.round(x*100000)).join(',');if(keys.has(key))join(i,keys.get(key));else keys.set(key,i);}
 const idx=prim.getIndices(),n=idx?.getCount()??count;for(let i=0;i+2<n;i+=3){const a=idx?idx.getScalar(i):i,b=idx?idx.getScalar(i+1):i+1,c=idx?idx.getScalar(i+2):i+2;join(a,b);join(a,c);}
 const groups=new Map();for(let i=0;i<count;i++){const k=find(i),g=groups.get(k)??{n:0,box:new T.Box3()};g.n++;g.box.expandByPoint(points[i]);groups.set(k,g);}
 for(const g of groups.values()){if(g.n<6||g.box.min.z> -length*.30||g.box.max.y<.35)continue;popupComponents.push({node:p.node,material:p.material,vertices:g.n,min:round(g.box.min),max:round(g.box.max)});}
 }
 // Pair mirrored compact lamp components, without treating a bounding box as a proven hinge.
 const pairs=[];
 for(const r of popupComponents.filter(c=>c.min[0]>.25&&c.max[0]<.8&&c.min[1]>.45&&c.max[2]<-1.6)){
 const l=popupComponents.filter(c=>c.node===r.node&&c.material===r.material&&c.max[0]<-.25).map(c=>({c,error:Math.max(Math.abs(c.min[0]+r.max[0]),Math.abs(c.max[0]+r.min[0]),...([1,2].flatMap(k=>[Math.abs(c.min[k]-r.min[k]),Math.abs(c.max[k]-r.max[k])])))})).sort((a,b)=>a.error-b.error)[0];
 if(l&&l.error<.025)pairs.push({left:l.c,right:r,mirrorError:l.error,trialRearEdge:[r.min[0]+(r.max[0]-r.min[0])/2,r.max[1],r.max[2]]});
 }
 console.log('STOCK_POPUP_PAIRS '+JSON.stringify({id,pairs}));
 console.log('STOCK_POPUP_COMPONENTS '+JSON.stringify({id,components:popupComponents}));
 }
 const entry={id,file,rearLow,terminal,popup,popupComponents,coordinateSpace:'approximate aligned ground-relative; not rig CG coordinates',yaw,scale,candidates};report.push(entry);console.log('STOCK_CALIBRATION '+JSON.stringify(entry));
}
await mkdir('artifacts',{recursive:true});await writeFile('artifacts/stock-calibration.json',JSON.stringify(report,null,2));
