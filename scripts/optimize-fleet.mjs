import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {textureCompress} from '@gltf-transform/functions';
import sharp from 'sharp';
import {stat,writeFile} from 'node:fs/promises';
const names=['1985_toyota_sprinter_trueno_ae86','1997_veilside_fortune_mazda_rx-7_fd_tokyo_drift','lexus_lc-500','nissan_skyline_gtr_r34_v-spec','porsche_911_gt3_rs_weissach','2023_nissan_leaf_sv_plus','2006_isuzu_elf','2003_toyota_alphard_g_mz','2004_nissan_march__micra_1.2_k12'];
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const report=[];
function geometry(doc){return doc.getRoot().listMeshes().map(m=>m.listPrimitives().map(p=>({mode:p.getMode(),attrs:p.listSemantics().map(s=>{const a=p.getAttribute(s);return [s,a.getCount(),a.getElementSize(),Buffer.from(a.getArray().buffer,a.getArray().byteOffset,a.getArray().byteLength).toString('base64')]}),indices:p.getIndices()?Array.from(p.getIndices().getArray()):null})));}
import {createHash} from 'node:crypto';
const digest=d=>createHash('sha256').update(JSON.stringify(geometry(d))).digest('hex');
for(const name of names){
 const source='public/models/'+name+'.glb',target='public/models/'+name+'-optimized.glb';
 const doc=await io.read(source),before=digest(doc);
 await doc.transform(textureCompress({encoder:sharp,resize:[1024,1024],targetFormat:'webp'}));
 await io.write(target,doc);
 if(digest(await io.read(target))!==before)throw new Error('Geometry changed: '+name);
 const entry={name,sourceBytes:(await stat(source)).size,optimizedBytes:(await stat(target)).size,geometryPreserved:true};report.push(entry);console.log(JSON.stringify(entry));
}
await writeFile('public/models/fleet-optimization.json',JSON.stringify(report,null,2));
