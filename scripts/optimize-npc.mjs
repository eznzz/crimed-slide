import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {simplify,weld,textureCompress,join,flatten,dedup,normals,prune} from '@gltf-transform/functions';
import {MeshoptSimplifier} from 'meshoptimizer';
import sharp from 'sharp';
import {calibrate} from './calibrate-npc-wheels.mjs';
import {stat,writeFile} from 'node:fs/promises';
const names=['2006_isuzu_elf','traffic-mitsubishi_gto_twin_turbo','traffic-nissan_laurel_club_s_c35','traffic-subaru_impreza_wrx_sti_hatchback_grf-b','traffic-toyota_altezza_sxe10','traffic-toyota_aristo_v300_rs_limited','traffic-toyota_vellfire'];
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
await MeshoptSimplifier.ready;
const triangles=doc=>doc.getRoot().listMeshes().reduce((n,m)=>n+m.listPrimitives().reduce((s,p)=>s+(p.getMode()===4?Math.floor((p.getIndices()?.getCount()??p.getAttribute('POSITION')?.getCount()??0)/3):0),0),0);
const primitives=doc=>doc.getRoot().listNodes().reduce((n,node)=>n+(node.getMesh()?.listPrimitives().length??0),0);
const report=[];
// Preserve exact paint names and all material properties; merge only identical named materials.
function batchMaterials(doc){const root=doc.getRoot(),canonical=[];let merged=0;for(const m of root.listMaterials()){const name=m.getName();if(!name||m.getAlphaMode()!=='OPAQUE')continue;const match=canonical.find(other=>other.getName()===name&&other.equals(m));if(!match){canonical.push(m);continue;}for(const mesh of root.listMeshes())for(const p of mesh.listPrimitives())if(p.getMaterial()===m)p.setMaterial(match);if(!root.listMeshes().some(mesh=>mesh.listPrimitives().some(p=>p.getMaterial()===m))){m.dispose();merged++;}}return merged;}

for(const name of names){
 const source='public/models/'+name+'.glb';
 for(const [level,budget,size,error] of [[0,25000,1024,.025],[1,8000,512,.05],[2,1500,256,.12]]){
  const doc=await io.read(source),before=triangles(doc),sourcePrimitives=primitives(doc);
  const animated=level<2;
  const laurel=name.includes('nissan_laurel');
  // Preserve wheel-sized primitives for runtime pivot extraction; report hierarchy cost.
  const sourceNodes=doc.getRoot().listNodes().length;
  // Flatten static NPC transforms before joining compatible material groups.
  if(!animated||laurel)await doc.transform(flatten());await doc.transform(dedup({propertyTypes:['Accessor','Texture']}),weld());
  const sourceMaterials=doc.getRoot().listMaterials().length;const mergedMaterials=batchMaterials(doc);
  const beforeBatch=primitives(doc);
  // Laurel has 1762 source nodes and no named wheel nodes. Keep its wheel-material meshes separate in near LODs.
  if(animated&&(laurel||name.includes('isuzu_elf')||name.includes('altezza'))){for(const node of doc.getRoot().listNodes()){const mesh=node.getMesh();if(!mesh)continue;const brake=mesh.listPrimitives().some(p=>/call?iper/i.test(p.getMaterial()?.getName()??''));const wheel=mesh.listPrimitives().some(p=>/wheel|tyre|tire|rim|limitediiwh/i.test(p.getMaterial()?.getName()??''))||name.includes('isuzu_elf')&&/^Object_(36|37|38|39|41|42|43|44|46|47|48|49|56|57|58|59|61|62|63|64)$/i.test(node.getName());if(brake)node.setName('npc-caliper-'+node.getName());else if(wheel)node.setName('npc-wheel-part-'+node.getName());else if(laurel)node.setName('');}}
  // Laurel wheel islands are reconstructed at runtime from disconnected geometry.
  // Joining by material avoids hundreds of named mesh draw calls; preserve material names.
  await doc.transform(join({keepNamed:animated&&!laurel}),weld(),prune());
  // Distant Laurel can relax normal/tangent seams after static batching.
  const targeted=level===2&&(laurel||name.includes('isuzu_elf'));
  if(targeted){for(const mesh of doc.getRoot().listMeshes())for(const p of mesh.listPrimitives()){p.setAttribute('TANGENT',null);p.setAttribute('NORMAL',null);}await doc.transform(weld());}
  const joinedTriangles=triangles(doc);
  await doc.transform(simplify({simplifier:MeshoptSimplifier,ratio:Math.min(1,budget/Math.max(1,joinedTriangles)),error,lockBorder:false}));
  // A second pass relaxes geometric error only for distant LODs.
  if(level>0&&triangles(doc)>budget*1.25)await doc.transform(simplify({simplifier:MeshoptSimplifier,ratio:Math.min(1,budget/Math.max(1,triangles(doc))),error:targeted?.65:level===2?.35:.15,lockBorder:false}));
  if(targeted)await doc.transform(normals());
  await doc.transform(textureCompress({encoder:sharp,resize:[size,size],targetFormat:'webp'}));
  const calibratedWheels=animated?calibrate(doc,names.indexOf(name)):0;if(calibratedWheels===4)await doc.transform(prune());
  const target='public/models/'+name+'-npc-lod'+level+'.glb';
  // Preserve calibration inputs for offline wheel audit.
  const wheelCandidates=doc.getRoot().listNodes().filter(n=>/wheel|tyre|tire|rim/i.test(n.getName())&&n.getMesh()).length;
  await io.write(target,doc);
  const entry={name,level,budget,sourceNodes,calibratedWheels,wheelCandidates,nodes:doc.getRoot().listNodes().length,sourceTriangles:before,joinedTriangles,triangles:triangles(doc),budgetMet:triangles(doc)<=budget,sourceMaterials,mergedMaterials,materials:doc.getRoot().listMaterials().length,sourcePrimitives,beforeBatch,afterBatch:primitives(doc),bytes:(await stat(target)).size};
  report.push(entry);console.log(JSON.stringify(entry));
 }
}
await writeFile('public/models/npc-lod-report.json',JSON.stringify(report,null,2));
