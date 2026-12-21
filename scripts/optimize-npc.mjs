import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {simplify,weld,textureCompress,join} from '@gltf-transform/functions';
import {MeshoptSimplifier} from 'meshoptimizer';
import sharp from 'sharp';
import {stat,writeFile} from 'node:fs/promises';
const names=['1985_toyota_sprinter_trueno_ae86','2023_nissan_leaf_sv_plus','2006_isuzu_elf','2003_toyota_alphard_g_mz','2004_nissan_march__micra_1.2_k12'];
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
await MeshoptSimplifier.ready;
const triangles=doc=>doc.getRoot().listMeshes().reduce((n,m)=>n+m.listPrimitives().reduce((s,p)=>s+(p.getMode()===4?Math.floor((p.getIndices()?.getCount()??p.getAttribute('POSITION')?.getCount()??0)/3):0),0),0);
const primitives=doc=>doc.getRoot().listNodes().reduce((n,node)=>n+(node.getMesh()?.listPrimitives().length??0),0);
const report=[];
for(const name of names){
 const source='public/models/'+name+'.glb';
 for(const [level,budget,size,error] of [[0,25000,1024,.025],[1,8000,512,.05],[2,1500,256,.12]]){
  const doc=await io.read(source),before=triangles(doc),sourcePrimitives=primitives(doc);
  await doc.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:Math.min(1,budget/Math.max(1,before)),error}),textureCompress({encoder:sharp,resize:[size,size],targetFormat:'webp'}));
  const beforeBatch=primitives(doc);
  // Join only compatible primitives; retain distinct material identities for paint and glass.
  await doc.transform(join({keepNamed:false}));
  const target='public/models/'+name+'-npc-lod'+level+'.glb';
  await io.write(target,doc);
  const entry={name,level,budget,sourceTriangles:before,triangles:triangles(doc),sourcePrimitives,beforeBatch,afterBatch:primitives(doc),bytes:(await stat(target)).size};
  report.push(entry);console.log(JSON.stringify(entry));
 }
}
await writeFile('public/models/npc-lod-report.json',JSON.stringify(report,null,2));
